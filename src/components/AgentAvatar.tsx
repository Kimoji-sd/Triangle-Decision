import type { Agent } from '../types';

interface AgentAvatarProps {
  agent: Agent;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  isActive?: boolean;
}

const sizeClasses = {
  sm: 'w-9 h-9 text-base',
  md: 'w-12 h-12 text-xl',
  lg: 'w-16 h-16 text-3xl',
};

const accessorySizes = {
  sm: 'text-[10px] -top-0.5 -right-0.5',
  md: 'text-xs -top-1 -right-1',
  lg: 'text-sm -top-1 -right-1',
};

const AgentAvatar = ({
  agent,
  size = 'md',
  showName = true,
  isActive = false,
}: AgentAvatarProps) => {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative">
        <div
          className={`${sizeClasses[size]} rounded-full flex items-center justify-center border-2 shadow-sm transition-transform ${
            agent.color.split(' ')[0]
          } ${agent.color.split(' ').slice(1).join(' ')} ${
            isActive ? 'scale-110 ring-2 ring-offset-1 ring-gray-300' : ''
          }`}
        >
          <span role="img" aria-label={agent.shortName}>
            {agent.emoji}
          </span>
        </div>
        <span
          className={`absolute ${accessorySizes[size]} bg-white rounded-full px-0.5 shadow`}
        >
          {agent.accessory}
        </span>
      </div>
      {showName && (
        <span className="text-xs font-medium text-gray-600 whitespace-nowrap">
          {agent.shortName}
        </span>
      )}
    </div>
  );
};

export default AgentAvatar;
