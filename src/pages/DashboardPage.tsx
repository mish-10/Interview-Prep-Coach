import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, BookOpen, MessageSquare, Play } from 'lucide-react';
import { ALL_COMPETENCIES, type AppRoute, type InterviewSession, type UserProfile } from '../types';

interface DashboardPageProps {
  profile: UserProfile | null;
  interviews: InterviewSession[];
  onNavigate: (route: AppRoute) => void;
  onOpenInterview: (session: InterviewSession) => void;
}

const CHART_COLORS = ['#0D5C46', '#1D4ED8', '#B45309', '#0F766E', '#7C2D12', '#334155'];

const TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #D4CFC3',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#111827',
};

export function DashboardPage({
  profile,
  interviews,
  onNavigate,
  onOpenInterview,
}: DashboardPageProps) {
  const scoredSessions = interviews.filter((s) => s.answeredCount > 0);
  const totalQuestions = scoredSessions.reduce((sum, s) => sum + s.answeredCount, 0);

  const avgScore =
    scoredSessions.length > 0
      ? Math.round(scoredSessions.reduce((sum, s) => sum + s.overallScore, 0) / scoredSessions.length)
      : 0;

  const compBuckets: Record<string, number[]> = {};
  ALL_COMPETENCIES.forEach((c) => {
    compBuckets[c] = [];
  });
  scoredSessions.forEach((s) => {
    Object.entries(s.competencyAverages || {}).forEach(([name, value]) => {
      if (typeof value === 'number' && Number.isFinite(value)) {
        if (!compBuckets[name]) compBuckets[name] = [];
        compBuckets[name].push(value);
      }
    });
  });

  const competencyData = ALL_COMPETENCIES.map((name) => {
    const vals = compBuckets[name] || [];
    const score = vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    return {
      name,
      short: name
        .replace(' Ability', '')
        .replace(' Skills', '')
        .replace(' Understanding', '')
        .replace(' Knowledge', '')
        .replace('Answer ', ''),
      score,
      hasData: vals.length > 0,
    };
  });

  const activeComps = competencyData.filter((c) => c.hasData);
  const strongest =
    activeComps.length > 0
      ? [...activeComps].sort((a, b) => b.score - a.score)[0]
      : null;
  const weakest =
    activeComps.length > 0
      ? [...activeComps].sort((a, b) => a.score - b.score)[0]
      : null;

  const correctnessTotals = scoredSessions.reduce(
    (acc, s) => ({
      correct: acc.correct + (s.correctnessCounts?.correct || 0),
      partiallyCorrect: acc.partiallyCorrect + (s.correctnessCounts?.partiallyCorrect || 0),
      incorrect: acc.incorrect + (s.correctnessCounts?.incorrect || 0),
      insufficient: acc.insufficient + (s.correctnessCounts?.insufficient || 0),
    }),
    { correct: 0, partiallyCorrect: 0, incorrect: 0, insufficient: 0 },
  );

  const correctnessData = [
    { name: 'Correct', count: correctnessTotals.correct, color: '#047857' },
    { name: 'Partial', count: correctnessTotals.partiallyCorrect, color: '#B45309' },
    { name: 'Incorrect', count: correctnessTotals.incorrect, color: '#BE123C' },
    { name: 'Unverifiable', count: correctnessTotals.insufficient, color: '#64748B' },
  ];

  const trendData = [...scoredSessions]
    .reverse()
    .map((s, idx) => ({
      session: `S${idx + 1}`,
      role: s.role,
      score: Math.round(s.overallScore),
      tech: Math.round(s.competencyAverages?.['Technical Accuracy'] ?? s.overallScore),
    }));

  const getCompScore = (name: string) => {
    const found = competencyData.find((c) => c.name === name);
    return found && found.hasData ? `${found.score}%` : '—';
  };

  if (scoredSessions.length === 0) {
    return (
      <div className="space-y-8">
        <div>
          <p className="text-xs font-medium text-[#0D5C46] mb-2">
            Welcome, {profile?.name || 'Candidate'}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111827]">
            Performance Dashboard
          </h1>
          <p className="text-sm text-[#4B5563] mt-2 max-w-xl">
            Every chart and score on this dashboard is computed directly from your live AI evaluations—never hardcoded numbers.
          </p>
        </div>

        <div className="p-10 rounded-xl bg-white border border-[#E2DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-lg">
            <h2 className="text-xl font-semibold text-[#111827]">Complete your first mock interview</h2>
            <p className="text-sm text-[#4B5563] mt-2 leading-relaxed">
              Once you submit your first response for {profile?.targetRole || 'your target role'}, you&apos;ll unlock competency radar charts, technical correctness distributions, and personalized trend analytics.
            </p>
          </div>
          <button
            onClick={() => onNavigate('configure')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" />
            Start First Interview
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => onNavigate('learning')}
            className="p-6 rounded-xl bg-white border border-[#E2DFD5] hover:border-[#0D5C46] text-left transition-colors"
          >
            <BookOpen className="w-5 h-5 text-[#B45309] mb-3" />
            <h3 className="text-sm font-semibold text-[#111827] font-sans">Learning Centre</h3>
            <p className="text-xs text-[#4B5563] mt-1">Generate targeted practice exercises tailored to your stack.</p>
          </button>
          <button
            onClick={() => onNavigate('mentor')}
            className="p-6 rounded-xl bg-white border border-[#E2DFD5] hover:border-[#0D5C46] text-left transition-colors"
          >
            <MessageSquare className="w-5 h-5 text-[#0D5C46] mb-3" />
            <h3 className="text-sm font-semibold text-[#111827] font-sans">AI Interview Mentor</h3>
            <p className="text-xs text-[#4B5563] mt-1">Ask technical questions and plan your preparation strategy.</p>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0D5C46] mb-1">
            {profile?.targetRole || 'Candidate'} · {scoredSessions.length} evaluated session{scoredSessions.length === 1 ? '' : 's'}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111827]">
            Performance Dashboard
          </h1>
        </div>
        <button
          onClick={() => onNavigate('configure')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-sm font-medium text-white transition-colors"
        >
          New Interview
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white border border-[#E2DFD5]">
          <p className="text-xs text-[#6B7280]">Overall Average</p>
          <p className="text-3xl font-mono font-semibold text-[#111827] tabular-nums mt-1.5">
            {avgScore}<span className="text-base text-[#9CA3AF]">/100</span>
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white border border-[#E2DFD5]">
          <p className="text-xs text-[#6B7280]">Questions Attempted</p>
          <p className="text-3xl font-mono font-semibold text-[#111827] tabular-nums mt-1.5">
            {totalQuestions}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white border border-[#E2DFD5]">
          <p className="text-xs text-[#6B7280]">Strongest Competency</p>
          <p className="text-sm font-semibold text-[#047857] mt-2 truncate">
            {strongest ? strongest.name : '—'}
          </p>
          <p className="text-xs font-mono text-[#6B7280] tabular-nums mt-0.5">
            {strongest ? `${strongest.score}/100` : 'No data'}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white border border-[#E2DFD5]">
          <p className="text-xs text-[#6B7280]">Weakest Competency</p>
          <p className="text-sm font-semibold text-[#B45309] mt-2 truncate">
            {weakest ? weakest.name : '—'}
          </p>
          <p className="text-xs font-mono text-[#6B7280] tabular-nums mt-0.5">
            {weakest ? `${weakest.score}/100` : 'No data'}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          'Technical Accuracy',
          'Conceptual Understanding',
          'Communication Skills',
          'Problem-Solving Ability',
          'Answer Completeness',
        ].map((comp) => (
          <div key={comp} className="p-4 rounded-xl bg-[#EFEDE6]/70 border border-[#DEDAD0]">
            <p className="text-[11px] text-[#4B5563] truncate">{comp}</p>
            <p className="text-xl font-mono font-semibold text-[#111827] tabular-nums mt-1">
              {getCompScore(comp)}
            </p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white border border-[#E2DFD5]">
          <h2 className="text-base font-semibold text-[#111827] mb-1">Competency Radar</h2>
          <p className="text-xs text-[#6B7280] mb-4">Aggregated across all evaluated answers</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={competencyData}>
                <PolarGrid stroke="#D4CFC3" />
                <PolarAngleAxis dataKey="short" tick={{ fill: '#374151', fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#0D5C46"
                  fill="#0D5C46"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white border border-[#E2DFD5]">
          <h2 className="text-base font-semibold text-[#111827] mb-1">Competency Comparison</h2>
          <p className="text-xs text-[#6B7280] mb-4">Average score (0–100) by dimension</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activeComps} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD5" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#6B7280', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="short"
                  width={90}
                  tick={{ fill: '#374151', fontSize: 11 }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                  {activeComps.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white border border-[#E2DFD5]">
          <h2 className="text-base font-semibold text-[#111827] mb-1">Performance Trend</h2>
          <p className="text-xs text-[#6B7280] mb-4">Session score progression over time</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="scoreGradEmerald" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D5C46" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0D5C46" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD5" />
                <XAxis dataKey="session" tick={{ fill: '#4B5563', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#6B7280', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Overall Score"
                  stroke="#0D5C46"
                  fill="url(#scoreGradEmerald)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white border border-[#E2DFD5]">
          <h2 className="text-base font-semibold text-[#111827] mb-1">Correctness Distribution</h2>
          <p className="text-xs text-[#6B7280] mb-4">Technical verification verdicts across all answers</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={correctnessData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD5" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#4B5563', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#6B7280', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Answers" radius={[4, 4, 0, 0]}>
                  {correctnessData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-white border border-[#E2DFD5] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2DFD5] flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#111827]">Recent Sessions</h2>
          <button
            onClick={() => onNavigate('history')}
            className="text-xs font-medium text-[#0D5C46] hover:text-[#0A4837]"
          >
            View all history
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[#6B7280] border-b border-[#E2DFD5] bg-[#FAF9F5]">
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Mode</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Answered</th>
                <th className="px-6 py-3 font-medium text-right">Score</th>
                <th className="px-6 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEDE6]">
              {interviews.slice(0, 5).map((s) => (
                <tr key={s.id} className="hover:bg-[#FAF9F5] transition-colors">
                  <td className="px-6 py-3.5 text-[#111827] font-medium">{s.role}</td>
                  <td className="px-6 py-3.5 text-[#4B5563]">{s.mode}</td>
                  <td className="px-6 py-3.5 text-[#4B5563]">
                    {s.status === 'completed' ? s.readinessLevel || 'Completed' : 'In Progress'}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#374151]">
                    {s.answeredCount}/{s.questionCount}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#111827] font-semibold">
                    {Math.round(s.overallScore)}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => onOpenInterview(s)}
                      className="text-xs font-semibold text-[#0D5C46] hover:text-[#0A4837]"
                    >
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
