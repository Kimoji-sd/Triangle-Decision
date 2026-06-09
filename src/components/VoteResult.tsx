import { motion } from 'framer-motion';
import { FiHome } from 'react-icons/fi';
import type { VoteSummary } from '../types';
import { agents } from '../data/mockData';

interface VoteResultProps {
  vote: VoteSummary;
  question: string;
  onRestart: () => void;
}

const VoteResult = ({ vote, question, onRestart }: VoteResultProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="my-6 p-6 bg-gradient-to-b from-green-50 to-emerald-50 border border-green-200 rounded-2xl"
    >
      <div className="text-center mb-5">
        <span className="text-3xl">🎉</span>
        <h3 className="text-lg font-bold text-green-800 mt-2">讨论结论</h3>
        <p className="text-xs text-gray-500 mt-1">关于「{question}」</p>
        <p className="text-2xl font-bold text-green-700 mt-3">{vote.final}</p>
      </div>

      <div className="space-y-3">
        {vote.results.map((result) => {
          const agent = agents[result.agent];
          return (
            <div
              key={result.agent}
              className={`flex items-start gap-3 p-3 rounded-xl border ${agent.bubbleColor}`}
            >
              <span className="text-xl">{agent.emoji}</span>
              <div>
                <p className="text-xs font-medium text-gray-500">
                  {agent.shortName} 投给「{result.vote}」
                </p>
                <p className="text-sm mt-0.5">{result.reason}</p>
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={onRestart}
        className="w-full mt-5 flex items-center justify-center gap-2 px-4 py-3 bg-owl-600 text-white rounded-xl hover:bg-owl-700 transition-colors text-sm font-medium shadow-sm"
      >
        <FiHome />
        返回首页
      </button>
    </motion.div>
  );
};

export default VoteResult;
