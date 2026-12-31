import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { WorkspaceLayout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ConfigurePage } from './pages/ConfigurePage';
import { LiveInterviewPage } from './pages/LiveInterviewPage';
import { EvaluationPage } from './pages/EvaluationPage';
import { DashboardPage } from './pages/DashboardPage';
import { ReportPage } from './pages/ReportPage';
import { LearningPage } from './pages/LearningPage';
import { HistoryPage } from './pages/HistoryPage';
import { MentorPage } from './pages/MentorPage';
import {
  addMentorMessage,
  auth,
  clearMentorHistory,
  completeInterviewSession,
  createInterviewSession,
  createInterviewTurn,
  deleteInterviewSession,
  deleteLearningItem,
  getUserProfile,
  listInterviews,
  listInterviewTurns,
  listLearningItems,
  listMentorMessages,
  saveLearningItems,
  saveTurnEvaluation,
  saveUserProfile,
  signInWithGoogle,
  signOutUser,
  testConnection,
  updateInterviewProgress,
  updateLearningStatus,
} from './lib/firebase';
import {
  addDemoMentorMessage,
  clearDemoMentorHistory,
  completeDemoInterview,
  createDemoInterview,
  createDemoTurn,
  deleteDemoInterview,
  deleteDemoLearning,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  getDemoProfile,
  isDemoSessionActive,
  listDemoInterviews,
  listDemoLearning,
  listDemoMentorMessages,
  listDemoTurns,
  saveDemoLearning,
  saveDemoProfile,
  saveDemoTurnEvaluation,
  setDemoSessionActive,
  updateDemoInterviewProgress,
  updateDemoLearningStatus,
} from './lib/demoStorage';
import {
  evaluateInterviewAnswer,
  generateFinalReport,
  generateLearningPlan,
  generateNextQuestion,
  sendMentorMessage,
} from './utils/api';
import type {
  AnswerEvaluation,
  AppRoute,
  CompetencyAveragesMap,
  CorrectnessCountsMap,
  InterviewConfig,
  InterviewMode,
  InterviewSession,
  InterviewTurn,
  LearningItem,
  MentorMessage,
  UserProfile,
} from './types';

