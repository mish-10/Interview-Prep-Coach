import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import type { CorrectnessVerdict, InterviewSession, InterviewTurn } from '../types';

interface EvaluationPageProps {
  session: InterviewSession | null;
  turns: InterviewTurn[];
  selectedTurnId: string | null;
  onSelectTurn: (turnId: string) => void;
  onBackToLive?: () => void;
  onViewReport?: () => void;
  onAskMentor: (questionContext: string) => void;
}

function verdictMeta(verdict: CorrectnessVerdict) {
  switch (verdict) {
    case 'Correct':
      return { tone: 'text-[#047857]', border: 'border-[#A7F3D0]', bg: 'bg-[#ECFDF5]', Icon: CheckCircle2 };
    case 'Partially Correct':
      return { tone: 'text-[#B45309]', border: 'border-[#FDE68A]', bg: 'bg-[#FFFBEB]', Icon: AlertCircle };
    case 'Incorrect':
      return { tone: 'text-[#BE123C]', border: 'border-[#FECDD3]', bg: 'bg-[#FFF1F2]', Icon: XCircle };
    default:
      return { tone: 'text-[#475569]', border: 'border-[#CBD5E1]', bg: 'bg-[#F8FAFC]', Icon: HelpCircle };
  }
}

function scoreTone(score: number) {
  if (score >= 90) return 'text-[#047857]';
  if (score >= 75) return 'text-[#1D4ED8]';
  if (score >= 60) return 'text-[#B45309]';
  if (score >= 40) return 'text-[#C2410C]';
  return 'text-[#BE123C]';
}

function barTone(score: number) {
  if (score >= 90) return 'bg-[#047857]';
  if (score >= 75) return 'bg-[#1D4ED8]';
  if (score >= 60) return 'bg-[#B45309]';
  if (score >= 40) return 'bg-[#C2410C]';
  return 'bg-[#BE123C]';
}

