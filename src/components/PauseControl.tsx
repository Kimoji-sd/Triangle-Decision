import { FiMessageCircle, FiPlay } from 'react-icons/fi';

interface PauseControlProps {
  onInterject: () => void;
  onContinue: () => void;
  isLastRound: boolean;
}

const PauseControl = ({
  onInterject,
  onContinue,
  isLastRound,
}: PauseControlProps) => {
  return (
    <div className="my-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl animate-fade-in">
      <p className="text-sm text-amber-800 text-center mb-3">
        {isLastRound
          ? '本轮讨论结束，准备进入投票环节 🗳️'
          : '本轮讨论暂停，你可以插话或继续下一轮'}
      </p>
      <div className="flex justify-center gap-3">
        <button
          onClick={onInterject}
          className="flex items-center gap-2 px-4 py-2 bg-white text-amber-700 border border-amber-300 rounded-xl hover:bg-amber-100 transition-colors text-sm font-medium shadow-sm"
        >
          <FiMessageCircle />
          我要插话
        </button>
        <button
          onClick={onContinue}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-xl hover:bg-amber-600 transition-colors text-sm font-medium shadow-sm"
        >
          <FiPlay />
          {isLastRound ? '开始投票' : '继续讨论'}
        </button>
      </div>
    </div>
  );
};

export default PauseControl;