function computeSessionAggregates(turns: InterviewTurn[]): {
  overallScore: number;
  answeredCount: number;
  competencyAverages: CompetencyAveragesMap;
  correctnessCounts: CorrectnessCountsMap;
} {
  const evaluated = turns.filter((t) => t.evaluation);
  if (evaluated.length === 0) {
    return {
      overallScore: 0,
      answeredCount: 0,
      competencyAverages: {},
      correctnessCounts: { correct: 0, partiallyCorrect: 0, incorrect: 0, insufficient: 0 },
    };
  }

  const overallScore = Math.round(
    evaluated.reduce((sum, t) => sum + (t.evaluation?.overallScore || 0), 0) / evaluated.length,
  );

  const buckets: Record<string, number[]> = {};
  const counts: CorrectnessCountsMap = {
    correct: 0,
    partiallyCorrect: 0,
    incorrect: 0,
    insufficient: 0,
  };

  for (const t of evaluated) {
    const ev = t.evaluation!;
    for (const c of ev.competencies) {
      if (!buckets[c.name]) buckets[c.name] = [];
      buckets[c.name].push(c.score);
    }
    const verdict = ev.technicalVerification.verdict;
    if (verdict === 'Correct') counts.correct += 1;
    else if (verdict === 'Partially Correct') counts.partiallyCorrect += 1;
    else if (verdict === 'Incorrect') counts.incorrect += 1;
    else counts.insufficient += 1;
  }

  const competencyAverages: CompetencyAveragesMap = {};
  Object.entries(buckets).forEach(([name, vals]) => {
    competencyAverages[name] = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  });

  return {
    overallScore,
    answeredCount: evaluated.length,
    competencyAverages,
    correctnessCounts: counts,
  };
}

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [bootstrapping, setBootstrapping] = useState(false);

  const [route, setRoute] = useState<AppRoute>('landing');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [interviews, setInterviews] = useState<InterviewSession[]>([]);
  const [learningItems, setLearningItems] = useState<LearningItem[]>([]);
  const [mentorMessages, setMentorMessages] = useState<MentorMessage[]>([]);

  // Active interview context
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(null);
  const [activeTurns, setActiveTurns] = useState<InterviewTurn[]>([]);
  const [selectedTurnId, setSelectedTurnId] = useState<string | null>(null);
  const [lastInterviewerNote, setLastInterviewerNote] = useState('');
  const [latestEvaluation, setLatestEvaluation] = useState<{
    turn: InterviewTurn;
    evaluation: AnswerEvaluation;
  } | null>(null);

  // Loading & error flags
  const [startingInterview, setStartingInterview] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [learningError, setLearningError] = useState('');
  const [mentorSending, setMentorSending] = useState(false);
  const [mentorError, setMentorError] = useState('');
  const [mentorPrefill, setMentorPrefill] = useState('');

  // Preset for Configure page (from Learning Centre or Retake)
  const [configPreset, setConfigPreset] = useState<{
    role?: string;
    mode?: InterviewMode;
    topics?: string[];
  }>({});

  const loadUserData = useCallback(async (currentUser: User, autoRoute = false) => {
    setBootstrapping(true);
    try {
      const [loadedProfile, loadedInterviews, loadedLearning, loadedMentor] = await Promise.all([
        getUserProfile(currentUser.uid),
        listInterviews(currentUser.uid),
        listLearningItems(currentUser.uid),
        listMentorMessages(currentUser.uid),
      ]);
      setProfile(loadedProfile);
      setInterviews(loadedInterviews);
      setLearningItems(loadedLearning);
      setMentorMessages(loadedMentor);

      if (autoRoute) {
        if (!loadedProfile || !loadedProfile.onboardingComplete) {
          setRoute('onboarding');
        } else {
          setRoute('dashboard');
        }
      }
    } catch (err) {
      console.error('Failed loading user data:', err);
    } finally {
      setBootstrapping(false);
    }
  }, []);

  const loadDemoData = useCallback((autoRoute = false) => {
    setIsDemoMode(true);
    setProfile(getDemoProfile());
    setInterviews(listDemoInterviews());
    setLearningItems(listDemoLearning());
    setMentorMessages(listDemoMentorMessages());
    if (autoRoute) {
      setRoute('dashboard');
    }
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        setIsDemoMode(false);
        setDemoSessionActive(false);
        loadUserData(currentUser, false);
      } else if (isDemoSessionActive()) {
        loadDemoData(true);
      } else {
        setIsDemoMode(false);
        setProfile(null);
        setInterviews([]);
        setLearningItems([]);
        setMentorMessages([]);
        setActiveSession(null);
        setActiveTurns([]);
        setRoute('landing');
      }
    });
    return unsub;
  }, [loadUserData, loadDemoData]);

  const isAuthenticated = Boolean(user || isDemoMode);
  const activeUserName = user?.displayName || profile?.name || 'Candidate';
  const activeUserEmail = user?.email || profile?.email || DEMO_EMAIL;

  const handleStartFromLanding = async () => {
    setAuthError('');
    if (isAuthenticated) {
      if (!profile || !profile.onboardingComplete) {
        setRoute('onboarding');
      } else {
        setRoute('dashboard');
      }
      return;
    }

    setAuthLoading(true);
    try {
      const signedInUser = await signInWithGoogle();
      setIsDemoMode(false);
      setDemoSessionActive(false);
      await loadUserData(signedInUser, true);
    } catch (err) {
      setAuthError(
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Sign-in window was closed before completing authentication.'
          : err instanceof Error
          ? err.message
          : 'Could not sign in with Google.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = (email: string, password: string) => {
    if (
      email.trim().toLowerCase() !== DEMO_EMAIL.toLowerCase() ||
      password.trim() !== DEMO_PASSWORD
    ) {
      setAuthError('Invalid demo credentials.');
      return;
    }
    setAuthError('');
    setDemoSessionActive(true);
    setActiveSession(null);
    setActiveTurns([]);
    setSelectedTurnId(null);
    setLatestEvaluation(null);
    loadDemoData(true);
  };

  const handleSignOut = async () => {
    if (isDemoMode) {
      setDemoSessionActive(false);
      setIsDemoMode(false);
      setProfile(null);
      setInterviews([]);
      setLearningItems([]);
      setMentorMessages([]);
      setActiveSession(null);
      setActiveTurns([]);
      setSelectedTurnId(null);
      setLatestEvaluation(null);
      setRoute('landing');
      return;
    }
    await signOutUser();
    setRoute('landing');
  };

  const handleSaveProfile = async (
    nextProfile: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (!isAuthenticated) return;
    const isExisting = Boolean(profile);
    const saved = isDemoMode
      ? saveDemoProfile(nextProfile)
      : await saveUserProfile(user!.uid, nextProfile, isExisting);
    setProfile(saved);
    if (!isExisting) {
      setRoute('configure');
    } else {
      setRoute('dashboard');
    }
  };

  const handleStartInterview = async (config: InterviewConfig) => {
    if (!isAuthenticated) return;
    setStartingInterview(true);
    setLiveError('');
    setLatestEvaluation(null);
    setLastInterviewerNote('');

    try {
      const session = isDemoMode
        ? createDemoInterview(config)
        : await createInterviewSession(user!.uid, config);
      const q1 = await generateNextQuestion({
        role: config.role,
        mode: config.mode,
        difficulty: config.difficulty,
        experienceLevel: config.experienceLevel,
        education: profile?.education,
        technologies: profile?.technologies || [],
        topics: config.topics,
        totalQuestions: config.questionCount,
        questionIndex: 1,
        history: [],
      });

      const firstTurnData = {
        index: 1,
        question: q1.question,
        topic: q1.topic,
        difficulty: q1.difficulty,
        questionType: q1.questionType,
        isFollowUp: q1.isFollowUp,
        expectedFocus: q1.expectedFocus,
        answer: '',
        answeredVia: 'unanswered' as const,
      };
      const firstTurn = isDemoMode
        ? createDemoTurn(session.id, firstTurnData)
        : await createInterviewTurn(user!.uid, session.id, firstTurnData);

      setActiveSession(session);
      setActiveTurns([firstTurn]);
      setSelectedTurnId(firstTurn.id);
      setLastInterviewerNote(q1.interviewerNote);
      setInterviews((prev) => [session, ...prev]);
      setConfigPreset({});
      setRoute('live');
    } finally {
      setStartingInterview(false);
    }
  };

  const handleSubmitAnswer = async (answer: string, via: 'text' | 'voice') => {
    if (!isAuthenticated || !activeSession) return;
    const currentTurn = activeTurns[activeTurns.length - 1];
    if (!currentTurn) return;

    setEvaluating(true);
    setLiveError('');

    try {
      const evaluation = await evaluateInterviewAnswer({
        role: activeSession.role,
        mode: activeSession.mode,
        experienceLevel: activeSession.experienceLevel,
        difficulty: currentTurn.difficulty,
        question: currentTurn.question,
        topic: currentTurn.topic,
        expectedFocus: currentTurn.expectedFocus,
        answer,
      });

      if (isDemoMode) {
        saveDemoTurnEvaluation(activeSession.id, currentTurn.id, answer, via, evaluation);
      } else {
        await saveTurnEvaluation(user!.uid, activeSession.id, currentTurn.id, answer, via, evaluation);
      }

      const updatedTurn: InterviewTurn = {
        ...currentTurn,
        answer,
        answeredVia: via,
        evaluation,
      };
      const updatedTurns = activeTurns.map((t) => (t.id === currentTurn.id ? updatedTurn : t));
      const agg = computeSessionAggregates(updatedTurns);

      if (isDemoMode) {
        updateDemoInterviewProgress(activeSession.id, agg);
      } else {
        await updateInterviewProgress(user!.uid, activeSession.id, agg);
      }

      const updatedSession: InterviewSession = {
        ...activeSession,
        ...agg,
      };

      setActiveTurns(updatedTurns);
      setActiveSession(updatedSession);
      setSelectedTurnId(updatedTurn.id);
      setLatestEvaluation({ turn: updatedTurn, evaluation });
      setInterviews((prev) => prev.map((s) => (s.id === updatedSession.id ? updatedSession : s)));
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Evaluation failed. Please try again.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextQuestion = async () => {
    if (!isAuthenticated || !activeSession) return;
    setLoadingQuestion(true);
    setLiveError('');
    setLatestEvaluation(null);

    try {
      const history = activeTurns.map((t) => ({
        question: t.question,
        topic: t.topic,
        difficulty: t.difficulty,
        answer: t.answer,
        score: t.evaluation?.overallScore,
        verdict: t.evaluation?.technicalVerification.verdict,
        weaknessSummary: t.evaluation?.weaknesses[0]?.problem,
        followUpSuggested: t.evaluation?.shouldFollowUp
          ? t.evaluation.improvement.followUpQuestion
          : undefined,
      }));

      const nextIndex = activeTurns.length + 1;
      const generated = await generateNextQuestion({
        role: activeSession.role,
        mode: activeSession.mode,
        difficulty: activeSession.difficulty,
        experienceLevel: activeSession.experienceLevel,
        education: profile?.education,
        technologies: profile?.technologies || [],
        topics: activeSession.topics,
        totalQuestions: activeSession.questionCount,
        questionIndex: nextIndex,
        history,
      });

      const nextTurnData = {
        index: nextIndex,
        question: generated.question,
        topic: generated.topic,
        difficulty: generated.difficulty,
        questionType: generated.questionType,
        isFollowUp: generated.isFollowUp,
        expectedFocus: generated.expectedFocus,
        answer: '',
        answeredVia: 'unanswered' as const,
      };
      const nextTurn = isDemoMode
        ? createDemoTurn(activeSession.id, nextTurnData)
        : await createInterviewTurn(user!.uid, activeSession.id, nextTurnData);

      setActiveTurns((prev) => [...prev, nextTurn]);
      setLastInterviewerNote(generated.interviewerNote);
      setSelectedTurnId(nextTurn.id);
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Could not load next question.');
    } finally {
      setLoadingQuestion(false);
    }
  };

  const handleFinishInterview = async () => {
    if (!isAuthenticated || !activeSession) return;
    const evaluated = activeTurns.filter((t) => t.evaluation);
    if (evaluated.length === 0) return;

    setFinishing(true);
    setLiveError('');

    try {
      const agg = computeSessionAggregates(activeTurns);
      const report = await generateFinalReport({
        role: activeSession.role,
        mode: activeSession.mode,
        experienceLevel: activeSession.experienceLevel,
        overallScore: agg.overallScore,
        turns: evaluated.map((t) => ({
          topic: t.topic,
          question: t.question,
          score: t.evaluation!.overallScore,
          verdict: t.evaluation!.technicalVerification.verdict,
          weaknesses: t.evaluation!.weaknesses.map((w) => w.problem),
          mistakes: t.evaluation!.technicalVerification.incorrectStatements.map(
            (s) => s.whatIsWrong,
          ),
          strengths: t.evaluation!.strengths,
        })),
      });

      const completionData = {
        ...agg,
        readinessLevel: report.readinessLevel,
        report,
      };
      if (isDemoMode) {
        completeDemoInterview(activeSession.id, completionData);
      } else {
        await completeInterviewSession(user!.uid, activeSession.id, completionData);
      }

      const completed: InterviewSession = {
        ...activeSession,
        ...agg,
        status: 'completed',
        readinessLevel: report.readinessLevel,
        report,
      };

      setActiveSession(completed);
      setInterviews((prev) => prev.map((s) => (s.id === completed.id ? completed : s)));
      setRoute('report');
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Could not generate the final report.');
    } finally {
      setFinishing(false);
    }
  };

  const handleOpenSession = async (session: InterviewSession) => {
    if (!isAuthenticated) return;
    const turns = isDemoMode
      ? listDemoTurns(session.id)
      : await listInterviewTurns(user!.uid, session.id);
    setActiveSession(session);
    setActiveTurns(turns);
    const lastEvaluated = [...turns].reverse().find((t) => t.evaluation);
    setSelectedTurnId(lastEvaluated?.id || turns[0]?.id || null);
    setLatestEvaluation(
      lastEvaluated && lastEvaluated.evaluation
        ? { turn: lastEvaluated, evaluation: lastEvaluated.evaluation }
        : null,
    );
    setLastInterviewerNote('');

    if (session.status === 'completed' && session.report) {
      setRoute('report');
    } else if (session.status === 'in_progress') {
      setRoute('live');
    } else {
      setRoute('evaluation');
    }
  };

  const handleDeleteSession = async (id: string) => {
    if (!isAuthenticated) return;
    if (isDemoMode) {
      deleteDemoInterview(id);
    } else {
      await deleteInterviewSession(user!.uid, id);
    }
    setInterviews((prev) => prev.filter((s) => s.id !== id));
    if (activeSession?.id === id) {
      setActiveSession(null);
      setActiveTurns([]);
      setSelectedTurnId(null);
      setLatestEvaluation(null);
    }
  };

  const handleGenerateLearningPlan = async () => {
    if (!isAuthenticated) return;
    setGeneratingPlan(true);
    setLearningError('');

    try {
      const compBuckets: Record<string, number[]> = {};
      const weakTopics = new Set<string>();
      const mistakes = new Set<string>();

      interviews.forEach((s) => {
        Object.entries(s.competencyAverages || {}).forEach(([name, score]) => {
          if (!compBuckets[name]) compBuckets[name] = [];
          compBuckets[name].push(score);
        });
        s.report?.weakestAreas?.forEach((w) => weakTopics.add(w));
        s.report?.suggestedTopics?.forEach((t) => weakTopics.add(t));
        s.report?.keyMistakes?.forEach((m) => mistakes.add(m));
      });

      activeTurns.forEach((t) => {
        if (t.evaluation && t.evaluation.overallScore < 72) {
          weakTopics.add(t.topic);
        }
        t.evaluation?.technicalVerification.incorrectStatements.forEach((st) =>
          mistakes.add(st.whatIsWrong),
        );
      });

      const weakCompetencies = Object.entries(compBuckets)
        .map(([name, vals]) => ({
          name,
          avg: vals.reduce((a, b) => a + b, 0) / vals.length,
        }))
        .sort((a, b) => a.avg - b.avg)
        .slice(0, 3)
        .map((x) => `${x.name} (${Math.round(x.avg)}/100)`);

      const res = await generateLearningPlan({
        role: profile?.targetRole || activeSession?.role || 'Software Developer',
        experienceLevel: profile?.experienceLevel || 'Intermediate',
        weakTopics: Array.from(weakTopics).slice(0, 8),
        weakCompetencies,
        mistakes: Array.from(mistakes).slice(0, 8),
        technologies: profile?.technologies || [],
      });

      const learningPayload = res.modules.map((m) => ({
        ...m,
        status: 'not_started' as const,
        sourceInterviewId: activeSession?.id || interviews[0]?.id || '',
      }));
      const saved = isDemoMode
        ? saveDemoLearning(learningPayload)
        : await saveLearningItems(user!.uid, learningPayload);
      setLearningItems((prev) => [...saved, ...prev]);
      setRoute('learning');
    } catch (err) {
      setLearningError(err instanceof Error ? err.message : 'Could not build study plan.');
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleUpdateLearningStatus = async (
    id: string,
    status: 'not_started' | 'in_progress' | 'completed',
  ) => {
    if (!isAuthenticated) return;
    if (isDemoMode) {
      updateDemoLearningStatus(id, status);
    } else {
      await updateLearningStatus(user!.uid, id, status);
    }
    setLearningItems((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
  };

  const handleDeleteLearning = async (id: string) => {
    if (!isAuthenticated) return;
    if (isDemoMode) {
      deleteDemoLearning(id);
    } else {
      await deleteLearningItem(user!.uid, id);
    }
    setLearningItems((prev) => prev.filter((item) => item.id !== id));
  };

  const mentorContextSummary = useMemo(() => {
    const parts: string[] = [];
    if (profile) {
      parts.push(
        `Candidate: ${profile.name}, ${profile.experienceLevel} targeting ${profile.targetRole} (${profile.education}). Stack: ${profile.technologies.join(', ') || 'Not listed'}.`,
      );
    }
    const recent = interviews.filter((s) => s.answeredCount > 0).slice(0, 3);
    if (recent.length > 0) {
      parts.push(
        `Recent interviews: ${recent
          .map(
            (s) =>
              `${s.role} ${s.mode} (${Math.round(s.overallScore)}/100, ${s.readinessLevel || s.status})`,
          )
          .join('; ')}.`,
      );
      const latestWithReport = recent.find((s) => s.report);
      if (latestWithReport?.report) {
        parts.push(
          `Weakest areas: ${latestWithReport.report.weakestAreas.slice(0, 3).join(', ')}. Mistakes: ${latestWithReport.report.keyMistakes.slice(0, 3).join('; ')}.`,
        );
      }
    }
    return parts.join(' ');
  }, [profile, interviews]);

  const handleSendMentorMessage = async (text: string) => {
    if (!isAuthenticated) return;
    setMentorSending(true);
    setMentorError('');

    try {
      const contextLabel = activeSession?.role || profile?.targetRole || 'General coaching';
      const userMsg = isDemoMode
        ? addDemoMentorMessage('user', text, contextLabel)
        : await addMentorMessage(user!.uid, 'user', text, contextLabel);
      const nextHistory = [...mentorMessages, userMsg];
      setMentorMessages(nextHistory);

      const { reply } = await sendMentorMessage({
        message: text,
        contextSummary: mentorContextSummary,
        history: nextHistory.slice(-10).map((m) => ({ role: m.role, content: m.content })),
      });

      const assistantMsg = isDemoMode
        ? addDemoMentorMessage('assistant', reply, contextLabel)
        : await addMentorMessage(user!.uid, 'assistant', reply, contextLabel);
      setMentorMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMentorError(err instanceof Error ? err.message : 'Mentor could not respond right now.');
    } finally {
      setMentorSending(false);
    }
  };

  const handleClearMentor = async () => {
    if (!isAuthenticated) return;
    if (isDemoMode) {
      clearDemoMentorHistory();
    } else {
      await clearMentorHistory(user!.uid);
    }
    setMentorMessages([]);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F5F0] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#0D5C46]" />
      </div>
    );
  }

  if (route === 'landing' || !isAuthenticated) {
    return (
      <LandingPage
        onStart={handleStartFromLanding}
        onDemoLogin={handleDemoLogin}
        authLoading={authLoading || bootstrapping}
        isSignedIn={isAuthenticated}
        authError={authError}
      />
    );
  }

  const currentTurn = activeTurns.length > 0 ? activeTurns[activeTurns.length - 1] : null;
  const hasEvaluation = activeTurns.some((t) => Boolean(t.evaluation));

  return (
    <WorkspaceLayout
      currentRoute={route}
      onNavigate={setRoute}
      userName={activeUserName}
      userEmail={activeUserEmail}
      isDemoMode={isDemoMode}
      profile={profile}
      hasActiveSession={Boolean(activeSession && activeSession.status === 'in_progress')}
      hasEvaluation={hasEvaluation}
      hasReport={Boolean(activeSession?.report)}
      onSignOut={handleSignOut}
    >
      {bootstrapping && !profile && interviews.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-[#4B5563]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0D5C46]" />
          <p className="text-sm">Loading your INTERVIEWIQ workspace...</p>
        </div>
      ) : route === 'onboarding' ? (
        <OnboardingPage
          initialProfile={profile}
          defaultName={activeUserName}
          defaultEmail={activeUserEmail}
          onSave={handleSaveProfile}
        />
      ) : route === 'configure' ? (
        <ConfigurePage
          profile={profile}
          presetRole={configPreset.role}
          presetMode={configPreset.mode}
          presetTopics={configPreset.topics}
          starting={startingInterview}
          onStartInterview={handleStartInterview}
        />
      ) : route === 'live' && activeSession ? (
        <LiveInterviewPage
          session={activeSession}
          currentTurn={currentTurn}
          turns={activeTurns}
          loadingQuestion={loadingQuestion}
          evaluating={evaluating}
          finishing={finishing}
          lastInterviewerNote={lastInterviewerNote}
          latestEvaluation={latestEvaluation}
          error={liveError}
          onSubmitAnswer={handleSubmitAnswer}
          onNextQuestion={handleNextQuestion}
          onInspectEvaluation={(turnId) => {
            setSelectedTurnId(turnId);
            setRoute('evaluation');
          }}
          onFinishInterview={handleFinishInterview}
        />
      ) : route === 'evaluation' ? (
        <EvaluationPage
          session={activeSession}
          turns={activeTurns}
          selectedTurnId={selectedTurnId}
          onSelectTurn={setSelectedTurnId}
          onBackToLive={
            activeSession?.status === 'in_progress' ? () => setRoute('live') : undefined
          }
          onViewReport={activeSession?.report ? () => setRoute('report') : undefined}
          onAskMentor={(ctx) => {
            setMentorPrefill(ctx);
            setRoute('mentor');
          }}
        />
      ) : route === 'report' ? (
        <ReportPage
          candidateName={profile?.name || activeUserName}
          session={activeSession}
          turns={activeTurns}
          onOpenTurnEvaluation={(turnId) => {
            setSelectedTurnId(turnId);
            setRoute('evaluation');
          }}
          onGenerateLearningPlan={handleGenerateLearningPlan}
          onAskMentor={() => {
            setMentorPrefill(
              `Review my ${activeSession?.role} final report (${activeSession?.overallScore}/100, ${activeSession?.readinessLevel}) and give me a prioritized 7-day study checklist.`,
            );
            setRoute('mentor');
          }}
          onRetake={() => {
            if (activeSession) {
              setConfigPreset({
                role: activeSession.role,
                mode: activeSession.mode,
                topics: activeSession.topics,
              });
            }
            setRoute('configure');
          }}
        />
      ) : route === 'learning' ? (
        <LearningPage
          items={learningItems}
          generating={generatingPlan}
          error={learningError}
          onGenerate={handleGenerateLearningPlan}
          onUpdateStatus={handleUpdateLearningStatus}
          onDelete={handleDeleteLearning}
          onPracticeTopic={(topic) => {
            setConfigPreset({
              role: profile?.targetRole,
              mode: 'Technical',
              topics: [topic],
            });
            setRoute('configure');
          }}
        />
      ) : route === 'history' ? (
        <HistoryPage
          interviews={interviews}
          onOpenSession={handleOpenSession}
          onRetake={(s) => {
            setConfigPreset({ role: s.role, mode: s.mode, topics: s.topics });
            setRoute('configure');
          }}
          onDelete={handleDeleteSession}
        />
      ) : route === 'mentor' ? (
        <MentorPage
          profile={profile}
          messages={mentorMessages}
          contextSummary={mentorContextSummary}
          prefillPrompt={mentorPrefill}
          onClearPrefill={() => setMentorPrefill('')}
          sending={mentorSending}
          error={mentorError}
          onSendMessage={handleSendMentorMessage}
          onClearHistory={handleClearMentor}
        />
      ) : (
        <DashboardPage
          profile={profile}
          interviews={interviews}
          onNavigate={setRoute}
          onOpenInterview={handleOpenSession}
        />
      )}
    </WorkspaceLayout>
  );
}

export default App;
