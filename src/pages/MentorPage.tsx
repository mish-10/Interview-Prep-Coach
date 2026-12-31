import { useEffect, useRef, useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import type { MentorMessage, UserProfile } from '../types';

const MENTOR_AVATAR = '/src/assets/images/interviewer_avatar_1798702198173.jpg';

interface MentorPageProps {
  profile: UserProfile | null;
  messages: MentorMessage[];
  contextSummary: string;
  prefillPrompt?: string;
  onClearPrefill?: () => void;
  sending: boolean;
  error: string;
  onSendMessage: (message: string) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

const STARTER_PROMPTS = [
  'Why was my last answer marked partially correct or incorrect?',
  'Explain the technical concept I struggled with most in simple terms.',
  'Give me a realistic follow-up question targeting my weakest area.',
  'What should I prioritize studying before my next interview?',
];

export function MentorPage({
  profile,
  messages,
  contextSummary,
  prefillPrompt,
  onClearPrefill,
  sending,
  error,
  onSendMessage,
  onClearHistory,
}: MentorPageProps) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onClearPrefill?.();
    }
  }, [prefillPrompt, onClearPrefill]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col min-h-[calc(100vh-11rem)]">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E2DFD5]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#D4CFC3] bg-[#EFEDE6] shrink-0">
            <img
              src={MENTOR_AVATAR}
              alt="AI Interview Mentor"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">
              AI Interview Mentor
            </h1>
            <p className="text-xs text-[#6B7280]">
              Grounded in your {profile?.targetRole || 'target role'} profile and evaluation history
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D4CFC3] hover:border-[#BE123C] text-xs text-[#4B5563] hover:text-[#BE123C] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        )}
      </div>

      {contextSummary && (
        <div className="my-4 p-3.5 rounded-lg bg-[#EFEDE6] border border-[#DEDAD0] text-xs text-[#374151] line-clamp-2">
          <span className="font-semibold text-[#0D5C46]">Active context: </span>
          {contextSummary}
        </div>
      )}

      <div className="flex-1 py-4 space-y-5 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="py-8 space-y-6">
            <p className="text-sm text-[#4B5563] max-w-xl leading-relaxed">
              Ask about any mistake from your previous interviews, request plain-English explanations of difficult concepts, or drill follow-up questions tailored to your actual weak areas.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => onSendMessage(prompt)}
                  disabled={sending}
                  className="p-4 rounded-xl bg-white border border-[#E2DFD5] hover:border-[#0D5C46] text-left text-xs text-[#111827] leading-relaxed transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] p-4 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#ECF5F1] border border-[#B7DCD0] text-[#111827]'
                    : 'bg-white border border-[#E2DFD5] text-[#1F2937]'
                }`}
              >
                <p className="text-[11px] font-semibold text-[#6B7280] mb-1.5">
                  {msg.role === 'user' ? profile?.name || 'You' : 'AI Interview Mentor'}
                </p>
                {msg.content}
              </div>
            </div>
          ))
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="px-4 py-3 rounded-xl bg-white border border-[#E2DFD5] text-xs text-[#4B5563] inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0D5C46]" />
              Reviewing your history &amp; composing reply...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <p className="text-xs text-[#BE123C] mb-2" role="alert">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="pt-4 border-t border-[#E2DFD5] flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={4000}
          placeholder="Ask your AI mentor a question..."
          className="flex-1 px-4 py-3 rounded-xl bg-white border border-[#D4CFC3] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0D5C46] hover:bg-[#0A4837] disabled:opacity-50 text-sm font-semibold text-white transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
}
