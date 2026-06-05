import type { Agent, AgentType } from '../types';

export const agents: Record<AgentType, Agent> = {
  owl: {
    id: 'owl',
    name: '奥利（理性）',
    shortName: '奥利',
    color: 'bg-owl-100 text-owl-800 border-owl-300',
    bubbleColor: 'bg-owl-50 border-owl-200 text-owl-800',
    accentColor: 'bg-owl-600',
    emoji: '🦉',
    accessory: '👓',
    description: '冷静分析，数据说话',
  },
  rabbit: {
    id: 'rabbit',
    name: '米菲（感性）',
    shortName: '米菲',
    color: 'bg-rabbit-100 text-rabbit-800 border-rabbit-300',
    bubbleColor: 'bg-rabbit-50 border-rabbit-200 text-rabbit-800',
    accentColor: 'bg-rabbit-600',
    emoji: '🐰',
    accessory: '🌸',
    description: '倾听内心，关注感受',
  },
  hedgehog: {
    id: 'hedgehog',
    name: '刺刺（风险）',
    shortName: '刺刺',
    color: 'bg-hedgehog-100 text-hedgehog-800 border-hedgehog-300',
    bubbleColor: 'bg-hedgehog-50 border-hedgehog-200 text-hedgehog-800',
    accentColor: 'bg-hedgehog-600',
    emoji: '🦔',
    accessory: '🛡️',
    description: '谨慎预警，规划退路',
  },
};
