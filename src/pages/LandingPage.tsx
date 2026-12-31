import { useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy, FileText, ShieldCheck, Target, X } from 'lucide-react';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../lib/demoStorage';

interface LandingPageProps {
  onStart: () => void;
  onDemoLogin: (email: string, password: string) => void;
  authLoading: boolean;
  isSignedIn: boolean;
  authError: string;
}

const HERO_IMAGE = '/src/assets/images/hero_studio_1798702197686.jpg';
const PRISMS_IMAGE = '/src/assets/images/evaluation_prisms_1798702198790.jpg';

const COMPETENCIES = [
  {
    index: '01',
    name: 'Technical Accuracy',
    detail: 'Verifies definitions, mechanisms, and claims against actual technical truth. Flags misconceptions directly.',
  },
  {
    index: '02',
    name: 'Conceptual Understanding',
    detail: 'Checks whether you can explain why a system works instead of reciting memorized textbook phrasing.',
  },
  {
    index: '03',
    name: 'Problem-Solving Ability',
    detail: 'Evaluates step-by-step reasoning, edge cases, complexity trade-offs, and alternative approaches.',
  },
  {
    index: '04',
    name: 'Communication Skills',
    detail: 'Scores clarity, logical structure, conciseness, and relevance to the exact question asked.',
  },
  {
    index: '05',
    name: 'Practical Knowledge',
    detail: 'Assesses how well you connect theory to real-world implementation, examples, and production trade-offs.',
  },
  {
    index: '06',
    name: 'Answer Completeness',
    detail: 'Identifies which parts of the prompt were addressed thoroughly and which crucial details were omitted.',
  },
];

const JOURNEY_STEPS = [
  { step: '01', title: 'Candidate Profile', copy: 'Set your degree, target role, stack, and experience level.' },
  { step: '02', title: 'Adaptive Simulator', copy: 'One realistic question at a time, using text or speech-to-text.' },
  { step: '03', title: 'Evidence-Based Scoring', copy: 'Weighted competency scores backed by quotes from your answer.' },
  { step: '04', title: 'Verification & Rewrite', copy: 'Catch wrong claims, inspect gaps, and study an ideal answer.' },
  { step: '05', title: 'Report & Study Plan', copy: 'Export a PDF report and drill weak topics with your AI mentor.' },
];

