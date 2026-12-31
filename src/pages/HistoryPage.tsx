import { useState } from 'react';
import { FileText, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { InterviewSession } from '../types';

interface HistoryPageProps {
  interviews: InterviewSession[];
  onOpenSession: (session: InterviewSession) => void;
  onRetake: (session: InterviewSession) => void;
  onDelete: (id: string) => Promise<void>;
}

export function HistoryPage({
  interviews,
  onOpenSession,
  onRetake,
  onDelete,
}: HistoryPageProps) {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('All');

  const filtered = interviews.filter((s) => {
    const matchesMode = modeFilter === 'All' || s.mode === modeFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      s.role.toLowerCase().includes(term) ||
      s.topics.some((t) => t.toLowerCase().includes(term));
    return matchesMode && matchesSearch;
  });

  const compAverages: Record<string, number[]> = {};
  interviews.forEach((s) => {
    Object.entries(s.competencyAverages || {}).forEach(([name, score]) => {
      if (typeof score === 'number') {
        if (!compAverages[name]) compAverages[name] = [];
        compAverages[name].push(score);
      }
    });
  });

  const recurringWeak = Object.entries(compAverages)
    .map(([name, vals]) => ({
      name,
      avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
      sessions: vals.length,
    }))
    .filter((x) => x.avg < 70)
    .sort((a, b) => a.avg - b.avg);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#0D5C46] mb-1">Persistent Archive</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#111827]">Interview History</h1>
        <p className="text-sm text-[#4B5563] mt-1.5">
          Compare previous scores, inspect recurring weaknesses, revisit feedback, or retake any session.
        </p>
      </div>

      {recurringWeak.length > 0 && (
        <section className="p-5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A]">
          <p className="text-xs font-semibold text-[#B45309] mb-2">Recurring Weaknesses Across Sessions</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#111827]">
            {recurringWeak.map((w) => (
              <span key={w.name}>
                {w.name}: <span className="font-mono font-semibold text-[#B45309] tabular-nums">{w.avg}/100</span>{' '}
                <span className="text-xs text-[#6B7280]">({w.sessions} sessions)</span>
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by role or topic..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#D4CFC3] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EFEDE6] border border-[#DEDAD0]">
          {['All', 'Technical', 'HR', 'Behavioural', 'Coding', 'Mixed'].map((m) => (
            <button
              key={m}
              onClick={() => setModeFilter(m)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                modeFilter === m
                  ? 'bg-white text-[#0D5C46] shadow-sm'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 rounded-xl bg-white border border-[#E2DFD5] text-center text-sm text-[#4B5563]">
          No interview sessions match your current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => {
            const dateStr = s.createdAtMs
              ? new Date(s.createdAtMs).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'Recent';
            return (
              <div
                key={s.id}
                className="p-5 rounded-xl bg-white border border-[#E2DFD5] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                    <span>{dateStr}</span>
                    <span>·</span>
                    <span>{s.mode}</span>
                    <span>·</span>
                    <span>{s.difficulty}</span>
                    <span>·</span>
                    <span>{s.status === 'completed' ? s.readinessLevel || 'Completed' : 'In Progress'}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-[#111827] mt-1">{s.role}</h2>
                  {s.topics.length > 0 && (
                    <p className="text-xs text-[#6B7280] mt-1 truncate">
                      Topics: {s.topics.join(', ')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="text-xl font-mono font-semibold text-[#111827] tabular-nums">
                      {Math.round(s.overallScore)}/100
                    </p>
                    <p className="text-[11px] text-[#6B7280] font-mono tabular-nums">
                      {s.answeredCount}/{s.questionCount} answered
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenSession(s)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-xs font-medium text-white transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {s.status === 'completed' ? 'Review' : 'Resume'}
                    </button>
                    <button
                      onClick={() => onRetake(s)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] hover:border-[#0D5C46] text-xs font-medium text-[#111827] transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retake
                    </button>
                    <button
                      onClick={() => onDelete(s.id)}
                      aria-label={`Delete ${s.role} session`}
                      className="p-2 rounded-lg text-[#6B7280] hover:text-[#BE123C] hover:bg-[#FFF1F2] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
