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

function nowTime(): string {
  return new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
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

function buildContext(
  previousRounds: DiscussionRound[],
  userMessages: Message[] = []
): string {
  const lines: string[] = [];
  previousRounds.forEach((round) => {
    round.messages.forEach((msg) => {
      const name =
        msg.agent === 'owl'
          ? '奥利'
          : msg.agent === 'rabbit'
            ? '米菲'
            : msg.agent === 'hedgehog'
              ? '刺刺'
              : '用户';
      lines.push(`${name}：${msg.text}`);
    });
  });
  userMessages.forEach((msg) => {
    lines.push(`用户：${msg.text}`);
  });
  return lines.join('\n');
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
  userInterjection?: string
): string {
  const templates = roundTemplates[mode][agent];
  const idx = Math.min(round - 1, templates.length - 1);
  let text = templates[idx](question, round, options);
  if (userInterjection && round > 1) {
    text += ` 另外，你刚才说「${userInterjection}」，这点也很重要。`;
  }
  return text;
}

async function generateRound(
  config: ModelConfig | null,
  question: string,
  mode: DecisionMode,
  round: number,
  options: string[],
  previousRounds: DiscussionRound[],
  userInterjection?: string
): Promise<Message[]> {
  const context = buildContext(previousRounds);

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
          userInterjection
            ? `${context}\n用户插话：${userInterjection}`
            : context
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
    text: getMockAgentText(
      agent,
      question,
      round,
      mode,
      options,
      userInterjection
    ),
    timestamp: nowTime(),
    round,
  }));
}

export async function generateDiscussion(
  question: string,
  mode: DecisionMode,
  totalRounds: number,
  config: ModelConfig | null,
  userInterjection?: string,
  startRound = 1
): Promise<{ rounds: DiscussionRound[]; options: string[] }> {
  let options: string[];
  if (config && isModelReady(config)) {
    options = await extractOptionsFromLLM(config, question, mode);
  } else {
    options = extractOptionsMock(question, mode);
  }

  const rounds: DiscussionRound[] = [];
  for (let r = startRound; r < startRound + totalRounds; r++) {
    const messages = await generateRound(
      config,
      question,
      mode,
      r,
      options,
      rounds,
      userInterjection && r === startRound ? userInterjection : undefined
    );
    rounds.push({ round: r, messages });
  }

  return { rounds, options };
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

  return {
    results: validVotes,
    final: winners.length === 1 ? winners[0] : '',
    count,
    isTie: winners.length > 1,
  };
}

export async function generateVote(
  question: string,
  mode: DecisionMode,
  options: string[],
  allRounds: DiscussionRound[],
  config: ModelConfig | null
): Promise<VoteSummary> {
  const context = buildContext(allRounds);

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
