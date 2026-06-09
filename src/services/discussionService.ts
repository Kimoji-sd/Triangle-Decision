import type {
  AgentType,
  DecisionMode,
  DiscussionRound,
  Message,
  ModelConfig,
  VoteSummary,
} from '../types';
import { isModelReady } from '../utils/modelStorage';
import {
  extractOptionsFromLLM,
  generateAgentMessage,
  generateVoteFromLLM,
} from './llmService';

const AGENT_ORDER: AgentType[] = ['owl', 'rabbit', 'hedgehog'];

export const CONTINUE_GUIDANCE =
  '【用户反馈】用户对目前的讨论还不太满意，希望继续深入讨论、多看一些观点。请三位伙伴在已有讨论基础上进一步回应，补充不同角度、追问关键信息，或回应用户可能的疑虑。';

export type RoundGuidance =
  | { type: 'continue' }
  | { type: 'interject'; text: string };

function nowTime(): string {
  return new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function agentName(agent: AgentType | 'user'): string {
  if (agent === 'owl') return '奥利';
  if (agent === 'rabbit') return '米菲';
  if (agent === 'hedgehog') return '刺刺';
  return '用户';
}

export function buildSessionContext(
  rounds: DiscussionRound[],
  userMessages: Message[] = []
): string {
  const roundNums = new Set([
    ...rounds.map((r) => r.round),
    ...userMessages.map((m) => m.round),
  ]);

  const lines: string[] = [];
  [...roundNums]
    .sort((a, b) => a - b)
    .forEach((roundNum) => {
      const round = rounds.find((r) => r.round === roundNum);
      round?.messages.forEach((msg) => {
        lines.push(`${agentName(msg.agent)}：${msg.text}`);
      });
      userMessages
        .filter((m) => m.round === roundNum)
        .forEach((msg) => {
          lines.push(`用户：${msg.text}`);
        });
    });

  return lines.join('\n');
}

function appendContinueGuidance(context: string): string {
  return context ? `${context}\n${CONTINUE_GUIDANCE}` : CONTINUE_GUIDANCE;
}

function extractOptionsMock(question: string, mode: DecisionMode): string[] {
  const q = question.toLowerCase();
  if (q.includes('吃') || q.includes('午餐') || q.includes('晚饭')) {
    return ['外卖', '自己做', '出去吃'];
  }
  if (q.includes('工作') || q.includes('辞职') || q.includes('创业')) {
    return ['辞职创业', '继续工作'];
  }
  if (q.includes('买') || q.includes('购')) {
    return ['现在就买', '再等等'];
  }
  if (mode === 'daily') return ['选项 A', '选项 B'];
  return ['勇敢尝试', '稳妥保守'];
}

type TemplateFn = (
  question: string,
  round: number,
  options: string[]
) => string;

const roundTemplates: Record<
  DecisionMode,
  Record<AgentType, TemplateFn[]>
> = {
  daily: {
    owl: [
      (q) => `从逻辑上看，「${q}」可以拆解成几个维度：时间成本、金钱成本和满意度。`,
      (_q, r) => `第 ${r} 轮补充：数据表明，拖延反而会增加焦虑，尽快做决定更好。`,
      () => `综合来看，理性角度倾向于选择性价比最高的方案。`,
    ],
    rabbit: [
      (q) => `听到「${q}」，我感觉你内心其实已经有倾向了，只是需要有人帮你确认。`,
      (_q, r) => `第 ${r} 轮，别忽略直觉。身体的感觉往往比脑子更早知道答案。`,
      () => `跟着让你舒服、开心的方向走，日常小事不值得纠结太久。`,
    ],
    hedgehog: [
      () => `等等，最坏的情况你想过吗？如果选错了，有没有低成本回退的方案？`,
      (_q, r) => `第 ${r} 轮提醒：小决定也要留后路，降低后悔成本。`,
      () => `选一个即使不满意也不会造成大损失的选项，降低决策压力。`,
    ],
  },
  life: {
    owl: [
      (q) => `先算一笔账。关于「${q}」，我们需要量化短期损失和长期收益。`,
      (_q, r) => `第 ${r} 轮：这个决策的影响周期至少 3-5 年，建议列出 pros/cons 清单。`,
      (_q, _r, opts) =>
        `理性结论：「${opts[0]}」回报更高但方差大，「${opts[1] ?? opts[0]}」更稳健。`,
    ],
    rabbit: [
      (q) => `你问「${q}」时，我感受到纠结——这往往说明内心渴望改变，但又被恐惧拉住了。`,
      (_q, r) => `第 ${r} 轮：你的人生感受只有你自己知道，持续焦虑就是信号。`,
      () => `别让「应该」绑架你。问问自己的心：一年后回看会后悔吗？`,
    ],
    hedgehog: [
      (q) => `关于「${q}」，最坏的情况是什么？你的安全垫能撑多久？`,
      (_q, r) => `第 ${r} 轮预警：重大决策建议准备 Plan B，财务缓冲至少 6-12 个月。`,
      (_q, _r, opts) =>
        `谨慎建议：「${opts[1] ?? opts[0]}」风险更低，等条件成熟再行动也不迟。`,
    ],
  },
};

function getMockAgentText(
  agent: AgentType,
  question: string,
  round: number,
  mode: DecisionMode,
  options: string[],
  guidance?: RoundGuidance
): string {
  const templates = roundTemplates[mode][agent];
  const idx = Math.min(round - 1, templates.length - 1);
  let text = templates[idx](question, round, options);

  if (guidance?.type === 'interject') {
    text += ` 另外，你刚才说「${guidance.text}」，这点也很重要。`;
  } else if (guidance?.type === 'continue' && round > 1) {
    text += ' 既然你还想多听几句，我再把这一点说透一些。';
  }

  return text;
}

async function generateRoundMessages(
  config: ModelConfig | null,
  question: string,
  mode: DecisionMode,
  round: number,
  options: string[],
  context: string,
  guidance?: RoundGuidance
): Promise<Message[]> {
  if (config && isModelReady(config)) {
    const texts = await Promise.all(
      AGENT_ORDER.map((agent) =>
        generateAgentMessage(
          config,
          agent,
          question,
          mode,
          round,
          options,
          context
        )
      )
    );
    return AGENT_ORDER.map((agent, i) => ({
      id: `${round}-${agent}-${Date.now()}-${i}`,
      agent,
      text: texts[i],
      timestamp: nowTime(),
      round,
    }));
  }

  return AGENT_ORDER.map((agent, i) => ({
    id: `${round}-${agent}-${Date.now()}-${i}`,
    agent,
    text: getMockAgentText(agent, question, round, mode, options, guidance),
    timestamp: nowTime(),
    round,
  }));
}

export async function extractDiscussionOptions(
  question: string,
  mode: DecisionMode,
  config: ModelConfig | null
): Promise<string[]> {
  if (config && isModelReady(config)) {
    return extractOptionsFromLLM(config, question, mode);
  }
  return extractOptionsMock(question, mode);
}

export async function generateSingleRound(
  question: string,
  mode: DecisionMode,
  config: ModelConfig | null,
  options: string[],
  previousRounds: DiscussionRound[],
  userMessages: Message[] = [],
  guidance?: RoundGuidance
): Promise<DiscussionRound> {
  const round = previousRounds.length + 1;
  const baseContext = buildSessionContext(previousRounds, userMessages);
  const context =
    guidance?.type === 'continue'
      ? appendContinueGuidance(baseContext)
      : baseContext;

  const messages = await generateRoundMessages(
    config,
    question,
    mode,
    round,
    options,
    context,
    guidance
  );

  return { round, messages };
}

function buildVoteSummary(
  votes: { agent: AgentType; vote: string; reason: string }[],
  options: string[]
): VoteSummary {
  const validVotes = votes.map((v) => ({
    ...v,
    vote: options.includes(v.vote) ? v.vote : options[0],
  }));

  const count: Record<string, number> = {};
  validVotes.forEach((v) => {
    count[v.vote] = (count[v.vote] || 0) + 1;
  });

  const maxCount = Math.max(...Object.values(count));
  const winners = Object.entries(count)
    .filter(([, c]) => c === maxCount)
    .map(([k]) => k);

  const pickFinal = () => {
    if (winners.length === 1) return winners[0];
    for (const agent of AGENT_ORDER) {
      const agentVote = validVotes.find((v) => v.agent === agent)?.vote;
      if (agentVote && winners.includes(agentVote)) return agentVote;
    }
    return winners[0];
  };

  return {
    results: validVotes,
    final: pickFinal(),
    count,
  };
}

export async function generateVote(
  question: string,
  mode: DecisionMode,
  options: string[],
  allRounds: DiscussionRound[],
  config: ModelConfig | null,
  userMessages: Message[] = []
): Promise<VoteSummary> {
  const context = buildSessionContext(allRounds, userMessages);

  if (config && isModelReady(config)) {
    try {
      const { votes } = await generateVoteFromLLM(
        config,
        question,
        mode,
        options,
        context
      );
      return buildVoteSummary(votes, options);
    } catch {
      /* fallback to mock */
    }
  }

  const [optA, optB] = options;
  return buildVoteSummary(
    [
      {
        agent: 'owl',
        vote: mode === 'life' && question.includes('工作') ? optB : optA,
        reason: '从数据和长期收益角度，这个选择更合理',
      },
      {
        agent: 'rabbit',
        vote: mode === 'life' ? optA : (optB ?? optA),
        reason: '你的内心已经在呼唤改变，别忽视自己的感受',
      },
      {
        agent: 'hedgehog',
        vote: optB ?? optA,
        reason: '风险可控，即使不如预期也有退路',
      },
    ],
    options
  );
}

export function getRoundCount(mode: DecisionMode): number {
  return mode === 'daily' ? 2 : 3;
}
