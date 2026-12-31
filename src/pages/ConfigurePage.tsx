import { useState } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import {
  INTERVIEW_MODES,
  POPULAR_ROLES,
  type DifficultyLevel,
  type ExperienceLevel,
  type InterviewConfig,
  type InterviewMode,
  type UserProfile,
} from '../types';

interface ConfigurePageProps {
  profile: UserProfile | null;
  presetTopics?: string[];
  presetRole?: string;
  presetMode?: InterviewMode;
  onStartInterview: (config: InterviewConfig) => Promise<void>;
  starting: boolean;
}

export function ConfigurePage({
  profile,
  presetTopics,
  presetRole,
  presetMode,
  onStartInterview,
  starting,
}: ConfigurePageProps) {
  const initialRole = presetRole || profile?.targetRole || POPULAR_ROLES[0];
  const [role, setRole] = useState(initialRole);
  const [mode, setMode] = useState<InterviewMode>(presetMode || 'Technical');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    profile?.difficultyPreference || 'Adaptive',
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    profile?.experienceLevel || 'Intermediate',
  );
  const [questionCount, setQuestionCount] = useState(5);
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [topics, setTopics] = useState<string[]>(
    presetTopics?.length
      ? presetTopics
      : profile?.technologies?.slice(0, 5) || ['Data Structures', 'SQL'],
  );
  const [topicInput, setTopicInput] = useState('');
  const [error, setError] = useState('');

  const addTopic = (val: string) => {
    const clean = val.trim();
    if (!clean) return;
    if (topics.some((t) => t.toLowerCase() === clean.toLowerCase())) return;
    if (topics.length >= 15) return;
    setTopics((prev) => [...prev, clean]);
    setTopicInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!role.trim()) {
      setError('Please enter a target job role.');
      return;
    }
    try {
      await onStartInterview({
        role: role.trim(),
        mode,
        difficulty,
        experienceLevel,
        topics: topics.length ? topics : [role.trim()],
        questionCount,
        durationMinutes,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start interview session.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#0D5C46] mb-2">Session Setup</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#111827]">
          Configure your interview
        </h1>
        <p className="text-sm text-[#4B5563] mt-2">
          Questions are generated dynamically based on your role, selected mode, focus topics, and previous responses.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <section className="p-6 rounded-xl bg-white border border-[#E2DFD5]">
            <h2 className="text-sm font-semibold text-[#111827] mb-4 font-sans">Interview Mode</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {INTERVIEW_MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`p-4 rounded-lg text-left border transition-colors ${
                      active
                        ? 'bg-[#ECF5F1] border-[#0D5C46] text-[#111827]'
                        : 'bg-[#FAF9F5] border-[#E2DFD5] text-[#374151] hover:border-[#B5B0A2]'
                    }`}
                  >
                    <p className="text-sm font-semibold">{m.title}</p>
                    <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">{m.description}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-5">
            <h2 className="text-sm font-semibold text-[#111827] font-sans">Role &amp; Calibration</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#4B5563] block mb-1.5">Target Job Role</span>
                <input
                  type="text"
                  list="popular-roles-list"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Select or type any job role"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] focus:border-[#0D5C46] focus:outline-none"
                />
                <datalist id="popular-roles-list">
                  {POPULAR_ROLES.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#4B5563] block mb-1.5">Difficulty Level</span>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] focus:border-[#0D5C46] focus:outline-none"
                >
                  <option value="Adaptive">Adaptive (dynamic)</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#4B5563] block mb-1.5">Experience Level</span>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] focus:border-[#0D5C46] focus:outline-none"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#4B5563] block mb-1.5">
                  Number of Questions: <span className="text-[#111827] font-mono tabular-nums font-semibold">{questionCount}</span>
                </span>
                <input
                  type="range"
                  min={3}
                  max={10}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full accent-[#0D5C46] mt-2"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#4B5563] block mb-1.5">
                  Duration: <span className="text-[#111827] font-mono tabular-nums font-semibold">{durationMinutes} min</span>
                </span>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full accent-[#0D5C46] mt-2"
                />
              </label>
            </div>
          </section>

          <section className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-4">
            <h2 className="text-sm font-semibold text-[#111827] font-sans">Specific Topics &amp; Technologies</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTopic(topicInput);
                  }
                }}
                placeholder="e.g., SQL JOINs, REST APIs, Dynamic Programming"
                className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addTopic(topicInput)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#EFEDE6] hover:bg-[#E2DFD5] border border-[#D4CFC3] text-sm font-medium text-[#111827]"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            {topics.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {topics.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#FEF3C7]/70 border border-[#F59E0B]/40 text-xs font-medium text-[#92400E]"
                  >
                    {t}
                    <button
                      type="button"
                      onClick={() => setTopics((prev) => prev.filter((item) => item !== t))}
                      aria-label={`Remove ${t}`}
                      className="text-[#92400E]/70 hover:text-[#78350F]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-24 p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-5">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">Session Summary</p>
            <h3 className="text-lg font-semibold text-[#111827] mt-1">{role || 'Custom Role'}</h3>
          </div>

          <dl className="space-y-3 text-sm border-y border-[#E2DFD5] py-4">
            <div className="flex justify-between gap-4">
              <dt className="text-[#6B7280]">Mode</dt>
              <dd className="text-[#111827] font-medium">{mode}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6B7280]">Difficulty</dt>
              <dd className="text-[#111827] font-medium">{difficulty}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6B7280]">Experience</dt>
              <dd className="text-[#111827] font-medium">{experienceLevel}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6B7280]">Questions</dt>
              <dd className="text-[#111827] font-mono tabular-nums">{questionCount}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6B7280]">Timer</dt>
              <dd className="text-[#111827] font-mono tabular-nums">{durationMinutes}:00</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6B7280]">Focus Topics</dt>
              <dd className="text-[#111827] font-mono tabular-nums">{topics.length || 1}</dd>
            </div>
          </dl>

          <p className="text-xs text-[#4B5563] leading-relaxed">
            Every submitted response is evaluated for weighted competencies, technical correctness, specific weaknesses, and rewritten with an ideal answer.
          </p>

          {error && (
            <p className="text-xs text-[#BE123C]" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={starting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
          >
            {starting ? 'Generating Question 1...' : 'Begin Live Interview'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </form>
    </div>
  );
}