export function EvaluationPage({
  session,
  turns,
  selectedTurnId,
  onSelectTurn,
  onBackToLive,
  onViewReport,
  onAskMentor,
}: EvaluationPageProps) {
  const evaluatedTurns = turns.filter((t) => t.evaluation);
  const activeTurn =
    evaluatedTurns.find((t) => t.id === selectedTurnId) ||
    evaluatedTurns[evaluatedTurns.length - 1] ||
    null;

  if (!session || !activeTurn || !activeTurn.evaluation) {
    return (
      <div className="p-12 rounded-xl bg-white border border-[#E2DFD5] text-center">
        <h2 className="text-lg font-semibold text-[#111827]">No evaluated answer selected</h2>
        <p className="text-sm text-[#4B5563] mt-2">
          Complete an interview question to inspect its full competency scoring and technical verification.
        </p>
      </div>
    );
  }

  const ev = activeTurn.evaluation;
  const tv = ev.technicalVerification;
  const vMeta = verdictMeta(tv.verdict);
  const VerdictIcon = vMeta.Icon;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E2DFD5]">
        <div>
          <p className="text-xs text-[#6B7280]">
            {session.role} · {session.mode} · {activeTurn.topic} · {activeTurn.difficulty}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] mt-1">
            Question {activeTurn.index} Evaluation
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onBackToLive && session.status === 'in_progress' && (
            <button
              onClick={onBackToLive}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#D4CFC3] hover:border-[#0D5C46] text-xs font-medium text-[#111827] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Live Room
            </button>
          )}
          <button
            onClick={() =>
              onAskMentor(
                `Help me understand my Q${activeTurn.index} evaluation (${ev.overallScore}/100, verdict: ${tv.verdict}). Question: "${activeTurn.question}". Key weaknesses: ${ev.weaknesses.map((w) => w.problem).join('; ')}`,
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EFEDE6] hover:bg-[#E2DFD5] border border-[#D4CFC3] text-xs font-medium text-[#111827] transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#0D5C46]" />
            Ask AI Mentor
          </button>
          {onViewReport && session.report && (
            <button
              onClick={onViewReport}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-xs font-medium text-white transition-colors"
            >
              View Final Report
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {evaluatedTurns.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {evaluatedTurns.map((t) => {
            const active = t.id === activeTurn.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTurn(t.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors font-mono tabular-nums ${
                  active
                    ? 'bg-[#0D5C46] text-white'
                    : 'bg-white border border-[#D4CFC3] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                Q{t.index} · {t.evaluation!.overallScore}
              </button>
            );
          })}
        </div>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 p-6 rounded-xl bg-white border border-[#E2DFD5] flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">Weighted Overall Score</p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className={`text-5xl font-semibold tabular-nums font-mono ${scoreTone(ev.overallScore)}`}>
                {ev.overallScore}
              </span>
              <span className="text-[#9CA3AF] text-lg font-mono">/100</span>
            </div>
            <p className={`text-sm font-semibold mt-1 ${scoreTone(ev.overallScore)}`}>
              {ev.performanceLabel}
            </p>
          </div>

          <div className={`mt-6 p-3.5 rounded-lg border ${vMeta.border} ${vMeta.bg}`}>
            <p className="text-[11px] text-[#4B5563] mb-1">Technical Correctness Verdict</p>
            <p className={`text-sm font-semibold flex items-center gap-2 ${vMeta.tone}`}>
              <VerdictIcon className="w-4 h-4 shrink-0" />
              {tv.verdict}
            </p>
          </div>
        </div>

        <div className="lg:col-span-8 p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-4">
          <div>
            <p className="text-xs font-medium text-[#6B7280] mb-1">Interview Question</p>
            <p className="text-lg font-medium text-[#111827] leading-snug" style={{ fontFamily: 'var(--font-display)' }}>
              {activeTurn.question}
            </p>
          </div>
          <div className="pt-4 border-t border-[#E2DFD5]">
            <p className="text-xs font-medium text-[#6B7280] mb-1.5">Evaluation Summary</p>
            <p className="text-sm text-[#374151] leading-relaxed">{ev.summary}</p>
          </div>
          {ev.strengths.length > 0 && (
            <div className="pt-3 border-t border-[#E2DFD5]">
              <p className="text-xs font-semibold text-[#047857] mb-2">Observed Strengths</p>
              <ul className="space-y-1.5">
                {ev.strengths.map((s, idx) => (
                  <li key={idx} className="text-sm text-[#374151] flex gap-2">
                    <span className="text-[#047857] shrink-0">·</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold text-[#111827]">Competency Breakdown</h2>
          <p className="text-xs text-[#6B7280] font-mono">
            Weights total 100% · Calculated from evidence in your response
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ev.competencies.map((comp) => (
            <div
              key={comp.name}
              className="p-5 rounded-xl bg-white border border-[#E2DFD5] space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#111827] font-sans">{comp.name}</h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Weight {comp.weight}% · {comp.label}
                  </p>
                </div>
                <span className={`text-xl font-mono font-semibold tabular-nums ${scoreTone(comp.score)}`}>
                  {comp.score}
                </span>
              </div>

              <div className="h-1.5 rounded-full bg-[#E2DFD5] overflow-hidden">
                <div className={`h-full ${barTone(comp.score)}`} style={{ width: `${comp.score}%` }} />
              </div>

              <p className="text-xs text-[#374151] leading-relaxed">{comp.justification}</p>

              <div className="pt-2 border-t border-[#EFEDE6]">
                <p className="text-[11px] text-[#6B7280] mb-0.5">Evidence from your response</p>
                <p className="text-xs text-[#4B5563] italic leading-relaxed">
                  &ldquo;{comp.evidence}&rdquo;
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="p-6 sm:p-8 rounded-xl bg-white border border-[#E2DFD5] space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2DFD5] pb-5">
          <div>
            <p className="text-xs font-medium text-[#B45309] mb-1">Technical Validation Engine</p>
            <h2 className="text-xl font-semibold text-[#111827]">
              Technical Correctness Verification
            </h2>
            <p className="text-sm text-[#374151] mt-2 max-w-3xl leading-relaxed">{tv.summary}</p>
          </div>
          <span className={`inline-flex items-center gap-2 text-sm font-semibold ${vMeta.tone}`}>
            <VerdictIcon className="w-4 h-4" />
            {tv.verdict}
          </span>
        </div>

        {tv.uncertaintyNote && (
          <div className="p-4 rounded-lg bg-[#FAF9F5] border border-[#DEDAD0] text-xs text-[#374151] leading-relaxed">
            <span className="font-semibold text-[#111827]">Verification Note: </span>
            {tv.uncertaintyNote}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-semibold text-[#047857] mb-3 font-sans">Correct Technical Statements</h3>
            {tv.correctStatements.length > 0 ? (
              <ul className="space-y-2">
                {tv.correctStatements.map((item, i) => (
                  <li key={i} className="text-sm text-[#374151] flex gap-2 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#6B7280]">No verifiable correct technical claims were identified.</p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#B45309] mb-3 font-sans">Missing Technical Details</h3>
            {tv.missingTechnicalDetails.length > 0 ? (
              <ul className="space-y-2">
                {tv.missingTechnicalDetails.map((item, i) => (
                  <li key={i} className="text-sm text-[#374151] flex gap-2 leading-relaxed">
                    <AlertCircle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#6B7280]">No major technical omissions flagged.</p>
            )}
          </div>
        </div>

        {tv.incorrectStatements.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-[#E2DFD5]">
            <h3 className="text-sm font-semibold text-[#BE123C] font-sans">
              Incorrect Statements Highlighted ({tv.incorrectStatements.length})
            </h3>
            <div className="space-y-4">
              {tv.incorrectStatements.map((stmt, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-lg bg-[#FFF1F2]/70 border border-[#FECDD3] space-y-3"
                >
                  <div>
                    <p className="text-[11px] font-medium text-[#BE123C] mb-1">Quoted from your response</p>
                    <p className="text-sm text-[#111827] italic">&ldquo;{stmt.quote}&rdquo;</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#FECDD3] text-xs leading-relaxed">
                    <div>
                      <p className="font-semibold text-[#BE123C] mb-1">What is wrong</p>
                      <p className="text-[#374151]">{stmt.whatIsWrong}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#047857] mb-1">Technically correct explanation</p>
                      <p className="text-[#374151]">{stmt.correctExplanation}</p>
                    </div>
                  </div>
                  {stmt.correctedExample && (
                    <div className="pt-2 border-t border-[#FECDD3] text-xs">
                      <p className="font-semibold text-[#1D4ED8] mb-1">Corrected example</p>
                      <p className="text-[#111827] font-mono whitespace-pre-wrap">{stmt.correctedExample}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {(tv.misconceptions.length > 0 || tv.unsupportedAssumptions.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#E2DFD5] text-sm">
            {tv.misconceptions.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-[#C2410C] mb-2 font-sans">Misconceptions Detected</h3>
                <ul className="space-y-1.5 text-[#374151]">
                  {tv.misconceptions.map((m, i) => (
                    <li key={i}>· {m}</li>
                  ))}
                </ul>
              </div>
            )}
            {tv.unsupportedAssumptions.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-[#374151] mb-2 font-sans">Unsupported Assumptions</h3>
                <ul className="space-y-1.5 text-[#4B5563]">
                  {tv.unsupportedAssumptions.map((u, i) => (
                    <li key={i}>· {u}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {tv.codingAnalysis?.applicable && (
          <div className="pt-4 border-t border-[#E2DFD5] space-y-3">
            <h3 className="text-sm font-semibold text-[#1D4ED8] flex items-center gap-2 font-sans">
              <Code2 className="w-4 h-4" />
              Code Review Analysis
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#E2DFD5]">
                <p className="font-semibold text-[#111827] mb-1">Logical Correctness</p>
                <p className="text-[#4B5563] leading-relaxed">{tv.codingAnalysis.logicalCorrectness}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#E2DFD5]">
                <p className="font-semibold text-[#111827] mb-1">Edge Cases</p>
                <p className="text-[#4B5563] leading-relaxed">{tv.codingAnalysis.edgeCases}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#E2DFD5]">
                <p className="font-semibold text-[#111827] mb-1">Time &amp; Space Complexity</p>
                <p className="text-[#4B5563] leading-relaxed">{tv.codingAnalysis.complexity}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#E2DFD5]">
                <p className="font-semibold text-[#111827] mb-1">Code Quality</p>
                <p className="text-[#4B5563] leading-relaxed">{tv.codingAnalysis.codeQuality}</p>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-[#111827]">Answer Diagnostics &amp; Weakness Flags</h2>
        {ev.weaknesses.length === 0 ? (
          <div className="p-6 rounded-xl bg-white border border-[#E2DFD5] text-sm text-[#047857]">
            No significant weaknesses were flagged in this response.
          </div>
        ) : (
          <div className="space-y-4">
            {ev.weaknesses.map((w, idx) => {
              const sevColor =
                w.severity === 'High'
                  ? 'text-[#BE123C]'
                  : w.severity === 'Medium'
                  ? 'text-[#B45309]'
                  : 'text-[#1D4ED8]';
              return (
                <div
                  key={idx}
                  className="p-5 rounded-xl bg-white border border-[#E2DFD5] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#111827]">{w.type}</p>
                    <span className={`text-xs font-semibold ${sevColor}`}>{w.severity} Severity</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                    <div>
                      <p className="text-[#6B7280] font-medium mb-0.5">Problem</p>
                      <p className="text-[#111827]">{w.problem}</p>
                    </div>
                    <div>
                      <p className="text-[#6B7280] font-medium mb-0.5">Evidence</p>
                      <p className="text-[#374151] italic">&ldquo;{w.evidence}&rdquo;</p>
                    </div>
                    <div>
                      <p className="text-[#6B7280] font-medium mb-0.5">Impact</p>
                      <p className="text-[#4B5563]">{w.impact}</p>
                    </div>
                    <div>
                      <p className="text-[#047857] font-semibold mb-0.5">Improvement</p>
                      <p className="text-[#111827]">{w.improvement}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="p-6 sm:p-8 rounded-xl bg-white border border-[#0D5C46]/30 space-y-6">
        <div className="flex items-center gap-2 text-[#0D5C46]">
          <Lightbulb className="w-5 h-5" />
          <h2 className="text-xl font-semibold text-[#111827]">AI Answer Improvement</h2>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-[#FAF9F5] border border-[#E2DFD5]">
            <p className="text-xs font-semibold text-[#6B7280] mb-2">A. What You Said</p>
            <p className="text-sm text-[#374151] whitespace-pre-wrap leading-relaxed">
              {ev.improvement.whatYouSaid || activeTurn.answer}
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#FFFBEB] border border-[#FDE68A]">
            <p className="text-xs font-semibold text-[#B45309] mb-2">B. What Was Missing</p>
            {ev.improvement.whatWasMissing.length > 0 ? (
              <ul className="space-y-1.5 text-sm text-[#374151]">
                {ev.improvement.whatWasMissing.map((item, i) => (
                  <li key={i}>· {item}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#4B5563]">Your answer covered the core expected points.</p>
            )}
          </div>

          <div className="p-5 rounded-lg bg-[#ECF5F1] border border-[#B7DCD0]">
            <p className="text-xs font-semibold text-[#0A4837] mb-2">C. Ideal Answer</p>
            <p className="text-sm text-[#111827] whitespace-pre-wrap leading-relaxed">
              {ev.improvement.idealAnswer}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#E2DFD5] text-sm">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] mb-2">Interview Answering Tips</p>
            <ul className="space-y-1.5 text-[#374151] text-xs leading-relaxed">
              {ev.improvement.answeringTips.map((tip, i) => (
                <li key={i}>· {tip}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] mb-2">Keywords to Remember</p>
            <p className="text-xs text-[#0D5C46] font-medium leading-relaxed">
              {ev.improvement.keywordsToRemember.join('  ·  ')}
            </p>
          </div>
        </div>

        {ev.improvement.practicalExample && (
          <div className="pt-4 border-t border-[#E2DFD5]">
            <p className="text-xs font-semibold text-[#1D4ED8] mb-1.5">Practical Example</p>
            <p className="text-xs text-[#111827] font-mono whitespace-pre-wrap leading-relaxed">
              {ev.improvement.practicalExample}
            </p>
          </div>
        )}

        {ev.improvement.followUpQuestion && (
          <div className="pt-4 border-t border-[#E2DFD5]">
            <p className="text-xs font-semibold text-[#047857] mb-1">Follow-Up Question to Test Understanding</p>
            <p className="text-sm text-[#111827]">{ev.improvement.followUpQuestion}</p>
          </div>
        )}
      </section>
    </div>
  );
}
