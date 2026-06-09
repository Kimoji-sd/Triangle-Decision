import { FiMessageCircle, FiPlay, FiCheckSquare } from 'react-icons/fi';

interface PauseControlProps {
  onInterject: () => void;
  onContinue: () => void;
  onGenerateVote: () => void;
}

const PauseControl = ({
  onInterject,
  onContinue,
  onGenerateVote,
}: PauseControlProps) => {
  return (
    <div className="my-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl animate-fade-in">
      <p className="text-sm text-amber-800 text-center mb-3">
        本轮讨论暂停，你可以插话、继续讨论，或提前生成投票结果
      </p>
      <div className="flex justify-center gap-3 flex-wrap">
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
          继续讨论
        </button>
        <button
          onClick={onGenerateVote}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-500 text-white rounded-xl hover:bg-indigo-600 transition-colors text-sm font-medium shadow-sm"
        >
          <FiCheckSquare />
          生成投票结果
        </button>
      </div>
    </div>
  );
};

export default PauseControl;
