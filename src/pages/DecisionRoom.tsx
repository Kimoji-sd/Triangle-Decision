import { useState, useRef, useEffect, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { FiHome } from 'react-icons/fi';
import ArguingAnimation from '../components/ArguingAnimation';
import AgentAvatar from '../components/AgentAvatar';
import ChatBubble from '../components/ChatBubble';
import TypingEffect from '../components/TypingEffect';
import TypingIndicator from '../components/TypingIndicator';
import PauseControl from '../components/PauseControl';
import RoundSeparator from '../components/RoundSeparator';
import VoteAnimation from '../components/VoteAnimation';
import VoteResult from '../components/VoteResult';
import ModelConfigPanel from '../components/ModelConfigPanel';
import { agents } from '../data/mockData';
import {
  extractDiscussionOptions,
  generateSingleRound,
  generateVote,
} from '../services/discussionService';
import {
  loadModelConfig,
  saveModelConfig,
  isModelReady,
} from '../utils/modelStorage';
import type {
  AppPhase,
  DecisionMode,
  DiscussionRound,
  Message,
  ModelConfig,
  VoteSummary,
} from '../types';

const DecisionRoom = () => {
  const [phase, setPhase] = useState<AppPhase>('idle');
  const [mode, setMode] = useState<DecisionMode>('daily');
  const [question, setQuestion] = useState('');
  const [userInput, setUserInput] = useState('');
  const [interjectInput, setInterjectInput] = useState('');
  const [modelConfig, setModelConfig] = useState<ModelConfig>(loadModelConfig);
  const [options, setOptions] = useState<string[]>([]);
  const [loadingText, setLoadingText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [displayedMessages, setDisplayedMessages] = useState<Message[]>([]);
  const [currentTypingMsg, setCurrentTypingMsg] = useState<Message | null>(null);
  const [currentRound, setCurrentRound] = useState(0);
  const [allRounds, setAllRounds] = useState<DiscussionRound[]>([]);
  const [vote, setVote] = useState<VoteSummary | null>(null);
  const [showVoteAnim, setShowVoteAnim] = useState(false);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);
  const [isInterjecting, setIsInterjecting] = useState(false);
  const [playbackStage, setPlaybackStage] = useState<
    'indicator' | 'typing' | null
  >(null);
  const [pendingMsg, setPendingMsg] = useState<Message | null>(null);

  const chatRef = useRef<HTMLDivElement>(null);
  const msgIndexRef = useRef(0);
  const roundIndexRef = useRef(0);
  const allRoundsRef = useRef(allRounds);
  const optionsRef = useRef(options);
  const indicatorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    allRoundsRef.current = allRounds;
  }, [allRounds]);

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const scrollToBottom = useCallback(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [displayedMessages, currentTypingMsg, playbackStage, phase, scrollToBottom]);

  useEffect(() => {
    return () => {
      if (indicatorTimerRef.current) clearTimeout(indicatorTimerRef.current);
    };
  }, []);

  const clearIndicatorTimer = () => {
    if (indicatorTimerRef.current) {
      clearTimeout(indicatorTimerRef.current);
      indicatorTimerRef.current = null;
    }
  };

  const startTypingMessage = (msg: Message) => {
    setPlaybackStage('typing');
    setCurrentTypingMsg(msg);
  };

  const showAgentMessage = (msg: Message) => {
    setPendingMsg(msg);
    setActiveAgent(msg.agent);
    setCurrentTypingMsg(null);
    setPlaybackStage('indicator');

    clearIndicatorTimer();
    indicatorTimerRef.current = setTimeout(() => {
      startTypingMessage(msg);
      setPendingMsg(null);
      indicatorTimerRef.current = null;
    }, 650);
  };

  const handleSaveModelConfig = (config: ModelConfig) => {
    setModelConfig(config);
    saveModelConfig(config);
  };

  const playNextMessage = (
    rounds: DiscussionRound[],
    roundIdx: number,
    msgIdx: number
  ) => {
    if (roundIdx >= rounds.length) return;

    const round = rounds[roundIdx];
    if (msgIdx >= round.messages.length) {
      roundIndexRef.current = roundIdx;
      msgIndexRef.current = 0;
      setCurrentRound(roundIdx + 1);
      setCurrentTypingMsg(null);
      setPlaybackStage(null);
      setPendingMsg(null);
      setActiveAgent(null);
      setPhase('paused');
      return;
    }

    const msg = round.messages[msgIdx];
    roundIndexRef.current = roundIdx;
    msgIndexRef.current = msgIdx;
    showAgentMessage(msg);
  };

  const getUserMessages = (extra?: Message) => {
    const msgs = displayedMessages.filter((m) => m.agent === 'user');
    return extra ? [...msgs, extra] : msgs;
  };

  const startDiscussion = async () => {
    const q = userInput.trim();
    if (!q) return;

    setErrorMsg('');
    setLoadingText(
      isModelReady(modelConfig)
        ? '三位伙伴正在思考中…'
        : '正在准备讨论…'
    );
    setPhase('loading');
    setUserInput('');

    try {
      const extractedOptions = await extractDiscussionOptions(
        q,
        mode,
        modelConfig
      );
      const firstRound = await generateSingleRound(
        q,
        mode,
        modelConfig,
        extractedOptions,
        [],
        []
      );

      setQuestion(q);
      setOptions(extractedOptions);
      setAllRounds([firstRound]);
      setVote(null);
      setDisplayedMessages([]);
      setCurrentTypingMsg(null);
      setPlaybackStage(null);
      setCurrentRound(1);
      setShowVoteAnim(false);
      setIsInterjecting(false);
      msgIndexRef.current = 0;
      roundIndexRef.current = 0;
      setPhase('discussing');
      playNextMessage([firstRound], 0, 0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '生成讨论失败');
      setPhase('idle');
    }
  };

  const handleTypingComplete = useCallback(() => {
    if (!currentTypingMsg) return;

    setDisplayedMessages((prev) => [...prev, currentTypingMsg]);
    setCurrentTypingMsg(null);
    setPlaybackStage(null);
    setActiveAgent(null);

    const nextMsgIdx = msgIndexRef.current + 1;
    const roundIdx = roundIndexRef.current;

    setTimeout(() => {
      playNextMessage(allRoundsRef.current, roundIdx, nextMsgIdx);
    }, 400);
  }, [currentTypingMsg]);

  const handleContinue = async () => {
    setErrorMsg('');
    setLoadingText('伙伴们继续讨论中…');
    setPhase('loading');

    try {
      const newRound = await generateSingleRound(
        question,
        mode,
        modelConfig,
        options,
        allRounds,
        getUserMessages(),
        { type: 'continue' }
      );
      const nextRounds = [...allRounds, newRound];
      setAllRounds(nextRounds);
      roundIndexRef.current = nextRounds.length - 1;
      msgIndexRef.current = 0;
      setPhase('discussing');
      playNextMessage(nextRounds, nextRounds.length - 1, 0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '继续讨论失败');
      setPhase('paused');
    }
  };

  const handleInterject = () => {
    setIsInterjecting(true);
  };

  const submitInterjection = async () => {
    const text = interjectInput.trim();
    if (!text) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      agent: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      round: currentRound,
    };
    setDisplayedMessages((prev) => [...prev, userMsg]);
    setInterjectInput('');
    setIsInterjecting(false);
    setErrorMsg('');
    setLoadingText('伙伴们正在回应你的插话…');
    setPhase('loading');

    try {
      const newRound = await generateSingleRound(
        question,
        mode,
        modelConfig,
        options,
        allRounds,
        getUserMessages(userMsg),
        { type: 'interject', text }
      );
      const nextRounds = [...allRounds, newRound];
      setAllRounds(nextRounds);
      roundIndexRef.current = nextRounds.length - 1;
      msgIndexRef.current = 0;
      setPhase('discussing');
      playNextMessage(nextRounds, nextRounds.length - 1, 0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '插话处理失败');
      setPhase('paused');
    }
  };

  const handleGenerateVote = async () => {
    setErrorMsg('');
    setLoadingText('正在汇总投票结果…');
    setPhase('loading');

    try {
      const voteResult = await generateVote(
        question,
        mode,
        options,
        allRounds,
        modelConfig,
        getUserMessages()
      );
      setVote(voteResult);
      setShowVoteAnim(true);
      setPhase('voting');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '生成投票失败');
      setPhase('paused');
    }
  };

  const handleVoteAnimComplete = useCallback(() => {
    setShowVoteAnim(false);
    setPhase('result');
  }, []);

  const handleRestart = () => {
    clearIndicatorTimer();
    setPhase('idle');
    setQuestion('');
    setOptions([]);
    setDisplayedMessages([]);
    setCurrentTypingMsg(null);
    setCurrentRound(0);
    setAllRounds([]);
    setVote(null);
    setShowVoteAnim(false);
    setUserInput('');
    setInterjectInput('');
    setIsInterjecting(false);
    setPlaybackStage(null);
    setPendingMsg(null);
    setErrorMsg('');
    setLoadingText('');
  };

  const isDiscussing =
    phase === 'discussing' || phase === 'paused' || phase === 'loading';
  const showHomeButton =
    phase === 'result' ||
    phase === 'voting' ||
    phase === 'paused' ||
    phase === 'discussing';

  const renderedRounds = new Map<number, Message[]>();
  displayedMessages.forEach((msg) => {
    const r = msg.round;
    if (!renderedRounds.has(r)) renderedRounds.set(r, []);
    renderedRounds.get(r)!.push(msg);
  });
  const roundNumbers = Array.from(renderedRounds.keys()).sort((a, b) => a - b);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
      <div className="max-w-3xl mx-auto px-4 py-4 sm:py-6">
        {/* 顶部栏 */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-4 mb-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {Object.values(agents).map((a) => (
                  <AgentAvatar
                    key={a.id}
                    agent={a}
                    size="sm"
                    showName={false}
                    isActive={activeAgent === a.id}
                  />
                ))}
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">三角会</h1>
                <p className="text-xs text-gray-400">
                  {isModelReady(modelConfig)
                    ? `已接入 ${modelConfig.modelName}`
                    : '三个伙伴帮你做决定'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {phase === 'idle' && (
                <ModelConfigPanel
                  config={modelConfig}
                  onSave={handleSaveModelConfig}
                  visible
                />
              )}
              {showHomeButton && (
                <button
                  onClick={handleRestart}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  <FiHome />
                  返回首页
                </button>
              )}
              <button
                onClick={() => setMode('daily')}
                disabled={isDiscussing}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                  mode === 'daily'
                    ? 'bg-owl-100 text-owl-700 border border-owl-300'
                    : 'bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100'
                } ${isDiscussing ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                日常模式
              </button>
              <button
                onClick={() => setMode('life')}
                disabled={isDiscussing}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                  mode === 'life'
                    ? 'bg-rabbit-100 text-rabbit-700 border border-rabbit-300'
                    : 'bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100'
                } ${isDiscussing ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                人生模式
              </button>
            </div>
          </div>
          {question && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-400">当前议题</p>
              <p className="text-sm text-gray-700 font-medium">{question}</p>
            </div>
          )}
        </div>

        {/* 聊天区域 */}
        <div
          ref={chatRef}
          className={`bg-white rounded-2xl shadow-md border border-gray-100 p-4 sm:p-6 min-h-[420px] max-h-[60vh] ${
            phase === 'loading'
              ? 'overflow-hidden flex flex-col'
              : 'overflow-y-auto'
          }`}
        >
          {phase === 'idle' && displayedMessages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full py-16 text-center">
              <div className="flex gap-4 mb-6">
                {Object.values(agents).map((a) => (
                  <AgentAvatar key={a.id} agent={a} size="lg" />
                ))}
              </div>
              <h2 className="text-lg font-bold text-gray-700 mb-2">
                有什么决定不了的事？
              </h2>
              <p className="text-sm text-gray-400 max-w-xs">
                输入你的决策问题，奥利、米菲和刺刺会帮你讨论分析
              </p>
              <p className="text-xs text-gray-300 mt-3">
                点击右上角「配置模型」可接入大模型 API
              </p>
            </div>
          )}

          <AnimatePresence>
            {phase === 'loading' && (
              <ArguingAnimation
                key="arguing"
                hint={loadingText || '他们正在激烈讨论中...'}
                subHint={
                  isModelReady(modelConfig)
                    ? `使用 ${modelConfig.modelName} 生成中，请稍候…`
                    : undefined
                }
              />
            )}
          </AnimatePresence>

          {roundNumbers.map((roundNum, idx) => (
            <div key={roundNum}>
              {idx > 0 && <RoundSeparator round={roundNum - 1} />}
              {renderedRounds.get(roundNum)!.map((msg) => (
                <ChatBubble
                  key={msg.id}
                  message={msg}
                  agent={
                    msg.agent !== 'user' ? agents[msg.agent] : undefined
                  }
                  animateEntrance={msg.agent === 'user'}
                />
              ))}
            </div>
          ))}

          <AnimatePresence mode="wait">
            {playbackStage === 'indicator' && pendingMsg && pendingMsg.agent !== 'user' && (
              <TypingIndicator
                key={`indicator-${pendingMsg.id}`}
                agent={agents[pendingMsg.agent]}
              />
            )}
          </AnimatePresence>

          {currentTypingMsg && playbackStage === 'typing' && phase === 'discussing' && (
            <ChatBubble
              key={currentTypingMsg.id}
              message={currentTypingMsg}
              agent={
                currentTypingMsg.agent !== 'user'
                  ? agents[currentTypingMsg.agent]
                  : undefined
              }
              isTyping
              animateEntrance
              typingContent={
                <TypingEffect
                  text={currentTypingMsg.text}
                  speed={25}
                  onComplete={handleTypingComplete}
                />
              }
            />
          )}

          {phase === 'paused' && !isInterjecting && (
            <PauseControl
              onInterject={handleInterject}
              onContinue={handleContinue}
              onGenerateVote={handleGenerateVote}
            />
          )}

          {phase === 'paused' && isInterjecting && (
            <div className="my-6 p-4 bg-blue-50 border border-blue-200 rounded-2xl animate-fade-in">
              <p className="text-sm text-blue-700 mb-3 text-center">
                说出你的想法，伙伴们会纳入后续讨论
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={interjectInput}
                  onChange={(e) => setInterjectInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submitInterjection()}
                  placeholder="我补充一下…"
                  className="flex-1 p-2.5 border border-blue-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  autoFocus
                />
                <button
                  onClick={submitInterjection}
                  className="px-4 py-2.5 bg-blue-500 text-white rounded-xl text-sm hover:bg-blue-600"
                >
                  发送
                </button>
              </div>
            </div>
          )}

          {showVoteAnim && vote && (
            <VoteAnimation vote={vote} onComplete={handleVoteAnimComplete} />
          )}

          {phase === 'result' && vote && !showVoteAnim && (
            <VoteResult
              vote={vote}
              question={question}
              onRestart={handleRestart}
            />
          )}
        </div>

        {/* 底部输入 */}
        <div className="mt-4 bg-white rounded-2xl shadow-md border border-gray-100 p-3">
          {errorMsg && (
            <p className="text-xs text-red-500 mb-2 px-1">{errorMsg}</p>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) =>
                e.key === 'Enter' && phase === 'idle' && startDiscussion()
              }
              placeholder={
                phase === 'idle'
                  ? '输入你的决策问题，比如「中午吃什么」…'
                  : '讨论进行中…'
              }
              disabled={phase !== 'idle'}
              className="flex-1 p-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-owl-300 disabled:bg-gray-50 disabled:text-gray-400"
            />
            <button
              onClick={startDiscussion}
              disabled={phase !== 'idle' || !userInput.trim()}
              className="px-5 py-3 bg-owl-600 text-white rounded-xl hover:bg-owl-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              开始讨论
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DecisionRoom;
