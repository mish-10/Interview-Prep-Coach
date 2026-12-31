import type {
  AnswerEvaluation,
  CompetencyAveragesMap,
  CorrectnessCountsMap,
  FinalInterviewReport,
  InterviewConfig,
  InterviewSession,
  InterviewTurn,
  LearningItem,
  MentorMessage,
  UserProfile,
} from '../types';

export const DEMO_EMAIL = 'demo@interviewiq.app';
export const DEMO_PASSWORD = 'InterviewIQ-Demo';
export const DEMO_UID = 'demo-candidate-local';

const KEYS = {
  active: 'interviewiq_demo_active',
  profile: 'interviewiq_demo_profile',
  interviews: 'interviewiq_demo_interviews',
  turnsPrefix: 'interviewiq_demo_turns_',
  learning: 'interviewiq_demo_learning',
  mentor: 'interviewiq_demo_mentor',
};

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to persist demo data locally:', err);
  }
}

export function isDemoSessionActive(): boolean {
  try {
    return window.localStorage.getItem(KEYS.active) === 'true';
  } catch {
    return false;
  }
}

export function setDemoSessionActive(active: boolean): void {
  try {
    if (active) {
      window.localStorage.setItem(KEYS.active, 'true');
    } else {
      window.localStorage.removeItem(KEYS.active);
    }
  } catch {
    // ignore storage errors
  }
}

export function getDefaultDemoProfile(): UserProfile {
  return {
    ownerId: DEMO_UID,
    email: DEMO_EMAIL,
    name: 'Aarav Sharma',
    education: 'B.Tech in Computer Science & Engineering',
    academicYear: 'Final Year / Graduating',
    targetRole: 'Software Developer',
    experienceLevel: 'Intermediate',
    preferredDomain: 'Backend Engineering',
    technologies: ['Python', 'JavaScript', 'SQL', 'React', 'Data Structures', 'REST APIs'],
    difficultyPreference: 'Adaptive',
    onboardingComplete: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function getDemoProfile(): UserProfile {
  const existing = readJson<UserProfile | null>(KEYS.profile, null);
  if (existing) return existing;
  const seed = getDefaultDemoProfile();
  writeJson(KEYS.profile, seed);
  return seed;
}

export function saveDemoProfile(
  profile: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>,
): UserProfile {
  const saved: UserProfile = {
    ...profile,
    ownerId: DEMO_UID,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  writeJson(KEYS.profile, saved);
  return saved;
}

export function listDemoInterviews(): InterviewSession[] {
  return readJson<InterviewSession[]>(KEYS.interviews, []).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0),
  );
}

export function createDemoInterview(config: InterviewConfig): InterviewSession {
  const session: InterviewSession = {
    id: makeId('demo_int'),
    ownerId: DEMO_UID,
    role: config.role.trim() || 'Software Developer',
    mode: config.mode,
    difficulty: config.difficulty,
    experienceLevel: config.experienceLevel,
    topics: config.topics.slice(0, 15),
    questionCount: config.questionCount,
    durationMinutes: config.durationMinutes,
    status: 'in_progress',
    overallScore: 0,
    answeredCount: 0,
    competencyAverages: {},
    correctnessCounts: {
      correct: 0,
      partiallyCorrect: 0,
      incorrect: 0,
      insufficient: 0,
    },
    readinessLevel: '',
    createdAtMs: Date.now(),
  };
  const all = listDemoInterviews();
  writeJson(KEYS.interviews, [session, ...all]);
  return session;
}

export function updateDemoInterviewProgress(
  interviewId: string,
  update: {
    overallScore: number;
    answeredCount: number;
    competencyAverages: CompetencyAveragesMap;
    correctnessCounts: CorrectnessCountsMap;
  },
): void {
  const all = listDemoInterviews().map((s) =>
    s.id === interviewId ? { ...s, ...update } : s,
  );
  writeJson(KEYS.interviews, all);
}

export function completeDemoInterview(
  interviewId: string,
  data: {
    overallScore: number;
    answeredCount: number;
    competencyAverages: CompetencyAveragesMap;
    correctnessCounts: CorrectnessCountsMap;
    readinessLevel: string;
    report: FinalInterviewReport;
  },
): void {
  const all = listDemoInterviews().map((s) =>
    s.id === interviewId ? { ...s, ...data, status: 'completed' as const } : s,
  );
  writeJson(KEYS.interviews, all);
}

export function deleteDemoInterview(interviewId: string): void {
  const all = listDemoInterviews().filter((s) => s.id !== interviewId);
  writeJson(KEYS.interviews, all);
  try {
    window.localStorage.removeItem(`${KEYS.turnsPrefix}${interviewId}`);
  } catch {
    // ignore
  }
}

export function listDemoTurns(interviewId: string): InterviewTurn[] {
  return readJson<InterviewTurn[]>(`${KEYS.turnsPrefix}${interviewId}`, []).sort(
    (a, b) => a.index - b.index,
  );
}

export function createDemoTurn(
  interviewId: string,
  turn: Omit<InterviewTurn, 'id' | 'ownerId' | 'interviewId' | 'createdAt' | 'updatedAt'>,
): InterviewTurn {
  const created: InterviewTurn = {
    ...turn,
    id: makeId('demo_trn'),
    ownerId: DEMO_UID,
    interviewId,
  };
  const all = [...listDemoTurns(interviewId), created];
  writeJson(`${KEYS.turnsPrefix}${interviewId}`, all);
  return created;
}

export function saveDemoTurnEvaluation(
  interviewId: string,
  turnId: string,
  answer: string,
  answeredVia: 'text' | 'voice',
  evaluation: AnswerEvaluation,
): void {
  const all = listDemoTurns(interviewId).map((t) =>
    t.id === turnId ? { ...t, answer, answeredVia, evaluation } : t,
  );
  writeJson(`${KEYS.turnsPrefix}${interviewId}`, all);
}

export function listDemoLearning(): LearningItem[] {
  return readJson<LearningItem[]>(KEYS.learning, []);
}

export function saveDemoLearning(
  items: Array<Omit<LearningItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
): LearningItem[] {
  const created: LearningItem[] = items.map((item) => ({
    ...item,
    id: makeId('demo_lrn'),
    ownerId: DEMO_UID,
  }));
  const all = [...created, ...listDemoLearning()];
  writeJson(KEYS.learning, all);
  return created;
}

export function updateDemoLearningStatus(
  id: string,
  status: 'not_started' | 'in_progress' | 'completed',
): void {
  const all = listDemoLearning().map((item) =>
    item.id === id ? { ...item, status } : item,
  );
  writeJson(KEYS.learning, all);
}

export function deleteDemoLearning(id: string): void {
  const all = listDemoLearning().filter((item) => item.id !== id);
  writeJson(KEYS.learning, all);
}

export function listDemoMentorMessages(): MentorMessage[] {
  return readJson<MentorMessage[]>(KEYS.mentor, []);
}

export function addDemoMentorMessage(
  role: 'user' | 'assistant',
  content: string,
  contextLabel = 'Demo coaching',
): MentorMessage {
  const msg: MentorMessage = {
    id: makeId('demo_msg'),
    ownerId: DEMO_UID,
    role,
    content,
    contextLabel,
    createdAtMs: Date.now(),
  };
  const all = [...listDemoMentorMessages(), msg];
  writeJson(KEYS.mentor, all);
  return msg;
}

export function clearDemoMentorHistory(): void {
  writeJson(KEYS.mentor, []);
}
