import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  Flag,
  Loader2,
  Mic,
  MicOff,
  Send,
} from 'lucide-react';
import type { AnswerEvaluation, InterviewSession, InterviewTurn } from '../types';

const INTERVIEWER_AVATAR = '/src/assets/images/interviewer_avatar_1798702198173.jpg';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface LiveInterviewPageProps {
  session: InterviewSession;
  currentTurn: InterviewTurn | null;
  turns: InterviewTurn[];
  loadingQuestion: boolean;
  evaluating: boolean;
  finishing: boolean;
  lastInterviewerNote: string;
  latestEvaluation: { turn: InterviewTurn; evaluation: AnswerEvaluation } | null;
  error: string;
  onSubmitAnswer: (answer: string, via: 'text' | 'voice') => Promise<void>;
  onNextQuestion: () => Promise<void>;
  onInspectEvaluation: (turnId: string) => void;
  onFinishInterview: () => Promise<void>;
}

export function LiveInterviewPage({
  session,
  currentTurn,
  turns,
  loadingQuestion,
  evaluating,
  finishing,
  lastInterviewerNote,
  latestEvaluation,
  error,
  onSubmitAnswer,
  onNextQuestion,
  onInspectEvaluation,
  onFinishInterview,
}: LiveInterviewPageProps) {
  const [answer, setAnswer] = useState('');
  const [codeMode, setCodeMode] = useState(session.mode === 'Coding');
  const [answeredViaVoice, setAnsweredViaVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(session.durationMinutes * 60);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    const startedAt = session.createdAtMs || Date.now();
    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setRemainingSeconds(Math.max(0, session.durationMinutes * 60 - elapsed));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [session.createdAtMs, session.durationMinutes]);

  useEffect(() => {
    if (currentTurn && !currentTurn.evaluation) {
      setAnswer('');
      setAnsweredViaVoice(false);
      setSpeechError('');
    }
  }, [currentTurn?.id]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleSpeech = () => {
    setSpeechError('');
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setSpeechError('Speech recognition is not supported in this browser. Please type your response.');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onresult = (event) => {
        let finalChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalChunk += `${result[0].transcript} `;
          }
        }
        if (finalChunk.trim()) {
          setAnswer((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${finalChunk.trim()}`);
          setAnsweredViaVoice(true);
        }
      };
      recognition.onerror = (event) => {
        setSpeechError(`Microphone issue (${event.error}). You can continue typing your response.`);
        setListening(false);
      };
      recognition.onend = () => {
        setListening(false);
      };
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setSpeechError('Could not access microphone. Please check browser permissions.');
      setListening(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }
    if (answer.trim().length < 10) return;
    await onSubmitAnswer(answer.trim(), answeredViaVoice ? 'voice' : 'text');
  };

  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');
  const answeredCount = turns.filter((t) => t.evaluation).length;
  const currentIndex = currentTurn?.index ?? Math.min(session.questionCount, answeredCount + 1);
  const progressPct = Math.min(100, Math.round((answeredCount / session.questionCount) * 100));
  const isTurnEvaluated = Boolean(currentTurn?.evaluation);
  const allQuestionsDone = answeredCount >= session.questionCount;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E2DFD5]">
        <div>
          <p className="text-xs text-[#6B7280]">
            {session.role} · {session.mode} Interview · {session.difficulty}
          </p>
          <div className="flex items-center gap-4 mt-1.5">
            <span className="text-sm font-semibold text-[#111827] tabular-nums font-mono">
              Question {currentIndex} of {session.questionCount}
            </span>
            <span className="text-[#C7C3B7]">|</span>
            <span className={`inline-flex items-center gap-1.5 text-sm font-mono tabular-nums ${remainingSeconds < 120 ? 'text-[#BE123C]' : 'text-[#374151]'}`}>
              <Clock className="w-4 h-4 text-[#6B7280]" />
              {mins}:{secs}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onFinishInterview}
          disabled={finishing || answeredCount === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#D4CFC3] hover:border-[#0D5C46] disabled:opacity-40 text-xs font-medium text-[#111827] transition-colors"
        >
          {finishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Flag className="w-3.5 h-3.5" />}
          {finishing ? 'Generating Report...' : 'End & Generate Report'}
        </button>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[#E2DFD5] overflow-hidden">
        <div
          className="h-full bg-[#0D5C46] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <section className="p-6 sm:p-8 rounded-xl bg-white border border-[#E2DFD5]">
        <div className="flex items-start gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#D4CFC3] bg-[#EFEDE6] shrink-0">
            <img
              src={INTERVIEWER_AVATAR}
              alt="AI Interviewer"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#111827]">InterviewIQ Panelist</p>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {currentTurn
                ? `${currentTurn.topic} · ${currentTurn.difficulty}${currentTurn.isFollowUp ? ' · Follow-up' : ''}`
                : 'Preparing question...'}
            </p>
          </div>
        </div>

        {loadingQuestion ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-[#4B5563]">
            <Loader2 className="w-6 h-6 animate-spin text-[#0D5C46]" />
            <p className="text-sm">Formulating the next adaptive question...</p>
          </div>
        ) : currentTurn ? (
          <div className="space-y-4">
            {lastInterviewerNote && (
              <p className="text-sm text-[#4B5563] italic leading-relaxed">
                &ldquo;{lastInterviewerNote}&rdquo;
              </p>
            )}
            <h2
              className="text-xl sm:text-2xl font-medium text-[#111827] leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {currentTurn.question}
            </h2>
          </div>
        ) : (
          <p className="text-sm text-[#4B5563]">No active question loaded.</p>
        )}
      </section>

      {currentTurn && !isTurnEvaluated && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="candidate-answer" className="text-xs font-medium text-[#4B5563]">
              Your Response {answeredViaVoice ? '· Voice transcript captured' : ''}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCodeMode((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  codeMode
                    ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8]'
                    : 'bg-white border-[#D4CFC3] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                {codeMode ? 'Code Format On' : 'Code Format'}
              </button>

              {speechSupported ? (
                <button
                  type="button"
                  onClick={toggleSpeech}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    listening
                      ? 'bg-[#FFF1F2] border-[#FDA4AF] text-[#BE123C]'
                      : 'bg-white border-[#D4CFC3] text-[#374151] hover:border-[#0D5C46]'
                  }`}
                >
                  {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {listening ? 'Stop Recording' : 'Speak Answer'}
                </button>
              ) : (
                <span className="text-xs text-[#6B7280]">Voice input unavailable in this browser</span>
              )}
            </div>
          </div>

          <textarea
            id="candidate-answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={codeMode ? 11 : 7}
            maxLength={9000}
            disabled={evaluating}
            placeholder={
              codeMode
                ? 'Explain your approach, write your code solution, and state time & space complexity...'
                : 'Explain your reasoning clearly with concrete details or examples...'
            }
            className={`w-full p-4 rounded-xl bg-white border border-[#D4CFC3] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none leading-relaxed ${
              codeMode ? 'font-mono text-sm' : 'text-[15px]'
            }`}
          />

          {speechError && (
            <p className="text-xs text-[#B45309]" role="alert">
              {speechError}
            </p>
          )}
          {error && (
            <p className="text-sm text-[#BE123C]" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-[#6B7280] font-mono tabular-nums">
              {answer.trim().length} / 9000 characters
            </span>
            <button
              type="submit"
              disabled={evaluating || loadingQuestion || answer.trim().length < 10}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] disabled:opacity-50 text-sm font-semibold text-white transition-colors"
            >
              {evaluating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Evaluating Answer...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Submit &amp; Evaluate
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {isTurnEvaluated && latestEvaluation && currentTurn && (
        <section className="p-6 sm:p-8 rounded-xl bg-white border border-[#0D5C46]/40 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[#047857] text-xs font-semibold mb-1">
                <CheckCircle2 className="w-4 h-4" />
                Answer Evaluated · {latestEvaluation.evaluation.technicalVerification.verdict}
              </div>
              <h3 className="text-xl font-semibold text-[#111827]">
                {latestEvaluation.evaluation.overallScore} / 100 — {latestEvaluation.evaluation.performanceLabel}
              </h3>
              <p className="text-sm text-[#4B5563] mt-2 max-w-2xl leading-relaxed">
                {latestEvaluation.evaluation.summary}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-y border-[#E2DFD5] py-5">
            {latestEvaluation.evaluation.competencies.map((c) => (
              <div key={c.name}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#374151] font-medium truncate pr-2">{c.name}</span>
                  <span className="font-mono text-[#111827] font-semibold tabular-nums">{c.score}/100</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#E2DFD5] overflow-hidden">
                  <div
                    className={`h-full ${
                      c.score >= 75 ? 'bg-[#047857]' : c.score >= 60 ? 'bg-[#1D4ED8]' : c.score >= 40 ? 'bg-[#B45309]' : 'bg-[#BE123C]'
                    }`}
                    style={{ width: `${c.score}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#6B7280] mt-1">Weight {c.weight}% · {c.label}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onInspectEvaluation(currentTurn.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] hover:border-[#0D5C46] text-sm font-medium text-[#111827] transition-colors"
            >
              <ClipboardCheck className="w-4 h-4 text-[#0D5C46]" />
              View Full Technical Feedback
            </button>

            {allQuestionsDone ? (
              <button
                type="button"
                onClick={onFinishInterview}
                disabled={finishing}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-sm font-semibold text-white transition-colors"
              >
                {finishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flag className="w-4 h-4" />}
                {finishing ? 'Generating Final Report...' : 'Generate Final Report'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onNextQuestion}
                disabled={loadingQuestion}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-sm font-semibold text-white transition-colors"
              >
                Next Question
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
