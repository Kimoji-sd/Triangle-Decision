import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSettings, FiX, FiCheck, FiAlertCircle } from 'react-icons/fi';
import type { ModelConfig } from '../types';
import { DEFAULT_MODEL_CONFIG } from '../utils/modelStorage';
import { testModelConnection } from '../services/llmService';

interface ModelConfigPanelProps {
  config: ModelConfig;
  onSave: (config: ModelConfig) => void;
  visible: boolean;
}

const ModelConfigPanel = ({
  config,
  onSave,
  visible,
}: ModelConfigPanelProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<ModelConfig>(config);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  const openPanel = () => {
    setDraft(config);
    setTestResult(null);
    setIsOpen(true);
  };

  const handleSave = () => {
    onSave(draft);
    setIsOpen(false);
    setTestResult(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const reply = await testModelConnection(draft);
      setTestResult({ ok: true, msg: `连接成功：${reply}` });
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : '连接失败',
      });
    } finally {
      setTesting(false);
    }
  };

  if (!visible) return null;

  const isConfigured =
    config.enabled && config.apiKey && config.modelName;

  return (
    <>
      <button
        onClick={openPanel}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors bg-white text-gray-600 border-gray-200 hover:bg-gray-50 shadow-sm"
      >
        <FiSettings className="text-base" />
        配置模型
        {isConfigured && (
          <span className="w-2 h-2 rounded-full bg-green-400" title="已启用" />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/20 z-40"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed right-0 top-0 h-full w-full max-w-sm bg-white shadow-2xl z-50 flex flex-col"
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-800">配置模型</h2>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                >
                  <FiX size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <p className="text-xs text-gray-500 leading-relaxed">
                  配置 OpenAI 兼容 API，即可让三位 agent 使用真实大模型进行讨论。支持
                  OpenAI、DeepSeek、通义千问等兼容接口。
                </p>

                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(e) =>
                      setDraft({ ...draft, enabled: e.target.checked })
                    }
                    className="w-4 h-4 rounded accent-owl-600"
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      启用大模型
                    </p>
                    <p className="text-xs text-gray-400">
                      关闭则使用内置模拟数据
                    </p>
                  </div>
                </label>

                <div>
                  <label className="text-xs font-medium text-gray-600 mb-1 block">
                    API Base URL
                  </label>
                  <input
                    type="text"
                    value={draft.apiBaseUrl}
                    onChange={(e) =>
                      setDraft({ ...draft, apiBaseUrl: e.target.value })
                    }
                    placeholder="https://api.openai.com/v1"
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-owl-300"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-600 mb-1 block">
                    API Key
                  </label>
                  <input
                    type="password"
                    value={draft.apiKey}
                    onChange={(e) =>
                      setDraft({ ...draft, apiKey: e.target.value })
                    }
                    placeholder="sk-..."
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-owl-300"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-600 mb-1 block">
                    模型名称
                  </label>
                  <input
                    type="text"
                    value={draft.modelName}
                    onChange={(e) =>
                      setDraft({ ...draft, modelName: e.target.value })
                    }
                    placeholder="gpt-4o-mini"
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-owl-300"
                  />
                </div>

                <button
                  onClick={handleTest}
                  disabled={testing || !draft.apiKey || !draft.modelName}
                  className="w-full py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  {testing ? '测试中…' : '测试连接'}
                </button>

                {testResult && (
                  <div
                    className={`flex items-start gap-2 p-3 rounded-xl text-xs ${
                      testResult.ok
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {testResult.ok ? (
                      <FiCheck className="mt-0.5 flex-shrink-0" />
                    ) : (
                      <FiAlertCircle className="mt-0.5 flex-shrink-0" />
                    )}
                    <span>{testResult.msg}</span>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-gray-100 flex gap-2">
                <button
                  onClick={() => {
                    setDraft({ ...DEFAULT_MODEL_CONFIG });
                    setTestResult(null);
                  }}
                  className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-500 hover:bg-gray-50"
                >
                  重置
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 py-2.5 bg-owl-600 text-white rounded-xl text-sm font-medium hover:bg-owl-700"
                >
                  保存配置
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default ModelConfigPanel;
