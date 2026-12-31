import type {
  AnswerEvaluation,
  DifficultyLevel,
  ExperienceLevel,
  FinalInterviewReport,
  GeneratedQuestion,
  InterviewMode,
  LearningExercise,
} from '../types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg = typeof data.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export interface HistoryTurnPayload {
  question: string;
  topic: string;
  difficulty: string;
  answer: string;
  score?: number;
  verdict?: string;
  weaknessSummary?: string;
  followUpSuggested?: string;
}

export function generateNextQuestion(payload: {
  role: string;
  mode: InterviewMode;
  difficulty: DifficultyLevel;
  experienceLevel: ExperienceLevel;
  education?: string;
  technologies: string[];
  topics: string[];
  totalQuestions: number;
  questionIndex: number;
  history: HistoryTurnPayload[];
}): Promise<GeneratedQuestion> {
  return postJson<GeneratedQuestion>('/api/interview/next-question', payload);
}

export function evaluateInterviewAnswer(payload: {
  role: string;
  mode: InterviewMode;
  experienceLevel: ExperienceLevel;
  difficulty: string;
  question: string;
  topic: string;
  expectedFocus: string[];
  answer: string;
}): Promise<AnswerEvaluation> {
  return postJson<AnswerEvaluation>('/api/interview/evaluate', payload);
}

export function generateFinalReport(payload: {
  role: string;
  mode: InterviewMode;
  experienceLevel: ExperienceLevel;
  overallScore: number;
  turns: Array<{
    topic: string;
    question: string;
    score: number;
    verdict: string;
    weaknesses: string[];
    mistakes: string[];
    strengths: string[];
  }>;
}): Promise<FinalInterviewReport> {
  return postJson<FinalInterviewReport>('/api/interview/final-report', payload);
}

export function generateLearningPlan(payload: {
  role: string;
  experienceLevel: ExperienceLevel;
  weakTopics: string[];
  weakCompetencies: string[];
  mistakes: string[];
  technologies: string[];
}): Promise<{
  modules: Array<{
    topic: string;
    category: string;
    priority: 'High' | 'Medium' | 'Low';
    reason: string;
    explanation: string;
    exercises: LearningExercise[];
    practiceQuestions: string[];
  }>;
}> {
  return postJson('/api/learning/generate-plan', payload);
}

export function sendMentorMessage(payload: {
  message: string;
  contextSummary: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<{ reply: string }> {
  return postJson<{ reply: string }>('/api/mentor/chat', payload);
}
