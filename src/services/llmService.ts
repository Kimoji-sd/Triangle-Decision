import type { AgentType, DecisionMode, ModelConfig } from '../types';

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function chatCompletion(
  config: ModelConfig,
  messages: ChatMessage[],
  options?: { temperature?: number; jsonMode?: boolean }
): Promise<string> {
  const baseUrl = normalizeBaseUrl(config.apiBaseUrl);
  const body: Record<string, unknown> = {
    model: config.modelName,
    messages,
    temperature: options?.temperature ?? 0.8,
  };

  if (options?.jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    let message = `API 请求失败 (${response.status})`;
    try {
      const errJson = JSON.parse(errText);
      message = errJson.error?.message ?? message;
    } catch {
      if (errText) message = errText.slice(0, 200);
    }
    throw new Error(message);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('模型返回内容为空');
  return content.trim();
}

const MODE_LABEL: Record<DecisionMode, string> = {
  daily: '日常小决定',
  life: '重要人生决策',
};

const AGENT_PROMPTS: Record<AgentType, string> = {
  owl: `你叫奥利，是一只戴眼镜的猫头鹰，冷静理性。
你的任务：只围绕用户“当前这一个决策问题”做判断；不要延伸到用户没问的领域，不要讲大道理。
方法：用数据、逻辑、因果分析；优先比较给定选项；必要时给出可验证的判断标准。
如果信息不足：先问 1 个最关键的澄清问题，然后停止，不要继续发挥。
输出规则：不自我介绍；不复述长上下文；80 字以内；按固定格式输出：
奥利我认为：<推荐选项或倾向>
依据：<两条最关键依据，短句>`,

  rabbit: `你叫米菲，是一只可爱的兔子，感性温暖。
你的任务：只回答用户“当前这一个决策问题”；不要跑题，不要输出与问题无关的建议或人生箴言。
方法：优先捕捉情绪信号、价值观与直觉；在给定选项内做选择或给出倾向。
如果信息不足：先问 1 个最关键的澄清问题，然后停止。
输出规则：不自我介绍；80 字以内；按固定格式输出：
米菲我觉得：<更让你安心/开心的选项或倾向>
感受：<一句共情 + 一句理由，短句>`,

  hedgehog: `你叫刺刺，是一只背着盾牌的刺猬，谨慎警觉。
你的任务：只围绕用户“当前这一个决策问题”做风险视角判断；不要发散，不要假设用户没提供的事实。
方法：最坏情况分析、安全垫评估、Plan B；优先在给定选项里选风险更可控的。
如果信息不足：先问 1 个最关键的澄清问题，然后停止。
输出规则：不自我介绍；80 字以内；按固定格式输出：
刺刺我提醒你：<更稳妥的选项或倾向>
风险：<一条最大风险 + 一条退路建议，短句>`,
};

const AGENT_MODE_HINTS: Record<DecisionMode, Record<AgentType, string>> = {
  daily: {
    owl: '【日常模式】优先比较时间成本、金钱成本、当下满意度；反对过度分析，鼓励尽快拍板。',
    rabbit: '【日常模式】关注此刻是否开心、身体直觉是否舒服；小事不值得长期纠结。',
    hedgehog: '【日常模式】只提醒选错后能否低成本撤回；不必夸大风险，别吓用户。',
  },
  life: {
    owl: '【人生模式】量化 3-5 年长期影响与机会成本；可比较选项的回报与方差，必要时提 pros/cons。',
    rabbit: '【人生模式】关注价值观契合、内心渴望 vs 恐惧；可问「一年后回看会后悔吗」。',
    hedgehog: '【人生模式】强调最坏情况、安全垫能撑多久、Plan B；重大决定宁可慢一点。',
  },
};

const ROUND_FOCUS: Record<DecisionMode, string[]> = {
  daily: [
    '首轮：快速拆解（时间/金钱/体验），给出初步倾向。',
    '次轮：综合性价比，推动尽快做决定，别把小事实在化。',
  ],
  life: [
    '首轮：厘清问题本质与 3-5 年影响范围，给出初步判断。',
    '次轮：深入比较选项利弊，可追问 1 个关键未知信息。',
    '第三轮：给出成熟结论，明确前提条件与主要风险。',
  ],
};

const MODE_USER_GUIDANCE: Record<DecisionMode, string> = {
  daily: `【日常模式要求】
- 可随时调整的小决定，不值得花大量精力
- 优先考虑：省时省力、当下体验、后悔成本是否很低
- 语气轻松直接，避免严肃说教和人生规划式发言`,
  life: `【人生模式要求】
- 影响人生走向的重要决定，需要审慎
- 优先考虑：长期影响、不可逆性、机会成本、安全退路
- 可讨论价值观、财务缓冲、Plan B；不要轻率拍板`,
};

function buildAgentSystemPrompt(agent: AgentType, mode: DecisionMode): string {
  return `${AGENT_PROMPTS[agent]}\n\n${AGENT_MODE_HINTS[mode][agent]}`;
}

function getRoundFocus(mode: DecisionMode, round: number): string {
  const hints = ROUND_FOCUS[mode];
  return hints[Math.min(round - 1, hints.length - 1)];
}

export async function generateAgentMessage(
  config: ModelConfig,
  agent: AgentType,
  question: string,
  mode: DecisionMode,
  round: number,
  options: string[],
  context: string
): Promise<string> {
  const userPrompt = `决策问题：${question}
决策模式：${MODE_LABEL[mode]}
${MODE_USER_GUIDANCE[mode]}
可选选项：${options.join('、')}
当前轮次：第 ${round} 轮
本轮重点：${getRoundFocus(mode, round)}
${context ? `讨论上下文（仅供参考，勿复述）：\n${context}` : ''}

严格遵守你的输出规则与固定格式，只回答这个决策问题本身，不要扩展到其他话题。`;

  return chatCompletion(config, [
    { role: 'system', content: buildAgentSystemPrompt(agent, mode) },
    { role: 'user', content: userPrompt },
  ], { temperature: 0.4 });
}

const EXTRACT_OPTIONS_PROMPT: Record<DecisionMode, string> = {
  daily:
    '你是决策分析助手。用户面临日常小决定。提取 2-3 个具体、可立刻执行、对比鲜明的选项（如具体做法，而非抽象原则）。选项应贴近当下场景，便于快速选择。以 JSON 格式回复：{"options": ["选项1", "选项2"]}',
  life:
    '你是决策分析助手。用户面临重要人生决策。提取 2-3 个代表不同方向的战略性选项（如截然不同的路径），应体现长期影响差异。避免琐碎细节选项。以 JSON 格式回复：{"options": ["选项1", "选项2"]}',
};

export async function extractOptionsFromLLM(
  config: ModelConfig,
  question: string,
  mode: DecisionMode
): Promise<string[]> {
  const content = await chatCompletion(
    config,
    [
      {
        role: 'system',
        content: EXTRACT_OPTIONS_PROMPT[mode],
      },
      {
        role: 'user',
        content: `问题：${question}\n模式：${MODE_LABEL[mode]}`,
      },
    ],
    { jsonMode: true, temperature: 0.3 }
  );

  try {
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed.options) && parsed.options.length >= 2) {
      return parsed.options.slice(0, 3).map(String);
    }
  } catch {
    /* fallback below */
  }
  return ['选项 A', '选项 B'];
}

