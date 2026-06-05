import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { Agent, Message } from '../types';
import { agents } from '../data/mockData';

interface ChatBubbleProps {
  message: Message;
  agent?: Agent;
  isTyping?: boolean;
  typingContent?: ReactNode;
  /** 是否播放入场动画（已展示过的消息设为 false） */
  animateEntrance?: boolean;
}

const userVariants = {
  hidden: { opacity: 0, x: 24, scale: 0.88 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 420, damping: 26 },
  },
};

const agentVariants = {
  hidden: { opacity: 0, x: -24, scale: 0.88 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 420, damping: 26 },
  },
};

const avatarVariants = {
  hidden: { scale: 0, rotate: -15 },
  visible: {
    scale: 1,
    rotate: 0,
    transition: { type: 'spring', stiffness: 500, damping: 18, delay: 0.06 },
  },
};

const bubbleVariants = {
  hidden: { opacity: 0, scale: 0.85, originX: 0 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { type: 'spring', stiffness: 450, damping: 24, delay: 0.1 },
  },
};

const ChatBubble = ({
  message,
  agent,
  isTyping = false,
  typingContent,
  animateEntrance = true,
}: ChatBubbleProps) => {
  const motionProps = animateEntrance
    ? { initial: 'hidden', animate: 'visible' }
    : { initial: false, animate: 'visible' };

  if (message.agent === 'user') {
    return (
      <motion.div
        variants={userVariants}
        {...motionProps}
        className="flex justify-end mb-4"
      >
        <div className="max-w-[80%]">
          <motion.div
            variants={bubbleVariants}
            className="bg-blue-500 text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm"
          >
            <p className="text-sm leading-relaxed">{message.text}</p>
          </motion.div>
          <motion.p
            initial={animateEntrance ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="text-[10px] text-gray-400 text-right mt-1 mr-1"
          >
            你 · {message.timestamp}
          </motion.p>
        </div>
      </motion.div>
    );
  }

  const agentInfo = agent ?? agents[message.agent];

  return (
    <motion.div
      variants={agentVariants}
      {...motionProps}
      className="flex gap-3 mb-4"
    >
      <motion.div
        variants={avatarVariants}
        className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 shadow-sm bg-white"
      >
        {agentInfo.emoji}
      </motion.div>
      <div className="max-w-[80%]">
        <motion.p
          initial={animateEntrance ? { opacity: 0, x: -8 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.08 }}
          className="text-xs font-medium text-gray-500 mb-1"
        >
          {agentInfo.name}
        </motion.p>
        <motion.div
          variants={bubbleVariants}
          layout={isTyping ? 'size' : false}
          className={`rounded-2xl rounded-tl-sm px-4 py-3 border shadow-sm ${agentInfo.bubbleColor}`}
        >
          <p className="text-sm leading-relaxed">
            {isTyping ? typingContent : message.text}
            {isTyping && (
              <span className="inline-block w-0.5 h-4 bg-current ml-0.5 animate-blink align-middle" />
            )}
          </p>
        </motion.div>
        {!isTyping && (
          <motion.p
            initial={animateEntrance ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-[10px] text-gray-400 mt-1 ml-1"
          >
            {message.timestamp}
          </motion.p>
        )}
      </div>
    </motion.div>
  );
};

export default ChatBubble;
