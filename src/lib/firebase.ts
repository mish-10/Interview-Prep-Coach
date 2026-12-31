import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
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

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function toMillis(ts: unknown): number {
  if (!ts) return Date.now();
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts) {
    return (ts as Timestamp).toMillis();
  }
  if (typeof ts === 'number') return ts;
  return Date.now();
}

// ---------- User Profile ----------

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  profile: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>,
  isExisting: boolean,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const cleanData = {
    ownerId: uid,
    email: clampStr(profile.email || 'candidate@interviewiq.app', 160),
    name: clampStr(profile.name, 120) || 'Candidate',
    education: clampStr(profile.education, 160),
    academicYear: clampStr(profile.academicYear, 60),
    targetRole: clampStr(profile.targetRole, 120),
    experienceLevel: profile.experienceLevel,
    preferredDomain: clampStr(profile.preferredDomain, 120),
    technologies: profile.technologies
      .map((t) => clampStr(t, 50))
      .filter(Boolean)
      .slice(0, 25),
    difficultyPreference: profile.difficultyPreference,
    onboardingComplete: Boolean(profile.onboardingComplete),
  };

  try {
    if (isExisting) {
      await updateDoc(doc(db, 'users', uid), {
        ...cleanData,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid), {
        ...cleanData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      ...cleanData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// ---------- Interview Sessions ----------

export async function listInterviews(uid: string): Promise<InterviewSession[]> {
  const path = `users/${uid}/interviews`;
  try {
    const q = query(
      collection(db, 'users', uid, 'interviews'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Omit<InterviewSession, 'id' | 'createdAtMs'>;
      return {
        ...data,
        id: d.id,
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createInterviewSession(
  uid: string,
  config: InterviewConfig,
): Promise<InterviewSession> {
  const id = makeId('int');
  const path = `users/${uid}/interviews/${id}`;
  const cleanPayload = {
    ownerId: uid,
    role: clampStr(config.role, 120) || 'Software Developer',
    mode: config.mode,
    difficulty: config.difficulty,
    experienceLevel: config.experienceLevel,
    topics: config.topics.map((t) => clampStr(t, 60)).filter(Boolean).slice(0, 15),
    questionCount: Math.max(1, Math.min(12, Math.round(config.questionCount))),
    durationMinutes: Math.max(5, Math.min(120, Math.round(config.durationMinutes))),
    status: 'in_progress' as const,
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'interviews', id), cleanPayload);
    return {
      ...cleanPayload,
      id,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInterviewProgress(
  uid: string,
  interviewId: string,
  update: {
    overallScore: number;
    answeredCount: number;
    competencyAverages: CompetencyAveragesMap;
    correctnessCounts: CorrectnessCountsMap;
  },
): Promise<void> {
  const path = `users/${uid}/interviews/${interviewId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'interviews', interviewId), {
      overallScore: Math.max(0, Math.min(100, Math.round(update.overallScore))),
      answeredCount: Math.max(0, Math.min(12, update.answeredCount)),
      competencyAverages: update.competencyAverages,
      correctnessCounts: update.correctnessCounts,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completeInterviewSession(
  uid: string,
  interviewId: string,
  data: {
    overallScore: number;
    answeredCount: number;
    competencyAverages: CompetencyAveragesMap;
    correctnessCounts: CorrectnessCountsMap;
    readinessLevel: string;
    report: FinalInterviewReport;
  },
): Promise<void> {
  const path = `users/${uid}/interviews/${interviewId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'interviews', interviewId), {
      status: 'completed',
      overallScore: Math.max(0, Math.min(100, Math.round(data.overallScore))),
      answeredCount: Math.max(0, Math.min(12, data.answeredCount)),
      competencyAverages: data.competencyAverages,
      correctnessCounts: data.correctnessCounts,
      readinessLevel: clampStr(data.readinessLevel, 80),
      report: data.report,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInterviewSession(uid: string, interviewId: string): Promise<void> {
  const path = `users/${uid}/interviews/${interviewId}`;
  try {
    const turnsSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'interviews', interviewId, 'turns'),
        where('ownerId', '==', uid),
        limit(50),
      ),
    );
    const batch = writeBatch(db);
    turnsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', uid, 'interviews', interviewId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Interview Turns ----------

export async function listInterviewTurns(
  uid: string,
  interviewId: string,
): Promise<InterviewTurn[]> {
  const path = `users/${uid}/interviews/${interviewId}/turns`;
  try {
    const q = query(
      collection(db, 'users', uid, 'interviews', interviewId, 'turns'),
      where('ownerId', '==', uid),
      orderBy('index', 'asc'),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<InterviewTurn, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createInterviewTurn(
  uid: string,
  interviewId: string,
  turn: Omit<InterviewTurn, 'id' | 'ownerId' | 'interviewId' | 'createdAt' | 'updatedAt'>,
): Promise<InterviewTurn> {
  const id = makeId('trn');
  const path = `users/${uid}/interviews/${interviewId}/turns/${id}`;
  const payload = {
    ownerId: uid,
    interviewId,
    index: Math.max(1, Math.min(12, turn.index)),
    question: clampStr(turn.question, 1800),
    topic: clampStr(turn.topic, 120),
    difficulty: clampStr(turn.difficulty, 40),
    questionType: clampStr(turn.questionType, 60),
    isFollowUp: Boolean(turn.isFollowUp),
    expectedFocus: turn.expectedFocus.map((f) => clampStr(f, 140)).filter(Boolean).slice(0, 8),
    answer: clampStr(turn.answer, 10000),
    answeredVia: turn.answeredVia,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'interviews', interviewId, 'turns', id), payload);
    return { ...payload, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveTurnEvaluation(
  uid: string,
  interviewId: string,
  turnId: string,
  answer: string,
  answeredVia: 'text' | 'voice',
  evaluation: AnswerEvaluation,
): Promise<void> {
  const path = `users/${uid}/interviews/${interviewId}/turns/${turnId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'interviews', interviewId, 'turns', turnId), {
      answer: clampStr(answer, 10000),
      answeredVia,
      evaluation,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Learning Plans ----------

export async function listLearningItems(uid: string): Promise<LearningItem[]> {
  const path = `users/${uid}/learningPlans`;
  try {
    const q = query(
      collection(db, 'users', uid, 'learningPlans'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<LearningItem, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLearningItems(
  uid: string,
  items: Array<Omit<LearningItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>,
): Promise<LearningItem[]> {
  const path = `users/${uid}/learningPlans`;
  const created: LearningItem[] = [];
  try {
    const batch = writeBatch(db);
    for (const item of items.slice(0, 6)) {
      const id = makeId('lrn');
      const ref = doc(db, 'users', uid, 'learningPlans', id);
      const docData = {
        ownerId: uid,
        topic: clampStr(item.topic, 140),
        category: clampStr(item.category, 80),
        priority: item.priority,
        reason: clampStr(item.reason, 600),
        explanation: clampStr(item.explanation, 1600),
        exercises: item.exercises.slice(0, 6),
        practiceQuestions: item.practiceQuestions.map((q) => clampStr(q, 280)).filter(Boolean).slice(0, 6),
        status: item.status,
        sourceInterviewId: clampStr(item.sourceInterviewId, 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(ref, docData);
      created.push({ ...docData, id });
    }
    await batch.commit();
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateLearningStatus(
  uid: string,
  planId: string,
  status: 'not_started' | 'in_progress' | 'completed',
): Promise<void> {
  const path = `users/${uid}/learningPlans/${planId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'learningPlans', planId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLearningItem(uid: string, planId: string): Promise<void> {
  const path = `users/${uid}/learningPlans/${planId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'learningPlans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- AI Mentor Messages ----------

export async function listMentorMessages(uid: string): Promise<MentorMessage[]> {
  const path = `users/${uid}/mentorMessages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'mentorMessages'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'asc'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Omit<MentorMessage, 'id' | 'createdAtMs'>;
      return {
        ...data,
        id: d.id,
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addMentorMessage(
  uid: string,
  role: 'user' | 'assistant',
  content: string,
  contextLabel = 'General coaching',
): Promise<MentorMessage> {
  const id = makeId('msg');
  const path = `users/${uid}/mentorMessages/${id}`;
  const docData = {
    ownerId: uid,
    role,
    content: clampStr(content, 10000),
    contextLabel: clampStr(contextLabel, 200),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'mentorMessages', id), docData);
    return {
      ...docData,
      id,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearMentorHistory(uid: string): Promise<void> {
  const path = `users/${uid}/mentorMessages`;
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'mentorMessages'), where('ownerId', '==', uid), limit(100)),
    );
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