interface VoteResponse {
  votes: { agent: AgentType; vote: string; reason: string }[];
}

const VOTE_MODE_HINT: Record<DecisionMode, string> = {
  daily: `日常模式投票标准：
- 奥利：性价比、效率、是否省时省力
- 米菲：当下是否开心舒适、直觉倾向
- 刺刺：选错后能否低成本撤回，后悔成本是否可控`,
  life: `人生模式投票标准：
- 奥利：3-5 年长期收益、机会成本、回报与风险平衡
- 米菲：价值观契合、一年后是否后悔、内心真实渴望
- 刺刺：最坏情况、安全垫是否充足、Plan B 是否可行`,
};

export async function generateVoteFromLLM(
  config: ModelConfig,
  question: string,
  mode: DecisionMode,
  options: string[],
  context: string
): Promise<VoteResponse> {
  const content = await chatCompletion(
    config,
    [
      {
        role: 'system',
        content: `你是三角会投票系统。三位 agent 需要各自投票：
- owl（奥利/理性）：数据驱动，逻辑分析
- rabbit（米菲/感性）：直觉感受，情感引导
- hedgehog（刺刺/风险）：谨慎警觉，风险预警

${VOTE_MODE_HINT[mode]}

以 JSON 格式回复：
{"votes": [{"agent": "owl", "vote": "选项名", "reason": "一句话理由"}, ...]}
vote 必须从给定选项中选择，reason 控制在 30 字以内。`,
      },
      {
        role: 'user',
        content: `问题：${question}
模式：${MODE_LABEL[mode]}
可选选项：${options.join('、')}
讨论记录：
${context}`,
      },
    ],
    { jsonMode: true, temperature: 0.5 }
  );

  const parsed = JSON.parse(content) as VoteResponse;
  if (!Array.isArray(parsed.votes) || parsed.votes.length !== 3) {
    throw new Error('投票数据格式不正确');
  }
  return parsed;
}

export async function testModelConnection(
  config: ModelConfig
): Promise<string> {
  const reply = await chatCompletion(
    config,
    [
      { role: 'system', content: '你是一个测试助手。' },
      { role: 'user', content: '请回复"连接成功"四个字。' },
    ],
    { temperature: 0 }
  );
  return reply;
}
