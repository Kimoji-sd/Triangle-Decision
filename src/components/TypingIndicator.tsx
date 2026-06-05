import { motion } from 'framer-motion';
import type { Agent } from '../types';

interface TypingIndicatorProps {
  agent: Agent;
}

const TypingIndicator = ({ agent }: TypingIndicatorProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      className="flex gap-3 mb-4"
    >
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 20, delay: 0.05 }}
        className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 shadow-sm bg-white"
      >
        {agent.emoji}
      </motion.div>
      <div className="max-w-[80%]">
        <p className="text-xs font-medium text-gray-500 mb-1">{agent.name}</p>
        <div
          className={`inline-flex items-center gap-1 rounded-2xl rounded-tl-sm px-4 py-3 border shadow-sm ${agent.bubbleColor}`}
        >
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="w-2 h-2 rounded-full bg-gray-400"
              animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }}
              transition={{
                duration: 0.6,
                repeat: Infinity,
                delay: i * 0.15,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default TypingIndicator;
