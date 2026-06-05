import type { ModelConfig } from '../types';

const STORAGE_KEY = 'triangle-decision-model-config';

export const DEFAULT_MODEL_CONFIG: ModelConfig = {
  apiBaseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  modelName: 'gpt-4o-mini',
  enabled: false,
};

export function loadModelConfig(): ModelConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MODEL_CONFIG };
    return { ...DEFAULT_MODEL_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_MODEL_CONFIG };
  }
}

export function saveModelConfig(config: ModelConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function isModelReady(config: ModelConfig): boolean {
  return (
    config.enabled &&
    config.apiKey.trim().length > 0 &&
    config.modelName.trim().length > 0 &&
    config.apiBaseUrl.trim().length > 0
  );
}
