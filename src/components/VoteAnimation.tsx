import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { VoteSummary } from '../types';
import { agents } from '../data/mockData';
import AgentAvatar from './AgentAvatar';

interface VoteAnimationProps {
  vote: VoteSummary;
  onComplete: () => void;
}

type VotePhase = 'spotlight' | 'reveal' | 'counting' | 'done';

const VoteAnimation = ({ vote, onComplete }: VoteAnimationProps) => {
  const [phase, setPhase] = useState<VotePhase>('spotlight');
  const [revealedCount, setRevealedCount] = useState(0);
  const [barProgress, setBarProgress] = useState<Record<string, number>>({});
  const onCompleteRef = useRef(onComplete);

  const allOptions = Object.keys(vote.count);
  const maxVotes = Math.max(...Object.values(vote.count));

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (phase === 'spotlight') {
      const t = setTimeout(() => setPhase('reveal'), 1200);
      return () => clearTimeout(t);
    }
    if (phase === 'reveal') {
      if (revealedCount < vote.results.length) {
        const t = setTimeout(() => setRevealedCount((c) => c + 1), 800);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setPhase('counting'), 600);
      return () => clearTimeout(t);
    }
    if (phase === 'counting') {
      const options = Object.keys(vote.count);
      const t = setTimeout(() => {
        setBarProgress(
          Object.fromEntries(
            options.map((opt) => [opt, (vote.count[opt] / maxVotes) * 100])
          )
        );
      }, 100);
      const t2 = setTimeout(() => setPhase('done'), 2100);
      return () => {
        clearTimeout(t);
        clearTimeout(t2);
      };
    }
    if (phase === 'done') {
      const t = setTimeout(() => onCompleteRef.current(), 1500);
      return () => clearTimeout(t);
    }
  }, [phase, revealedCount, vote, maxVotes]);

  return (
    <div className="my-6 p-6 bg-gradient-to-b from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100 overflow-hidden relative">
      <AnimatePresence>
        {phase === 'spotlight' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center py-8"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="text-4xl mb-3"
            >
              🗳️
            </motion.div>
            <p className="text-lg font-bold text-indigo-700">投票环节</p>
            <p className="text-sm text-indigo-500 mt-1">三位伙伴正在思考自己的选择…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {(phase === 'reveal' || phase === 'counting' || phase === 'done') && (
        <div className="space-y-4">
          <p className="text-center text-sm font-medium text-indigo-600 mb-4">
            投票结果
          </p>
          <div className="flex justify-center gap-8 mb-6">
            {vote.results.map((result, idx) => {
              const agent = agents[result.agent];
              const isRevealed = idx < revealedCount;
              return (
                <motion.div
                  key={result.agent}
                  initial={{ y: 30, opacity: 0 }}
                  animate={
                    isRevealed
                      ? { y: [30, -10, 0], opacity: 1 }
                      : { y: 30, opacity: 0.3 }
                  }
                  transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                  className="flex flex-col items-center"
                >
                  <AgentAvatar agent={agent} size="lg" isActive={isRevealed} />
                  {isRevealed && (
                    <motion.div
                      initial={{ scale: 0, rotate: -10 }}
                      animate={{ scale: 1, rotate: 0 }}
                      className={`mt-2 px-3 py-1.5 rounded-lg text-white text-xs font-bold shadow-md ${agent.accentColor}`}
                    >
                      {result.vote}
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {(phase === 'counting' || phase === 'done') && (
            <div className="space-y-3">
              {allOptions.map((opt) => (
                <div key={opt}>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>{opt}</span>
                    <span>{vote.count[opt]} 票</span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${barProgress[opt] ?? 0}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      className="h-full bg-gradient-to-r from-indigo-400 to-purple-500 rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {phase === 'done' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 pt-4 border-t border-indigo-100 text-center"
            >
              <p className="text-sm font-medium text-indigo-600">讨论结论</p>
              <p className="text-xl font-bold text-indigo-800 mt-1">{vote.final}</p>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};

export default VoteAnimation;
