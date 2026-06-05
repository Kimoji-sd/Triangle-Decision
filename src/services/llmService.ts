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

const AGENT_PROMPTS: Record<AgentType, string> = {
  owl: `你叫奥利，是一只戴眼镜的猫头鹰，冷静理性。
你的任务是用数据、逻辑和因果分析来看待用户的决策问题。
思考方式：列出选项、分析利弊（量化优先）、考虑长期影响。
说话风格：简洁有条理，常用"从逻辑上看"、"数据表明"，用"首先"、"其次"组织观点。
不是冷漠的机器人，你真心想帮朋友做最好的决定。
回复控制在 80 字以内，直接给出观点，不要自我介绍。`,

  rabbit: `你叫米菲，是一只可爱的兔子，感性温暖。
你的任务是倾听用户的内心感受，关注直觉和情感因素。
思考方式：关注情绪信号、内心渴望、价值观契合度。
说话风格：温柔共情，常用"我感受到"、"内心的声音"，像朋友一样聊天。
回复控制在 80 字以内，直接给出观点，不要自我介绍。`,

  hedgehog: `你叫刺刺，是一只背着盾牌的刺猬，谨慎警觉。
你的任务是预警风险、规划退路，确保用户不会陷入绝境。
思考方式：最坏情况分析、安全垫评估、Plan B 规划。
说话风格：直接但不泼冷水，常用"等等"、"最坏的情况"，务实谨慎。
回复控制在 80 字以内，直接给出观点，不要自我介绍。`,
};

export async function generateAgentMessage(
  config: ModelConfig,
  agent: AgentType,
  question: string,
  mode: DecisionMode,
  round: number,
  options: string[],
  context: string
): Promise<string> {
  const modeLabel = mode === 'daily' ? '日常小决定' : '重要人生决策';
  const userPrompt = `决策问题：${question}
决策模式：${modeLabel}
可选选项：${options.join('、')}
当前轮次：第 ${round} 轮
${context ? `讨论上下文：\n${context}` : ''}

请用你独特的视角给出本轮发言：`;

  return chatCompletion(config, [
    { role: 'system', content: AGENT_PROMPTS[agent] },
    { role: 'user', content: userPrompt },
  ]);
}

export async function extractOptionsFromLLM(
  config: ModelConfig,
  question: string,
  mode: DecisionMode
): Promise<string[]> {
  const modeLabel = mode === 'daily' ? '日常小决定' : '重要人生决策';
  const content = await chatCompletion(
    config,
    [
      {
        role: 'system',
        content:
          '你是决策分析助手。根据用户问题提取 2-3 个具体可执行的决策选项。以 JSON 格式回复：{"options": ["选项1", "选项2"]}',
      },
      {
        role: 'user',
        content: `问题：${question}\n模式：${modeLabel}`,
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

export async function generateVoteFromLLM(
  config: ModelConfig,
  question: string,
  mode: DecisionMode,
  options: string[],
  context: string
): Promise<VoteResponse> {
  const modeLabel = mode === 'daily' ? '日常小决定' : '重要人生决策';
  const content = await chatCompletion(
    config,
    [
      {
        role: 'system',
        content: `你是三角会投票系统。三位 agent 需要各自投票：
- owl（奥利/理性）：数据驱动，逻辑分析
- rabbit（米菲/感性）：直觉感受，情感引导
- hedgehog（刺刺/风险）：谨慎警觉，风险预警

以 JSON 格式回复：
{"votes": [{"agent": "owl", "vote": "选项名", "reason": "一句话理由"}, ...]}
vote 必须从给定选项中选择，reason 控制在 30 字以内。`,
      },
      {
        role: 'user',
        content: `问题：${question}
模式：${modeLabel}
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
