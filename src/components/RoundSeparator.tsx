import { motion } from 'framer-motion';

interface RoundSeparatorProps {
  round: number;
}

const RoundSeparator = ({ round }: RoundSeparatorProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="flex items-center gap-3 my-6"
    >
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
      <span className="text-xs text-gray-400 font-medium px-3 py-1 bg-gray-50 rounded-full border border-gray-100">
        第 {round} 轮讨论结束
      </span>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
    </motion.div>
  );
};

export default RoundSeparator;
