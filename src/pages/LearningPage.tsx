import { Loader2, Play, RefreshCw, Trash2 } from 'lucide-react';
import type { LearningItem } from '../types';

interface LearningPageProps {
  items: LearningItem[];
  generating: boolean;
  error: string;
  onGenerate: () => Promise<void>;
  onUpdateStatus: (id: string, status: 'not_started' | 'in_progress' | 'completed') => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onPracticeTopic: (topic: string) => void;
}

export function LearningPage({
  items,
  generating,
  error,
  onGenerate,
  onUpdateStatus,
  onDelete,
  onPracticeTopic,
}: LearningPageProps) {
  const completedCount = items.filter((i) => i.status === 'completed').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E2DFD5]">
        <div>
          <p className="text-xs font-medium text-[#B45309] mb-1">
            Personalized Study Plan · {completedCount}/{items.length} modules completed
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111827]">
            Learning &amp; Practice Centre
          </h1>
          <p className="text-sm text-[#4B5563] mt-1.5 max-w-2xl">
            Targeted refreshers, progressive drills, and interview questions built directly from your weakest competencies and technical mistakes.
          </p>
        </div>

        <button
          onClick={onGenerate}
          disabled={generating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {generating ? 'Building Plan...' : items.length ? 'Generate New Modules' : 'Generate Study Plan'}
        </button>
      </div>

      {error && (
        <p className="text-sm text-[#BE123C]" role="alert">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <div className="p-12 rounded-xl bg-white border border-[#E2DFD5] text-center space-y-3">
          <h2 className="text-lg font-semibold text-[#111827]">No learning modules yet</h2>
          <p className="text-sm text-[#4B5563] max-w-md mx-auto">
            Click &ldquo;Generate Study Plan&rdquo; to create personalized practice modules based on your role and interview evaluation history.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {items.map((item) => {
            const prioTone =
              item.priority === 'High'
                ? 'text-[#BE123C]'
                : item.priority === 'Medium'
                ? 'text-[#B45309]'
                : 'text-[#1D4ED8]';

            return (
              <article
                key={item.id}
                className="p-6 sm:p-7 rounded-xl bg-white border border-[#E2DFD5] space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-[#6B7280]">
                      {item.category} · <span className={`font-semibold ${prioTone}`}>{item.priority} Priority</span>
                    </p>
                    <h2 className="text-xl font-semibold text-[#111827] mt-1">{item.topic}</h2>
                    <p className="text-xs text-[#4B5563] mt-1.5 max-w-2xl leading-relaxed">
                      {item.reason}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${item.topic}`}
                      value={item.status}
                      onChange={(e) =>
                        onUpdateStatus(
                          item.id,
                          e.target.value as 'not_started' | 'in_progress' | 'completed',
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-xs text-[#111827] focus:border-[#0D5C46] focus:outline-none"
                    >
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                    <button
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete ${item.topic}`}
                      className="p-2 rounded-lg text-[#6B7280] hover:text-[#BE123C] hover:bg-[#FFF1F2] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#FAF9F5] border border-[#E2DFD5]">
                  <p className="text-xs font-semibold text-[#6B7280] mb-1.5">Concept Refresher</p>
                  <p className="text-sm text-[#374151] leading-relaxed">{item.explanation}</p>
                </div>

                {item.exercises?.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {item.exercises.map((ex, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-lg bg-[#EFEDE6]/55 border border-[#DEDAD0] space-y-1.5"
                      >
                        <p className="text-[11px] font-mono font-semibold text-[#0D5C46]">{ex.level}</p>
                        <p className="text-xs text-[#111827] leading-relaxed">{ex.prompt}</p>
                        <p className="text-[11px] text-[#6B7280] pt-1">Goal: {ex.goal}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-end justify-between gap-4 pt-3 border-t border-[#E2DFD5]">
                  <div className="space-y-1 max-w-2xl">
                    <p className="text-xs font-semibold text-[#6B7280]">Practice Questions</p>
                    <ul className="space-y-1 text-xs text-[#374151]">
                      {item.practiceQuestions.map((q, i) => (
                        <li key={i}>· {q}</li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => onPracticeTopic(item.topic)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-xs font-medium text-white transition-colors shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Practice This Topic
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
