import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { agents } from '../data/mockData';

interface ArguingAnimationProps {
  hint?: string;
  subHint?: string;
}

const FRAGMENTS = ['❓', '❗', '💬', '💡'];
const FRAGMENT_COLORS = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6'];

type FragmentItem = {
  id: number;
  char: string;
  left: number;
  top: number;
  color: string;
  duration: number;
};

let itemId = 0;

const ArguingAnimation = ({
  hint = '他们正在激烈讨论中...',
  subHint,
}: ArguingAnimationProps) => {
  const [fragments, setFragments] = useState<FragmentItem[]>([]);

  const spawnFragment = useCallback(() => {
    const id = ++itemId;
    const item: FragmentItem = {
      id,
      char: FRAGMENTS[Math.floor(Math.random() * FRAGMENTS.length)],
      left: 12 + Math.random() * 76,
      top: 15 + Math.random() * 30,
      color: FRAGMENT_COLORS[Math.floor(Math.random() * FRAGMENT_COLORS.length)],
      duration: 1.6 + Math.random() * 1.4,
    };
    setFragments((prev) => [...prev, item]);
    setTimeout(() => setFragments((prev) => prev.filter((f) => f.id !== id)), 2200);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const loop = () => {
      if (cancelled) return;
      spawnFragment();
      timer = setTimeout(loop, 500 + Math.random() * 500);
    };

    loop();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [spawnFragment]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="relative flex-1 h-full w-full min-h-0 bg-white overflow-hidden"
    >
        <motion.p
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[3%] left-1/2 -translate-x-1/2 text-gray-400 text-xs tracking-wide whitespace-nowrap"
        >
          {hint}
        </motion.p>

        {/* 猫头鹰 */}
        <div className="absolute left-[10%] top-[17%] flex flex-col items-center w-[20%]">
          <motion.div
            animate={{
              y: [0, -14, -22, -10, 0],
              rotate: [0, -3, 0, 3, 0],
              scaleY: [1, 1.15, 1.3, 1.15, 1],
            }}
            transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span className="text-[clamp(2.5rem,10vmin,3.25rem)] leading-none block">
              {agents.owl.emoji}
            </span>
          </motion.div>
          <span className="text-[13px] font-bold text-blue-600 mt-1">{agents.owl.shortName}</span>
          <span className="text-[10px] text-gray-400 mt-0.5">理性分析中...</span>
        </div>

        {/* 兔子 */}
        <div className="absolute right-[10%] top-[17%] flex flex-col items-center w-[20%]">
          <motion.div
            animate={{
              x: [0, -8, 6, -4, 8, 0],
              y: [0, -6, -12, -18, -8, 0],
            }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          >
            <motion.span
              animate={{ rotate: [-8, 8, -8] }}
              transition={{ duration: 0.6, repeat: Infinity, ease: 'easeInOut' }}
              className="text-[clamp(2.5rem,10vmin,3.25rem)] leading-none block"
            >
              {agents.rabbit.emoji}
            </motion.span>
          </motion.div>
          <span className="text-[13px] font-bold text-pink-600 mt-1">{agents.rabbit.shortName}</span>
          <span className="text-[10px] text-gray-400 mt-0.5">感受中...</span>
        </div>

        {/* 刺猬 */}
        <div className="absolute left-1/2 -translate-x-1/2 top-[46%] flex flex-col items-center w-[20%]">
          <motion.div
            animate={{
              x: [0, -4, 3, -2, 4, -3, 0],
              y: [0, -3, 2, -5, 1, -2, 0],
              scale: [1, 1.08, 1, 1.06, 1, 1.05, 1],
            }}
            transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span className="text-[clamp(2.5rem,10vmin,3.25rem)] leading-none block">
              {agents.hedgehog.emoji}
            </span>
          </motion.div>
          <span className="text-[13px] font-bold text-emerald-600 mt-1">{agents.hedgehog.shortName}</span>
          <span className="text-[10px] text-gray-400 mt-0.5">风险评估中...</span>
        </div>

        {/* 飞出碎片 */}
        <AnimatePresence>
          {fragments.map((frag) => (
            <motion.span
              key={frag.id}
              initial={{ opacity: 1, y: 0, scale: 0.5, rotate: 0 }}
              animate={{
                opacity: [1, 1, 0],
                y: [0, -30, -100],
                scale: [0.5, 1.1, 0.8],
                rotate: [0, 15, -10],
              }}
              transition={{ duration: frag.duration, ease: 'easeOut' }}
              className="absolute text-[22px] pointer-events-none"
              style={{
                left: `${frag.left}%`,
                top: `${frag.top}%`,
                color: frag.color,
              }}
            >
              {frag.char}
            </motion.span>
          ))}
        </AnimatePresence>

        {/* 加载条 */}
        <div className="absolute bottom-[12%] left-1/2 -translate-x-1/2 w-1/2 max-w-60 h-1 bg-gray-200 rounded-full overflow-hidden">
          <motion.div
            animate={{ x: ['-100%', '380%'] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-1/2 h-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, #3b82f6, #ec4899 50%, #10b981)',
            }}
          />
        </div>

        {subHint && (
          <p className="absolute bottom-[4%] left-1/2 -translate-x-1/2 text-xs text-gray-400 whitespace-nowrap">
            {subHint}
          </p>
        )}
    </motion.div>
  );
};

export default ArguingAnimation;
