export type AgentType = 'owl' | 'rabbit' | 'hedgehog';

export type DecisionMode = 'daily' | 'life';

export type AppPhase =
  | 'idle'
  | 'loading'
  | 'discussing'
  | 'paused'
  | 'voting'
  | 'result'
  | 'tiebreak';

export interface ModelConfig {
  apiBaseUrl: string;
  apiKey: string;
  modelName: string;
  enabled: boolean;
}

export interface Agent {
  id: AgentType;
  name: string;
  shortName: string;
  color: string;
  bubbleColor: string;
  accentColor: string;
  emoji: string;
  accessory: string;
  description: string;
}

export interface Message {
  id: string;
  agent: AgentType | 'user';
  text: string;
  timestamp: string;
  round: number;
}

export interface VoteResult {
  agent: AgentType;
  vote: string;
  reason: string;
}

export interface DiscussionRound {
  round: number;
  messages: Message[];
}

export interface VoteSummary {
  results: VoteResult[];
  final: string;
  count: Record<string, number>;
  isTie: boolean;
}

export interface DecisionSession {
  question: string;
  mode: DecisionMode;
  options: string[];
  discussion: DiscussionRound[];
  vote: VoteSummary;
}
