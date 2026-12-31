import { BookOpen, Download, MessageSquare, RotateCcw } from 'lucide-react';
import type { InterviewSession, InterviewTurn } from '../types';
import { downloadInterviewReportPdf } from '../utils/pdfReport';

interface ReportPageProps {
  candidateName: string;
  session: InterviewSession | null;
  turns: InterviewTurn[];
  onOpenTurnEvaluation: (turnId: string) => void;
  onGenerateLearningPlan: () => void;
  onAskMentor: () => void;
  onRetake: () => void;
}

export function ReportPage({
  candidateName,
  session,
  turns,
  onOpenTurnEvaluation,
  onGenerateLearningPlan,
  onAskMentor,
  onRetake,
}: ReportPageProps) {
  if (!session || !session.report) {
    return (
      <div className="p-12 rounded-xl bg-white border border-[#E2DFD5] text-center">
        <h2 className="text-lg font-semibold text-[#111827]">No final report available yet</h2>
        <p className="text-sm text-[#4B5563] mt-2">
          Finish an interview session to generate a comprehensive readiness report and PDF export.
        </p>
      </div>
    );
  }

  const report = session.report;
  const compEntries = Object.entries(session.competencyAverages || {});
  const evaluatedTurns = turns.filter((t) => t.evaluation);

  const readinessTone =
    report.readinessLevel === 'Interview Ready'
      ? 'text-[#047857]'
      : report.readinessLevel === 'Nearly Ready'
      ? 'text-[#1D4ED8]'
      : report.readinessLevel === 'Developing'
      ? 'text-[#B45309]'
      : 'text-[#BE123C]';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E2DFD5]">
        <div>
          <p className="text-xs text-[#6B7280]">
            Final Interview Report · {session.role} · {session.mode} · {session.experienceLevel}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#111827] mt-1">
            {report.readinessLevel}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => downloadInterviewReportPdf(candidateName, session, turns)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-sm font-semibold text-white transition-colors"
          >
            <Download className="w-4 h-4" />
            Download PDF Report
          </button>
          <button
            onClick={onRetake}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#D4CFC3] hover:border-[#0D5C46] text-xs font-medium text-[#111827] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retake
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-4">
          <div>
            <p className="text-xs text-[#6B7280]">Overall Score</p>
            <p className="text-5xl font-mono font-semibold text-[#111827] tabular-nums mt-1">
              {Math.round(session.overallScore)}
              <span className="text-lg text-[#9CA3AF]">/100</span>
            </p>
            <p className={`text-sm font-semibold mt-1 ${readinessTone}`}>{report.readinessLevel}</p>
          </div>
          <div className="pt-4 border-t border-[#E2DFD5] text-xs space-y-1.5 text-[#4B5563]">
            <div className="flex justify-between">
              <span>Correct answers</span>
              <span className="font-mono font-semibold text-[#047857] tabular-nums">{session.correctnessCounts.correct}</span>
            </div>
            <div className="flex justify-between">
              <span>Partially correct</span>
              <span className="font-mono font-semibold text-[#B45309] tabular-nums">{session.correctnessCounts.partiallyCorrect}</span>
            </div>
            <div className="flex justify-between">
              <span>Incorrect</span>
              <span className="font-mono font-semibold text-[#BE123C] tabular-nums">{session.correctnessCounts.incorrect}</span>
            </div>
            <div className="flex justify-between">
              <span>Unverifiable</span>
              <span className="font-mono font-semibold text-[#475569] tabular-nums">{session.correctnessCounts.insufficient}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#111827] mb-2">Executive Summary</h2>
            <p className="text-sm text-[#374151] leading-relaxed">{report.executiveSummary}</p>
          </div>
          <div className="pt-4 border-t border-[#E2DFD5]">
            <h3 className="text-xs font-semibold text-[#0D5C46] mb-1.5 font-sans">Readiness Assessment Rationale</h3>
            <p className="text-sm text-[#374151] leading-relaxed">{report.readinessExplanation}</p>
          </div>
        </div>
      </section>

      {compEntries.length > 0 && (
        <section className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-4">
          <h2 className="text-base font-semibold text-[#111827]">Competency-Wise Evaluation</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {compEntries.map(([name, val]) => (
              <div key={name}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-[#374151]">{name}</span>
                  <span className="font-mono tabular-nums text-[#111827] font-semibold">{Math.round(val)}/100</span>
                </div>
                <div className="h-2 rounded-full bg-[#E2DFD5] overflow-hidden">
                  <div
                    className={`h-full ${
                      val >= 75 ? 'bg-[#047857]' : val >= 60 ? 'bg-[#1D4ED8]' : val >= 40 ? 'bg-[#B45309]' : 'bg-[#BE123C]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, val))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-white border border-[#E2DFD5]">
          <h3 className="text-sm font-semibold text-[#047857] mb-3 font-sans">Strongest Areas</h3>
          <ul className="space-y-2 text-sm text-[#374151] leading-relaxed">
            {report.strongestAreas.map((s, i) => (
              <li key={i}>· {s}</li>
            ))}
          </ul>
        </div>
        <div className="p-6 rounded-xl bg-white border border-[#E2DFD5]">
          <h3 className="text-sm font-semibold text-[#B45309] mb-3 font-sans">Weakest Areas</h3>
          <ul className="space-y-2 text-sm text-[#374151] leading-relaxed">
            {report.weakestAreas.map((w, i) => (
              <li key={i}>· {w}</li>
            ))}
          </ul>
        </div>
        <div className="p-6 rounded-xl bg-white border border-[#E2DFD5]">
          <h3 className="text-sm font-semibold text-[#BE123C] mb-3 font-sans">Detected Mistakes</h3>
          {report.keyMistakes.length > 0 ? (
            <ul className="space-y-2 text-sm text-[#374151] leading-relaxed">
              {report.keyMistakes.map((m, i) => (
                <li key={i}>· {m}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#6B7280]">No critical factual mistakes logged.</p>
          )}
        </div>
      </section>

      {evaluatedTurns.length > 0 && (
        <section className="rounded-xl bg-white border border-[#E2DFD5] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2DFD5]">
            <h2 className="text-base font-semibold text-[#111827]">Individual Question Scores</h2>
          </div>
          <div className="divide-y divide-[#EFEDE6]">
            {evaluatedTurns.map((t) => (
              <div
                key={t.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F5]"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#6B7280]">
                    Q{t.index} · {t.topic} · {t.evaluation!.technicalVerification.verdict}
                  </p>
                  <p className="text-sm text-[#111827] font-medium mt-0.5 line-clamp-2">
                    {t.question}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono text-lg font-semibold text-[#111827] tabular-nums">
                    {t.evaluation!.overallScore}/100
                  </span>
                  <button
                    onClick={() => onOpenTurnEvaluation(t.id)}
                    className="text-xs font-semibold text-[#0D5C46] hover:text-[#0A4837] whitespace-nowrap"
                  >
                    Inspect
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-3">
          <h2 className="text-base font-semibold text-[#111827]">Suggested Improvement Topics</h2>
          <ul className="space-y-2 text-sm text-[#374151]">
            {report.suggestedTopics.map((t, i) => (
              <li key={i}>· {t}</li>
            ))}
          </ul>
        </div>
        <div className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-3">
          <h2 className="text-base font-semibold text-[#111827]">Recommended Practice Questions</h2>
          <ul className="space-y-2 text-sm text-[#374151] leading-relaxed">
            {report.recommendedPracticeQuestions.map((q, i) => (
              <li key={i}>· {q}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-[#111827]">Personalized Preparation Plan</h2>
          <div className="flex items-center gap-2.5">
            <button
              onClick={onGenerateLearningPlan}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EFEDE6] hover:bg-[#E2DFD5] border border-[#D4CFC3] text-xs font-medium text-[#111827]"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#B45309]" />
              Save to Learning Centre
            </button>
            <button
              onClick={onAskMentor}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#D4CFC3] hover:border-[#0D5C46] text-xs font-medium text-[#111827]"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#0D5C46]" />
              Discuss with Mentor
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {report.preparationPlan.map((phase, idx) => (
            <div key={idx} className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-3">
              <p className="text-xs font-mono text-[#0D5C46] font-semibold">{phase.phase}</p>
              <h3 className="text-base font-semibold text-[#111827]">{phase.focus}</h3>
              <ul className="space-y-2 text-xs text-[#4B5563] leading-relaxed">
                {phase.actions.map((a, i) => (
                  <li key={i}>· {a}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
