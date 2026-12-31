import { jsPDF } from 'jspdf';
import type { InterviewSession, InterviewTurn } from '../types';

export function downloadInterviewReportPdf(
  candidateName: string,
  session: InterviewSession,
  turns: InterviewTurn[],
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 46;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addHeading = (title: string) => {
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(13, 92, 70);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(220, 216, 206);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addBody = (text: string, fontSize = 9.5, color: [number, number, number] = [30, 41, 59]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 13;
    }
    y += 4;
  };

  const addBullets = (items: string[]) => {
    items.forEach((item) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      const lines = doc.splitTextToSize(`- ${item}`, maxWidth - 10) as string[];
      lines.forEach((line, idx) => {
        ensureSpace(14);
        doc.text(line, margin + (idx === 0 ? 4 : 12), y);
        y += 13;
      });
    });
    y += 4;
  };

  // Header Banner
  doc.setFillColor(13, 92, 70);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(250, 249, 245);
  doc.text('INTERVIEWIQ', margin, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(209, 250, 229);
  doc.text('Comprehensive Interview Evaluation Report', margin, 60);

  doc.setFontSize(9);
  doc.setTextColor(236, 253, 245);
  const dateStr = session.createdAtMs
    ? new Date(session.createdAtMs).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : new Date().toLocaleDateString();
  doc.text(
    `Candidate: ${candidateName}   |   Role: ${session.role}   |   Mode: ${session.mode}   |   Date: ${dateStr}`,
    margin,
    84,
  );

  y = 132;

  // Score Summary
  doc.setFillColor(236, 245, 241);
  doc.roundedRect(margin, y, maxWidth, 64, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(13, 92, 70);
  doc.text(`${Math.round(session.overallScore)}/100`, margin + 18, y + 36);

  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Readiness: ${session.report?.readinessLevel || session.readinessLevel || 'Evaluated'}`, margin + 130, y + 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Answered: ${session.answeredCount}/${session.questionCount}   |   Correct: ${session.correctnessCounts.correct}   |   Partial: ${session.correctnessCounts.partiallyCorrect}   |   Incorrect: ${session.correctnessCounts.incorrect}`,
    margin + 130,
    y + 46,
  );

  y += 84;

  if (session.report) {
    addHeading('Executive Summary & Readiness Assessment');
    addBody(session.report.executiveSummary);
    addBody(`Readiness Rationale: ${session.report.readinessExplanation}`, 9.5, [71, 85, 105]);
  }

  // Competency Averages
  const compEntries = Object.entries(session.competencyAverages);
  if (compEntries.length > 0) {
    addHeading('Competency-Wise Averages');
    compEntries.forEach(([name, score]) => {
      ensureSpace(18);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      doc.text(name, margin, y);
      doc.text(`${Math.round(score)} / 100`, pageWidth - margin - 52, y);
      y += 6;
      doc.setFillColor(226, 223, 213);
      doc.rect(margin, y, maxWidth, 5, 'F');
      doc.setFillColor(13, 92, 70);
      doc.rect(margin, y, maxWidth * (Math.max(0, Math.min(100, score)) / 100), 5, 'F');
      y += 16;
    });
  }

  if (session.report) {
    if (session.report.strongestAreas.length > 0) {
      addHeading('Strongest Areas');
      addBullets(session.report.strongestAreas);
    }
    if (session.report.weakestAreas.length > 0) {
      addHeading('Weakest Areas');
      addBullets(session.report.weakestAreas);
    }
    if (session.report.keyMistakes.length > 0) {
      addHeading('Detected Technical Mistakes & Gaps');
      addBullets(session.report.keyMistakes);
    }
    if (session.report.suggestedTopics.length > 0) {
      addHeading('Suggested Improvement Topics');
      addBullets(session.report.suggestedTopics);
    }
    if (session.report.recommendedPracticeQuestions.length > 0) {
      addHeading('Recommended Practice Questions');
      addBullets(session.report.recommendedPracticeQuestions);
    }
    if (session.report.preparationPlan.length > 0) {
      addHeading('Personalized Preparation Plan');
      session.report.preparationPlan.forEach((phase) => {
        ensureSpace(24);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(`${phase.phase} — ${phase.focus}`, margin, y);
        y += 14;
        addBullets(phase.actions);
      });
    }
  }

  // Individual Questions
  const evaluatedTurns = turns.filter((t) => t.evaluation);
  if (evaluatedTurns.length > 0) {
    addHeading('Question-by-Question Evaluation Summary');
    evaluatedTurns.forEach((turn) => {
      const ev = turn.evaluation!;
      ensureSpace(44);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      const qTitle = `Q${turn.index}. ${turn.topic} (${ev.overallScore}/100 · ${ev.technicalVerification.verdict})`;
      doc.text(qTitle, margin, y);
      y += 14;
      addBody(`Question: ${turn.question}`, 9, [51, 65, 85]);
      addBody(`Summary: ${ev.summary}`, 9, [71, 85, 105]);
      if (ev.technicalVerification.incorrectStatements.length > 0) {
        addBody(
          `Technical Corrections: ${ev.technicalVerification.incorrectStatements.map((s) => s.whatIsWrong).join(' | ')}`,
          8.5,
          [185, 28, 28],
        );
      }
      y += 6;
    });
  }

  const safeRole = session.role.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
  doc.save(`interviewiq-report-${safeRole}.pdf`);
}
