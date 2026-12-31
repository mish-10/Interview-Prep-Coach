export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard' | 'Adaptive';
export type InterviewMode = 'Technical' | 'HR' | 'Behavioural' | 'Coding' | 'Mixed';
export type PerformanceLabel = 'Excellent' | 'Good' | 'Average' | 'Needs Improvement' | 'Poor';
export type CorrectnessVerdict =
  | 'Correct'
  | 'Partially Correct'
  | 'Incorrect'
  | 'Insufficient Information to Verify';
export type CompetencyName =
  | 'Technical Accuracy'
  | 'Conceptual Understanding'
  | 'Problem-Solving Ability'
  | 'Communication Skills'
  | 'Practical Knowledge'
  | 'Answer Completeness';

export type AppRoute =
  | 'landing'
  | 'onboarding'
  | 'configure'
  | 'live'
  | 'evaluation'
  | 'dashboard'
  | 'report'
  | 'learning'
  | 'history'
  | 'mentor';

export const POPULAR_ROLES = [
  'Software Developer',
  'Java Developer',
  'Python Developer',
  'Data Analyst',
  'AI/ML Engineer',
  'Cloud Engineer',
  'Full Stack Developer',
  'Cybersecurity Analyst',
  'Business Analyst',
] as const;

export const INTERVIEW_DOMAINS = [
  'Backend Engineering',
  'Frontend & UI Systems',
  'Full Stack Web Development',
  'Data Science & Analytics',
  'Machine Learning & AI',
  'Cloud & DevOps',
  'Cybersecurity & Networks',
  'Database Engineering',
  'Product & Business Systems',
  'General Computer Science',
] as const;

export const INTERVIEW_MODES: Array<{
  id: InterviewMode;
  title: string;
  description: string;
}> = [
  {
    id: 'Technical',
    title: 'Technical Interview',
    description: 'Deep checks on core CS, architecture, databases, frameworks, and trade-offs.',
  },
  {
    id: 'HR',
    title: 'HR Interview',
    description: 'Role motivation, career goals, work ethic, culture alignment, and communication.',
  },
  {
    id: 'Behavioural',
    title: 'Behavioural Interview',
    description: 'STAR-method scenarios testing ownership, teamwork, conflict resolution, and judgment.',
  },
  {
    id: 'Coding',
    title: 'Coding & Problem-Solving',
    description: 'Algorithmic reasoning, code quality, edge cases, and time/space complexity.',
  },
  {
    id: 'Mixed',
    title: 'Mixed Interview',
    description: 'Balanced panel simulation combining technical, coding, and behavioural prompts.',
  },
];

export const ALL_COMPETENCIES: CompetencyName[] = [
  'Technical Accuracy',
  'Conceptual Understanding',
  'Problem-Solving Ability',
  'Communication Skills',
  'Practical Knowledge',
  'Answer Completeness',
];

export function getPerformanceLabel(score: number): PerformanceLabel {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 60) return 'Average';
  if (score >= 40) return 'Needs Improvement';
  return 'Poor';
}

export interface UserProfile {
  ownerId: string;
  email: string;
  name: string;
  education: string;
  academicYear: string;
  targetRole: string;
  experienceLevel: ExperienceLevel;
  preferredDomain: string;
  technologies: string[];
  difficultyPreference: DifficultyLevel;
  onboardingComplete: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CompetencyScore {
  name: CompetencyName | string;
  score: number;
  weight: number;
  label: PerformanceLabel;
  justification: string;
  evidence: string;
}

export interface IncorrectStatement {
  quote: string;
  whatIsWrong: string;
  correctExplanation: string;
  correctedExample: string;
}

export interface CodingAnalysis {
  applicable: boolean;
  logicalCorrectness: string;
  edgeCases: string;
  complexity: string;
  codeQuality: string;
}

export interface TechnicalVerification {
  verdict: CorrectnessVerdict;
  summary: string;
  uncertaintyNote: string;
  correctStatements: string[];
  incorrectStatements: IncorrectStatement[];
  misconceptions: string[];
  missingTechnicalDetails: string[];
  unsupportedAssumptions: string[];
  codingAnalysis: CodingAnalysis;
}

export interface WeaknessFlag {
  type: string;
  problem: string;
  evidence: string;
  impact: string;
  improvement: string;
  severity: 'High' | 'Medium' | 'Low';
}

export interface AnswerImprovement {
  whatYouSaid: string;
  whatWasMissing: string[];
  idealAnswer: string;
  answeringTips: string[];
  keywordsToRemember: string[];
  practicalExample: string;
  followUpQuestion: string;
}

export interface AnswerEvaluation {
  overallScore: number;
  performanceLabel: PerformanceLabel;
  summary: string;
  competencies: CompetencyScore[];
  technicalVerification: TechnicalVerification;
  weaknesses: WeaknessFlag[];
  strengths: string[];
  improvement: AnswerImprovement;
  recommendedNextDifficulty: 'Easy' | 'Medium' | 'Hard';
  shouldFollowUp: boolean;
  evaluatedAt: string;
}

export interface GeneratedQuestion {
  question: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  questionType: string;
  isFollowUp: boolean;
  interviewerNote: string;
  expectedFocus: string[];
  relevantCompetencies: CompetencyName[];
}

export interface InterviewConfig {
  role: string;
  mode: InterviewMode;
  difficulty: DifficultyLevel;
  experienceLevel: ExperienceLevel;
  topics: string[];
  questionCount: number;
  durationMinutes: number;
}

export interface FinalInterviewReport {
  readinessLevel: 'Interview Ready' | 'Nearly Ready' | 'Developing' | 'Needs Focused Prep';
  readinessExplanation: string;
  executiveSummary: string;
  strongestAreas: string[];
  weakestAreas: string[];
  keyMistakes: string[];
  suggestedTopics: string[];
  recommendedPracticeQuestions: string[];
  preparationPlan: Array<{
    phase: string;
    focus: string;
    actions: string[];
  }>;
  generatedAt: string;
}

export interface CompetencyAveragesMap {
  [competency: string]: number;
}

export interface CorrectnessCountsMap {
  correct: number;
  partiallyCorrect: number;
  incorrect: number;
  insufficient: number;
}

export interface InterviewSession {
  id: string;
  ownerId: string;
  role: string;
  mode: InterviewMode;
  difficulty: DifficultyLevel;
  experienceLevel: ExperienceLevel;
  topics: string[];
  questionCount: number;
  durationMinutes: number;
  status: 'in_progress' | 'completed';
  overallScore: number;
  answeredCount: number;
  competencyAverages: CompetencyAveragesMap;
  correctnessCounts: CorrectnessCountsMap;
  readinessLevel: string;
  report?: FinalInterviewReport;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtMs?: number;
}

export interface InterviewTurn {
  id: string;
  ownerId: string;
  interviewId: string;
  index: number;
  question: string;
  topic: string;
  difficulty: string;
  questionType: string;
  isFollowUp: boolean;
  expectedFocus: string[];
  answer: string;
  answeredVia: 'text' | 'voice' | 'unanswered';
  evaluation?: AnswerEvaluation;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningExercise {
  level: 'Foundational' | 'Applied' | 'Interview-Ready';
  prompt: string;
  goal: string;
}

export interface LearningItem {
  id: string;
  ownerId: string;
  topic: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  reason: string;
  explanation: string;
  exercises: LearningExercise[];
  practiceQuestions: string[];
  status: 'not_started' | 'in_progress' | 'completed';
  sourceInterviewId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MentorMessage {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  content: string;
  contextLabel: string;
  createdAt?: unknown;
  createdAtMs?: number;
}