export function LandingPage({ onStart, onDemoLogin, authLoading, isSignedIn, authError }: LandingPageProps) {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [demoEmailInput, setDemoEmailInput] = useState('');
  const [demoPasswordInput, setDemoPasswordInput] = useState('');
  const [demoFormError, setDemoFormError] = useState('');
  const [copiedField, setCopiedField] = useState<'email' | 'password' | null>(null);

  const handlePrimaryClick = () => {
    if (isSignedIn) {
      onStart();
    } else {
      setDemoFormError('');
      setShowAuthModal(true);
    }
  };

  const handleCopy = async (field: 'email' | 'password', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFillDemo = () => {
    setDemoEmailInput(DEMO_EMAIL);
    setDemoPasswordInput(DEMO_PASSWORD);
    setDemoFormError('');
  };

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      demoEmailInput.trim().toLowerCase() !== DEMO_EMAIL.toLowerCase() ||
      demoPasswordInput.trim() !== DEMO_PASSWORD
    ) {
      setDemoFormError('Invalid demo credentials. Use the email and password listed above.');
      return;
    }
    setDemoFormError('');
    setShowAuthModal(false);
    onDemoLogin(demoEmailInput.trim(), demoPasswordInput.trim());
  };

  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#111827]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[#F6F5F0]/90 backdrop-blur-md border-b border-[#E2DFD5]">
        <div className="max-w-[1200px] mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-xl font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Interview<span className="text-[#0D5C46] italic">IQ</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5563]">
            <a href="#engine" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              Evaluation Engine
            </a>
            <a href="#competencies" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              Competencies
            </a>
            <a href="#scoring" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              Scoring Scale
            </a>
            <a href="#workflow" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
          </nav>

          <button
            onClick={handlePrimaryClick}
            disabled={authLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] disabled:opacity-60 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            {authLoading ? 'Signing in...' : isSignedIn ? 'Open Workspace' : 'Sign In'}
          </button>
        </div>
      </header>

      <main id="top">
        {/* Editorial Split Hero */}
        <section className="border-b border-[#E2DFD5]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-[#0D5C46] mb-5">
                AI Interview Evaluation Platform · Technical, Coding, HR &amp; Behavioural
              </p>
              <h1
                className="text-4xl sm:text-6xl font-semibold tracking-tight text-[#111827] leading-[1.06] mb-6"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Practice interviews that verify every claim you make.
              </h1>
              <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed max-w-xl mb-10">
                InterviewIQ simulates adaptive hiring interviews, scores your actual answers across weighted competencies, catches technically incorrect statements with evidence quotes, and builds a personalized recovery plan.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={handlePrimaryClick}
                  disabled={authLoading}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
                >
                  {authLoading
                    ? 'Connecting...'
                    : isSignedIn
                    ? 'Go to Your Dashboard'
                    : 'Start Practice'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#engine"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#D4CFC3] hover:border-[#0D5C46] text-sm font-medium text-[#111827] transition-colors"
                >
                  Inspect Evaluation Rubric
                </a>
              </div>

              {authError && (
                <p className="mt-4 text-sm text-[#BE123C]" role="alert">
                  {authError}
                </p>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[320px] rounded-2xl overflow-hidden border border-[#DEDAD0] bg-[#1C242B] relative shadow-[0_8px_30px_rgba(17,24,39,0.06)]">
                <img
                  src={HERO_IMAGE}
                  alt="Minimalist architectural interview studio"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/80 via-[#111827]/15 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6">
                  <p className="text-xs font-mono text-[#D1FAE5] mb-1">Adaptive Interview Room</p>
                  <p className="text-sm text-white/95 leading-relaxed">
                    Text, code format, and live browser speech-to-text with real-time follow-ups.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Proof Strip */}
        <section className="border-b border-[#E2DFD5] bg-[#EFEDE6]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="text-3xl font-semibold text-[#111827] tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
                6
              </p>
              <p className="text-sm text-[#4B5563] mt-1">Weighted competencies evaluated per answer</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-[#111827] tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
                5
              </p>
              <p className="text-sm text-[#4B5563] mt-1">Interview modes from Coding to Behavioural</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-[#111827] tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
                9+
              </p>
              <p className="text-sm text-[#4B5563] mt-1">Target role tracks plus custom role input</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-[#111827] tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
                PDF
              </p>
              <p className="text-sm text-[#4B5563] mt-1">Exportable final readiness &amp; gap report</p>
            </div>
          </div>
        </section>

        {/* Evaluation Engine Split */}
        <section id="engine" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#B45309] mb-3">
                Evidence-Based Verification
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111827] leading-tight mb-5">
                Every score is tied to your exact words—never generic praise.
              </h2>
              <p className="text-[#4B5563] leading-relaxed mb-8">
                Confident phrasing never hides an incorrect explanation. For every technical answer, InterviewIQ verifies factual statements, quotes mistakes verbatim, explains the flaw, and shows what a strong candidate would have said instead.
              </p>

              <div className="space-y-5">
                <div className="flex gap-3.5">
                  <ShieldCheck className="w-5 h-5 text-[#0D5C46] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#111827] font-sans">Technical Correctness Check</h3>
                    <p className="text-sm text-[#4B5563] mt-1">
                      Classifies responses as Correct, Partially Correct, Incorrect, or Insufficient Information to Verify.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3.5">
                  <Target className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#111827] font-sans">Weakness Diagnostics</h3>
                    <p className="text-sm text-[#4B5563] mt-1">
                      Pinpoints the exact problem, quotes supporting evidence, explains interview impact, and prescribes a fix.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3.5">
                  <FileText className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#111827] font-sans">Three-Part Answer Rewrite</h3>
                    <p className="text-sm text-[#4B5563] mt-1">
                      Compares what you said, what was missing, and an experience-appropriate ideal answer with key terms.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[340px] rounded-2xl overflow-hidden border border-[#DEDAD0] bg-white relative">
                <img
                  src={PRISMS_IMAGE}
                  alt="Precision glass prisms illustrating structured competency decomposition"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/85 via-transparent to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8">
                  <p className="text-xs font-mono text-[#D1FAE5] mb-1">Verdict &amp; Weighting</p>
                  <p className="text-base font-medium text-white">
                    Decomposes every answer across distinct weighted signals instead of a single opaque score.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Competencies Grid */}
        <section id="competencies" className="border-t border-[#E2DFD5] bg-[#EFEDE6]/60 py-20 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-14">
              <p className="text-xs font-medium text-[#0D5C46] mb-3">Competency Framework</p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111827]">
                Six core dimensions, dynamically weighted per question.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
              {COMPETENCIES.map((c) => (
                <div key={c.index} className="pt-5 border-t border-[#D4CFC3]">
                  <span className="text-xs font-mono text-[#0D5C46] tabular-nums">{c.index}</span>
                  <h3 className="text-lg font-semibold text-[#111827] mt-2 mb-2">{c.name}</h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed">{c.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Scoring Rubric */}
        <section id="scoring" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-20 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#B45309] mb-3">Scoring Interpretation</p>
              <h2 className="text-3xl font-semibold tracking-tight text-[#111827] mb-4">
                Transparent bands with strict technical guardrails.
              </h2>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Overall scores are mathematically calculated from weighted competencies. Fundamentally incorrect technical answers are capped so fluent delivery can never mask factual errors.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#E2DFD5] border-y border-[#E2DFD5]">
              {[
                { range: '90 – 100', label: 'Excellent', desc: 'Complete, technically accurate, structured, with practical examples.', tone: 'text-[#047857]' },
                { range: '75 – 89', label: 'Good', desc: 'Solid accuracy and reasoning with minor omissions or polish needed.', tone: 'text-[#1D4ED8]' },
                { range: '60 – 74', label: 'Average', desc: 'Core idea present, but lacks depth, examples, or full completeness.', tone: 'text-[#B45309]' },
                { range: '40 – 59', label: 'Needs Improvement', desc: 'Partial understanding with notable gaps, vagueness, or errors.', tone: 'text-[#C2410C]' },
                { range: '0 – 39', label: 'Poor', desc: 'Incorrect concepts, off-topic content, or insufficient response.', tone: 'text-[#BE123C]' },
              ].map((row) => (
                <div key={row.range} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-5">
                    <span className="font-mono text-sm text-[#111827] tabular-nums w-20 shrink-0">{row.range}</span>
                    <span className={`text-sm font-semibold w-40 shrink-0 ${row.tone}`}>{row.label}</span>
                  </div>
                  <p className="text-sm text-[#4B5563] sm:text-right">{row.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="border-t border-[#E2DFD5] bg-[#EFEDE6]/60 py-20 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-[#0D5C46] mb-3">End-to-End Coaching Loop</p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111827]">
                From onboarding to targeted practice drills.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {JOURNEY_STEPS.map((item) => (
                <div key={item.step} className="p-5 rounded-xl bg-white border border-[#E2DFD5]">
                  <span className="text-xs font-mono text-[#0D5C46] tabular-nums">{item.step}</span>
                  <h3 className="text-sm font-semibold text-[#111827] mt-2 mb-1.5 font-sans">{item.title}</h3>
                  <p className="text-xs text-[#4B5563] leading-relaxed">{item.copy}</p>
                </div>
              ))}
            </div>

            <div className="mt-16 pt-12 border-t border-[#D4CFC3] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h3 className="text-2xl font-semibold text-[#111827]">Ready for your next mock interview?</h3>
                <p className="text-sm text-[#4B5563] mt-1 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                  History, evaluations, learning plans, and mentor chats persist across sessions.
                </p>
              </div>
              <button
                onClick={handlePrimaryClick}
                disabled={authLoading}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
              >
                {isSignedIn ? 'Open Workspace' : 'Start Free Session'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2DFD5] bg-[#F6F5F0] py-8">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
          <span style={{ fontFamily: 'var(--font-display)' }} className="text-[#111827] text-sm font-semibold">
            Interview<span className="text-[#0D5C46] italic">IQ</span>
          </span>
          <span>Your Personal AI Interview Coach · Evidence-based evaluation &amp; preparation</span>
        </div>
      </footer>

      {showAuthModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signin-dialog-title"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-[#E2DFD5] shadow-2xl p-6 sm:p-7 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="signin-dialog-title"
                  className="text-2xl font-semibold text-[#111827]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Sign in to InterviewIQ
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  Choose cloud sync with Google or try the demo account immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                aria-label="Close sign in dialog"
                className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F6F5F0]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAuthModal(false);
                onStart();
              }}
              disabled={authLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
            >
              {authLoading ? 'Connecting...' : 'Continue with Google (Cloud Sync)'}
              <ArrowRight className="w-4 h-4" />
            </button>

            {authError && (
              <p className="text-xs text-[#BE123C]" role="alert">
                {authError}
              </p>
            )}

            <div className="relative flex items-center gap-3">
              <div className="flex-1 h-px bg-[#E2DFD5]" />
              <span className="text-[11px] font-medium text-[#6B7280]">or use demo credentials</span>
              <div className="flex-1 h-px bg-[#E2DFD5]" />
            </div>

            {/* Displayed Demo Credentials */}
            <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-[#E2DFD5] space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B7280]">Email</span>
                <div className="flex items-center gap-1.5">
                  <code className="font-mono text-[#111827] font-medium">{DEMO_EMAIL}</code>
                  <button
                    type="button"
                    onClick={() => handleCopy('email', DEMO_EMAIL)}
                    aria-label="Copy demo email"
                    className="p-1 text-[#6B7280] hover:text-[#0D5C46]"
                  >
                    {copiedField === 'email' ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B7280]">Password</span>
                <div className="flex items-center gap-1.5">
                  <code className="font-mono text-[#111827] font-medium">{DEMO_PASSWORD}</code>
                  <button
                    type="button"
                    onClick={() => handleCopy('password', DEMO_PASSWORD)}
                    aria-label="Copy demo password"
                    className="p-1 text-[#6B7280] hover:text-[#0D5C46]"
                  >
                    {copiedField === 'password' ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="w-full mt-1 py-1.5 rounded-md border border-[#D4CFC3] bg-white hover:border-[#0D5C46] text-xs font-medium text-[#0D5C46] transition-colors"
              >
                Auto-fill demo credentials
              </button>
            </div>

            <form onSubmit={handleDemoSubmit} className="space-y-3">
              <label className="block">
                <span className="text-xs font-medium text-[#4B5563] block mb-1">Email</span>
                <input
                  type="email"
                  value={demoEmailInput}
                  onChange={(e) => setDemoEmailInput(e.target.value)}
                  placeholder={DEMO_EMAIL}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#4B5563] block mb-1">Password</span>
                <input
                  type="password"
                  value={demoPasswordInput}
                  onChange={(e) => setDemoPasswordInput(e.target.value)}
                  placeholder="Enter demo password"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                />
              </label>

              {demoFormError && (
                <p className="text-xs text-[#BE123C]" role="alert">
                  {demoFormError}
                </p>
              )}

              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded-lg bg-[#EFEDE6] hover:bg-[#E2DFD5] border border-[#D4CFC3] text-sm font-semibold text-[#111827] transition-colors"
              >
                Sign in with Demo Account
              </button>
            </form>

            <p className="text-[11px] text-[#6B7280] text-center leading-relaxed">
              Demo sessions save locally in your browser while using live AI interview generation and evaluation.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
