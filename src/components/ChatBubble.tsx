import type { ReactNode } from 'react';
import type { Agent, Message } from '../types';
import { agents } from '../data/mockData';

interface ChatBubbleProps {
  message: Message;
  agent?: Agent;
  isTyping?: boolean;
  typingContent?: ReactNode;
}

const ChatBubble = ({
  message,
  agent,
  isTyping = false,
  typingContent,
}: ChatBubbleProps) => {
  if (message.agent === 'user') {
    return (
      <div className="flex justify-end mb-4 animate-fade-in">
        <div className="max-w-[80%]">
          <div className="bg-blue-500 text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm">
            <p className="text-sm leading-relaxed">{message.text}</p>
          </div>
          <p className="text-[10px] text-gray-400 text-right mt-1 mr-1">
            你 · {message.timestamp}
          </p>
        </div>
      </div>
    );
  }

  const agentInfo = agent ?? agents[message.agent];

  return (
    <div className="flex gap-3 mb-4 animate-fade-in">
      <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 shadow-sm bg-white">
        {agentInfo.emoji}
      </div>
      <div className="max-w-[80%]">
        <p className="text-xs font-medium text-gray-500 mb-1">
          {agentInfo.name}
        </p>
        <div
          className={`rounded-2xl rounded-tl-sm px-4 py-3 border shadow-sm ${agentInfo.bubbleColor}`}
        >
          <p className="text-sm leading-relaxed">
            {isTyping ? typingContent : message.text}
            {isTyping && (
              <span className="inline-block w-0.5 h-4 bg-current ml-0.5 animate-blink align-middle" />
            )}
          </p>
        </div>
        <p className="text-[10px] text-gray-400 mt-1 ml-1">
          {message.timestamp}
        </p>
      </div>
    </div>
  );
};

export default ChatBubble;
