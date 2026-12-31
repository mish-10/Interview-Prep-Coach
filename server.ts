import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function cleanStr(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanStrList(value: unknown, maxItems = 12, maxLen = 200): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    const cleaned = cleanStr(item, maxLen);
    if (cleaned) out.push(cleaned);
    if (out.length >= maxItems) break;
  }
  return out;
}

function clampScore(value: unknown): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 0;
  return Math.max(0, Math.min(100, num));
}

function performanceLabelFor(score: number): 'Excellent' | 'Good' | 'Average' | 'Needs Improvement' | 'Poor' {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 60) return 'Average';
  if (score >= 40) return 'Needs Improvement';
  return 'Poor';
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : 'Unknown error';
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'The Gemini API key is invalid or unauthorized. Please check Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'The configured Gemini model could not be reached. Please try again later.',
    };
  }
  return {
    status: 502,
    message: 'AI service encountered an unexpected error. Please try again.',
  };
}

function safeParseJson<T>(rawText: string | undefined): T | null {
  if (!rawText) return null;
  const trimmed = rawText.trim();
  const stripped = trimmed.startsWith('```')
    ? trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim()
    : trimmed;
  try {
    return JSON.parse(stripped) as T;
  } catch {
    return null;
  }
}

async function createWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient = msg.includes('429') || msg.includes('503') || msg.includes('timeout') || msg.includes('overloaded');
      if (!isTransient || attempt === retries) break;
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

const VALID_COMPETENCIES = [
  'Technical Accuracy',
  'Conceptual Understanding',
  'Problem-Solving Ability',
  'Communication Skills',
  'Practical Knowledge',
  'Answer Completeness',
] as const;

const VALID_CORRECTNESS = new Set([
  'Correct',
  'Partially Correct',
  'Incorrect',
  'Insufficient Information to Verify',
]);

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'interviewiq' });
  });

  // 1. Dynamic Interview Question Generator (Adaptive + Follow-up + Context-Aware)
  app.post('/api/interview/next-question', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const role = cleanStr(body.role, 120);
    const mode = cleanStr(body.mode, 40) || 'Technical';
    const difficulty = cleanStr(body.difficulty, 40) || 'Adaptive';
    const experienceLevel = cleanStr(body.experienceLevel, 40) || 'Intermediate';
    const topics = cleanStrList(body.topics, 12, 80);
    const technologies = cleanStrList(body.technologies, 20, 60);
    const education = cleanStr(body.education, 140);
    const totalQuestions = Math.max(1, Math.min(12, Number(body.totalQuestions) || 5));
    const questionIndex = Math.max(1, Math.min(totalQuestions, Number(body.questionIndex) || 1));

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const historyLines = rawHistory.map((item, idx) => {
      const h = item as Record<string, unknown>;
      return [
        `Q${idx + 1} (${cleanStr(h.topic, 80)}, ${cleanStr(h.difficulty, 20)}): ${cleanStr(h.question, 600)}`,
        `Candidate Answer: ${cleanStr(h.answer, 900) || '[Unanswered]'}`,
        `Score: ${typeof h.score === 'number' ? `${h.score}/100` : 'N/A'} | Verdict: ${cleanStr(h.verdict, 60) || 'N/A'}`,
        h.weaknessSummary ? `Key Gap: ${cleanStr(h.weaknessSummary, 240)}` : '',
        h.followUpSuggested ? `Suggested Follow-up Probe: ${cleanStr(h.followUpSuggested, 260)}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    });

    if (!role) {
      res.status(400).json({ error: 'Target job role is required.' });
      return;
    }

    const prompt = [
      `You are conducting Question ${questionIndex} of ${totalQuestions} in a realistic ${mode} interview.`,
      `Candidate Target Role: ${role}`,
      `Experience Level: ${experienceLevel}`,
      `Education: ${education || 'Not specified'}`,
      `Known Technologies: ${technologies.length ? technologies.join(', ') : 'Not specified'}`,
      `Focus Topics: ${topics.length ? topics.join(', ') : 'Core role fundamentals'}`,
      `Configured Difficulty: ${difficulty}`,
      ``,
      historyLines.length > 0
        ? `Previous Turns (DO NOT repeat any prior question or closely paraphrase it):\n${historyLines.join('\n\n')}`
        : `This is the opening question of the interview. Start strong, realistic, and calibrated to ${experienceLevel}.`,
      ``,
      `Instructions:`,
      `- Ask EXACTLY ONE focused, realistic interview question — the way a sharp senior hiring manager or staff engineer asks it.`,
      `- If previous turns exist and the last answer was partially correct, vague, or revealed an interesting misconception, ask a probing follow-up (set isFollowUp: true) OR pivot to an uncovered focus topic if you already followed up.`,
      `- If Configured Difficulty is "Adaptive": raise difficulty after scores >= 80, maintain around 60-79, and lower or scaffold after scores < 55.`,
      `- For Coding mode: ask a clear, self-contained algorithmic or coding implementation problem specifying inputs/outputs and asking for approach, code, and complexity.`,
      `- For Behavioural/HR mode: ask specific situational or experience-based questions expecting concrete STAR structure.`,
      `- For Mixed mode: alternate cleanly between Technical, Coding/Problem-Solving, and Behavioural questions.`,
      `- interviewerNote: 1 brief professional sentence acknowledging the previous answer (or welcoming the candidate on Q1) — never reveal evaluation scores or ideal answers.`,
      `- relevantCompetencies: choose 3 to 5 competencies from: ${VALID_COMPETENCIES.join(', ')}.`,
      `- expectedFocus: 3 to 5 concise concepts or signals a strong answer should cover.`,
    ].join('\n');

    try {
      const interaction = await createWithRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          system_instruction:
            'You are a seasoned principal interviewer running a real 1-on-1 hiring interview. Be sharp, natural, concise, and never sound like a generic chatbot. Never repeat questions.',
          generation_config: {
            thinking_level: 'low',
          },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                topic: { type: 'string' },
                difficulty: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
                questionType: { type: 'string' },
                isFollowUp: { type: 'boolean' },
                interviewerNote: { type: 'string' },
                expectedFocus: { type: 'array', items: { type: 'string' } },
                relevantCompetencies: {
                  type: 'array',
                  items: { type: 'string', enum: [...VALID_COMPETENCIES] },
                },
              },
              required: [
                'question',
                'topic',
                'difficulty',
                'questionType',
                'isFollowUp',
                'interviewerNote',
                'expectedFocus',
                'relevantCompetencies',
              ],
            },
          },
        }),
      );

      const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
      if (!parsed || !parsed.question) {
        res.status(502).json({ error: 'Could not generate a valid interview question. Please try again.' });
        return;
      }

      const validDiff = new Set(['Easy', 'Medium', 'Hard']);
      const validCompSet = new Set<string>(VALID_COMPETENCIES);
      const rawComps = cleanStrList(parsed.relevantCompetencies, 6, 60).filter((c) => validCompSet.has(c));

      res.json({
        question: cleanStr(parsed.question, 1600),
        topic: cleanStr(parsed.topic, 100) || (topics[0] ?? mode),
        difficulty: validDiff.has(String(parsed.difficulty)) ? parsed.difficulty : 'Medium',
        questionType: cleanStr(parsed.questionType, 50) || mode,
        isFollowUp: Boolean(parsed.isFollowUp),
        interviewerNote: cleanStr(parsed.interviewerNote, 360),
        expectedFocus: cleanStrList(parsed.expectedFocus, 6, 120),
        relevantCompetencies: rawComps.length >= 2 ? rawComps : ['Technical Accuracy', 'Conceptual Understanding', 'Communication Skills', 'Answer Completeness'],
      });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Advanced Competency + Technical Correctness Evaluation Engine
  app.post('/api/interview/evaluate', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const role = cleanStr(body.role, 120);
    const mode = cleanStr(body.mode, 40) || 'Technical';
    const experienceLevel = cleanStr(body.experienceLevel, 40) || 'Intermediate';
    const difficulty = cleanStr(body.difficulty, 40) || 'Medium';
    const question = cleanStr(body.question, 1600);
    const topic = cleanStr(body.topic, 120);
    const expectedFocus = cleanStrList(body.expectedFocus, 8, 140);
    const answer = typeof body.answer === 'string' ? body.answer.trim().slice(0, 9000) : '';

    if (!question) {
      res.status(400).json({ error: 'Interview question is required.' });
      return;
    }
    if (answer.length < 10) {
      res.status(400).json({ error: 'Please provide a response of at least 10 characters before evaluating.' });
      return;
    }

    const prompt = [
      `Evaluate the following candidate interview response with extreme rigor, fairness, and factual precision.`,
      ``,
      `Role: ${role || 'Software Developer'} | Mode: ${mode} | Level: ${experienceLevel} | Difficulty: ${difficulty}`,
      `Topic: ${topic || mode}`,
      `Expected Focus Areas: ${expectedFocus.length ? expectedFocus.join(', ') : 'Determine from question'}`,
      ``,
      `QUESTION ASKED:`,
      `"""`,
      question,
      `"""`,
      ``,
      `CANDIDATE'S ACTUAL ANSWER:`,
      `"""`,
      answer,
      `"""`,
      ``,
      `STRICT EVALUATION RULES:`,
      `1. COMPETENCIES: Select ONLY the competencies genuinely relevant to this question (3 to 6) from:`,
      `   - Technical Accuracy`,
      `   - Conceptual Understanding`,
      `   - Problem-Solving Ability`,
      `   - Communication Skills`,
      `   - Practical Knowledge`,
      `   - Answer Completeness`,
      `   Assign integer weights summing to EXACTLY 100. Assign differentiated, honest scores (0-100) — DO NOT give identical scores across competencies. Every competency MUST cite specific evidence quoted or closely referenced from the candidate's actual answer (or state explicitly what was absent).`,
      `   Scoring scale: 90-100 Excellent | 75-89 Good | 60-74 Average | 40-59 Needs Improvement | 0-39 Poor.`,
      ``,
      `2. TECHNICAL CORRECTNESS VERIFICATION:`,
      `   Classify verdict strictly as one of: "Correct", "Partially Correct", "Incorrect", "Insufficient Information to Verify".`,
      `   - Do NOT assume confident phrasing means correctness.`,
      `   - Do NOT invent fake mistakes if the answer is genuinely accurate.`,
      `   - If the answer is behavioural/non-technical OR too ambiguous/unverifiable to judge factual accuracy, use "Insufficient Information to Verify" and explain honestly in uncertaintyNote.`,
      `   - Extract actual correctStatements made by the candidate.`,
      `   - For EVERY genuinely incorrect statement, provide: exact quote from the candidate answer, whatIsWrong, correctExplanation, and a short correctedExample.`,
      `   - List misconceptions, missingTechnicalDetails, and unsupportedAssumptions where applicable (use empty arrays when none exist — never fabricate filler).`,
      `   - For coding/algorithmic answers (where code or pseudo-code is present), set codingAnalysis.applicable = true and evaluate logicalCorrectness, edgeCases, complexity, and codeQuality. Otherwise set codingAnalysis.applicable = false with short N/A notes.`,
      ``,
      `3. SPECIFIC WEAKNESS DETECTION:`,
      `   Flag genuine issues found in THIS answer (vague explanations, incorrect terminology, incomplete answer, lack of practical examples, incorrect technical concepts, unstructured reasoning, irrelevant info, repetitive explanation, missing details, unsupported claims).`,
      `   Every flag MUST contain: type, problem (exactly what went wrong), evidence (verbatim sentence/excerpt or absence), impact (why this weakens the answer in a real interview), improvement (specific actionable fix), severity ("High" | "Medium" | "Low").`,
      `   NEVER write generic advice like "Improve communication skills" without citing exact evidence and how to fix it.`,
      ``,
      `4. AI ANSWER IMPROVEMENT:`,
      `   - whatWasMissing: concrete concepts/details omitted from the candidate's answer.`,
      `   - idealAnswer: a technically accurate, well-structured, concise answer appropriate for a ${experienceLevel} ${role} candidate (prioritize clarity, correctness, and relevance over unnecessary length).`,
      `   - answeringTips: 3-4 sharp tactical tips.`,
      `   - keywordsToRemember: 4-8 essential terms/concepts.`,
      `   - practicalExample: 1 concrete real-world example or mini code snippet relevant to the question.`,
      `   - followUpQuestion: 1 realistic follow-up question probing the weakest gap.`,
      ``,
      `5. ADAPTIVE NEXT STEP: recommend next difficulty ("Easy" | "Medium" | "Hard") and boolean shouldFollowUp (true if the answer was incomplete/partially correct/revealed a misconception worth probing).`,
    ].join('\n');

    try {
      const interaction = await createWithRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          system_instruction:
            'You are a rigorous senior hiring panel evaluator and technical verifier. Every score, quote, correctness verdict, and weakness MUST be grounded directly in the submitted response text. Never hallucinate mistakes, never flatter wrong answers, and always explicitly note uncertainty when a claim cannot be verified.',
          generation_config: {
            thinking_level: 'medium',
          },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                summary: { type: 'string' },
                competencies: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string', enum: [...VALID_COMPETENCIES] },
                      score: { type: 'integer' },
                      weight: { type: 'integer' },
                      justification: { type: 'string' },
                      evidence: { type: 'string' },
                    },
                    required: ['name', 'score', 'weight', 'justification', 'evidence'],
                  },
                },
                technicalVerification: {
                  type: 'object',
                  properties: {
                    verdict: {
                      type: 'string',
                      enum: ['Correct', 'Partially Correct', 'Incorrect', 'Insufficient Information to Verify'],
                    },
                    summary: { type: 'string' },
                    uncertaintyNote: { type: 'string' },
                    correctStatements: { type: 'array', items: { type: 'string' } },
                    incorrectStatements: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          quote: { type: 'string' },
                          whatIsWrong: { type: 'string' },
                          correctExplanation: { type: 'string' },
                          correctedExample: { type: 'string' },
                        },
                        required: ['quote', 'whatIsWrong', 'correctExplanation', 'correctedExample'],
                      },
                    },
                    misconceptions: { type: 'array', items: { type: 'string' } },
                    missingTechnicalDetails: { type: 'array', items: { type: 'string' } },
                    unsupportedAssumptions: { type: 'array', items: { type: 'string' } },
                    codingAnalysis: {
                      type: 'object',
                      properties: {
                        applicable: { type: 'boolean' },
                        logicalCorrectness: { type: 'string' },
                        edgeCases: { type: 'string' },
                        complexity: { type: 'string' },
                        codeQuality: { type: 'string' },
                      },
                      required: ['applicable', 'logicalCorrectness', 'edgeCases', 'complexity', 'codeQuality'],
                    },
                  },
                  required: [
                    'verdict',
                    'summary',
                    'uncertaintyNote',
                    'correctStatements',
                    'incorrectStatements',
                    'misconceptions',
                    'missingTechnicalDetails',
                    'unsupportedAssumptions',
                    'codingAnalysis',
                  ],
                },
                weaknesses: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      type: { type: 'string' },
                      problem: { type: 'string' },
                      evidence: { type: 'string' },
                      impact: { type: 'string' },
                      improvement: { type: 'string' },
                      severity: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                    },
                    required: ['type', 'problem', 'evidence', 'impact', 'improvement', 'severity'],
                  },
                },
                strengths: { type: 'array', items: { type: 'string' } },
                improvement: {
                  type: 'object',
                  properties: {
                    whatWasMissing: { type: 'array', items: { type: 'string' } },
                    idealAnswer: { type: 'string' },
                    answeringTips: { type: 'array', items: { type: 'string' } },
                    keywordsToRemember: { type: 'array', items: { type: 'string' } },
                    practicalExample: { type: 'string' },
                    followUpQuestion: { type: 'string' },
                  },
                  required: [
                    'whatWasMissing',
                    'idealAnswer',
                    'answeringTips',
                    'keywordsToRemember',
                    'practicalExample',
                    'followUpQuestion',
                  ],
                },
                recommendedNextDifficulty: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
                shouldFollowUp: { type: 'boolean' },
              },
              required: [
                'summary',
                'competencies',
                'technicalVerification',
                'weaknesses',
                'strengths',
                'improvement',
                'recommendedNextDifficulty',
                'shouldFollowUp',
              ],
            },
          },
        }),
      );

      const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
      if (!parsed) {
        res.status(502).json({ error: 'Gemini returned an unreadable evaluation. Please try submitting again.' });
        return;
      }

      const rawComps = Array.isArray(parsed.competencies) ? parsed.competencies : [];
      const sanitizedComps = rawComps
        .map((c) => {
          const item = c as Record<string, unknown>;
          const score = clampScore(item.score);
          const rawWeight = typeof item.weight === 'number' && Number.isFinite(item.weight) ? Math.max(5, Math.round(item.weight)) : 20;
          return {
            name: cleanStr(item.name, 60),
            score,
            weight: rawWeight,
            label: performanceLabelFor(score),
            justification: cleanStr(item.justification, 380),
            evidence: cleanStr(item.evidence, 360),
          };
        })
        .filter((c) => c.name)
        .slice(0, 6);

      // Normalize weights to sum to exactly 100 and compute weighted overall score mathematically on server
      const totalWeight = sanitizedComps.reduce((sum, c) => sum + c.weight, 0) || 1;
      const normalizedComps = sanitizedComps.map((c, idx) => {
        const w =
          idx === sanitizedComps.length - 1
            ? Math.max(1, 100 - sanitizedComps.slice(0, -1).reduce((s, p) => s + Math.round((p.weight / totalWeight) * 100), 0))
            : Math.round((c.weight / totalWeight) * 100);
        return { ...c, weight: w };
      });

      const weightedSum = normalizedComps.reduce((sum, c) => sum + c.score * c.weight, 0);
      const computedOverall = normalizedComps.length > 0 ? Math.round(weightedSum / 100) : 0;

      const tv = (parsed.technicalVerification ?? {}) as Record<string, unknown>;
      const rawVerdict = cleanStr(tv.verdict, 60);
      const verdict = VALID_CORRECTNESS.has(rawVerdict) ? rawVerdict : 'Insufficient Information to Verify';

      // Guardrail: prevent high overall score when technically incorrect
      const overallScore = verdict === 'Incorrect' ? Math.min(computedOverall, 55) : computedOverall;

      const incorrectStatements = Array.isArray(tv.incorrectStatements)
        ? tv.incorrectStatements
            .map((s) => {
              const obj = s as Record<string, unknown>;
              return {
                quote: cleanStr(obj.quote, 360),
                whatIsWrong: cleanStr(obj.whatIsWrong, 400),
                correctExplanation: cleanStr(obj.correctExplanation, 500),
                correctedExample: cleanStr(obj.correctedExample, 400),
              };
            })
            .filter((s) => s.whatIsWrong)
            .slice(0, 8)
        : [];

      const ca = (tv.codingAnalysis ?? {}) as Record<string, unknown>;
      const weaknesses = Array.isArray(parsed.weaknesses)
        ? parsed.weaknesses
            .map((w) => {
              const obj = w as Record<string, unknown>;
              const sev = cleanStr(obj.severity, 16);
              return {
                type: cleanStr(obj.type, 80) || 'Conceptual Gap',
                problem: cleanStr(obj.problem, 320),
                evidence: cleanStr(obj.evidence, 320),
                impact: cleanStr(obj.impact, 320),
                improvement: cleanStr(obj.improvement, 360),
                severity: sev === 'High' || sev === 'Low' ? sev : 'Medium',
              };
            })
            .filter((w) => w.problem)
            .slice(0, 8)
        : [];

      const imp = (parsed.improvement ?? {}) as Record<string, unknown>;
      const nextDiff = cleanStr(parsed.recommendedNextDifficulty, 20);

      res.json({
        overallScore,
        performanceLabel: performanceLabelFor(overallScore),
        summary: cleanStr(parsed.summary, 520),
        competencies: normalizedComps,
        technicalVerification: {
          verdict,
          summary: cleanStr(tv.summary, 500),
          uncertaintyNote: cleanStr(tv.uncertaintyNote, 360),
          correctStatements: cleanStrList(tv.correctStatements, 8, 280),
          incorrectStatements,
          misconceptions: cleanStrList(tv.misconceptions, 6, 260),
          missingTechnicalDetails: cleanStrList(tv.missingTechnicalDetails, 8, 260),
          unsupportedAssumptions: cleanStrList(tv.unsupportedAssumptions, 6, 260),
          codingAnalysis: {
            applicable: Boolean(ca.applicable),
            logicalCorrectness: cleanStr(ca.logicalCorrectness, 360),
            edgeCases: cleanStr(ca.edgeCases, 360),
            complexity: cleanStr(ca.complexity, 240),
            codeQuality: cleanStr(ca.codeQuality, 320),
          },
        },
        weaknesses,
        strengths: cleanStrList(parsed.strengths, 6, 260),
        improvement: {
          whatYouSaid: answer,
          whatWasMissing: cleanStrList(imp.whatWasMissing, 8, 260),
          idealAnswer: cleanStr(imp.idealAnswer, 2600),
          answeringTips: cleanStrList(imp.answeringTips, 6, 240),
          keywordsToRemember: cleanStrList(imp.keywordsToRemember, 10, 60),
          practicalExample: cleanStr(imp.practicalExample, 900),
          followUpQuestion: cleanStr(imp.followUpQuestion, 360),
        },
        recommendedNextDifficulty: nextDiff === 'Easy' || nextDiff === 'Hard' ? nextDiff : 'Medium',
        shouldFollowUp: Boolean(parsed.shouldFollowUp),
        evaluatedAt: new Date().toISOString(),
      });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Final Interview Report Generator
  app.post('/api/interview/final-report', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const role = cleanStr(body.role, 120);
    const mode = cleanStr(body.mode, 40);
    const experienceLevel = cleanStr(body.experienceLevel, 40);
    const overallScore = clampScore(body.overallScore);
    const rawTurns = Array.isArray(body.turns) ? body.turns.slice(0, 12) : [];

    if (rawTurns.length === 0) {
      res.status(400).json({ error: 'At least one answered question is required to generate a report.' });
      return;
    }

    const turnDigest = rawTurns
      .map((t, i) => {
        const turn = t as Record<string, unknown>;
        return [
          `Turn ${i + 1} [${cleanStr(turn.topic, 80)} | Score: ${clampScore(turn.score)}/100 | Tech: ${cleanStr(turn.verdict, 40)}]`,
          `Question: ${cleanStr(turn.question, 400)}`,
          `Weaknesses: ${cleanStrList(turn.weaknesses, 4, 180).join('; ') || 'None flagged'}`,
          `Incorrect Claims: ${cleanStrList(turn.mistakes, 4, 200).join('; ') || 'None'}`,
          `Strengths: ${cleanStrList(turn.strengths, 3, 160).join('; ') || 'None noted'}`,
        ].join('\n');
      })
      .join('\n\n');

    const prompt = [
      `Generate a comprehensive final hiring readiness report for this completed ${mode} interview.`,
      `Role: ${role} | Experience Level: ${experienceLevel} | Overall Score: ${overallScore}/100`,
      ``,
      `Evaluated Turns:`,
      turnDigest,
      ``,
      `Requirements:`,
      `- readinessLevel: strictly one of "Interview Ready" (>=82 with solid tech accuracy), "Nearly Ready" (68-81), "Developing" (50-67), "Needs Focused Prep" (<50).`,
      `- readinessExplanation: clear, evidence-backed 2-3 sentence justification referencing actual turn performance.`,
      `- executiveSummary: crisp synthesis of the candidate's overall performance.`,
      `- strongestAreas, weakestAreas, keyMistakes, suggestedTopics, recommendedPracticeQuestions: grounded directly in the evaluated turns above.`,
      `- preparationPlan: 3 concrete phases (e.g., Days 1–3 Foundations, Days 4–7 Applied Drills, Days 8–10 Mock Execution) with 2-4 specific actions each.`,
    ].join('\n');

    try {
      const interaction = await createWithRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          system_instruction:
            'You are a candid engineering hiring committee chair delivering an actionable, evidence-based interview debrief report.',
          generation_config: {
            thinking_level: 'medium',
          },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                readinessLevel: {
                  type: 'string',
                  enum: ['Interview Ready', 'Nearly Ready', 'Developing', 'Needs Focused Prep'],
                },
                readinessExplanation: { type: 'string' },
                executiveSummary: { type: 'string' },
                strongestAreas: { type: 'array', items: { type: 'string' } },
                weakestAreas: { type: 'array', items: { type: 'string' } },
                keyMistakes: { type: 'array', items: { type: 'string' } },
                suggestedTopics: { type: 'array', items: { type: 'string' } },
                recommendedPracticeQuestions: { type: 'array', items: { type: 'string' } },
                preparationPlan: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      phase: { type: 'string' },
                      focus: { type: 'string' },
                      actions: { type: 'array', items: { type: 'string' } },
                    },
                    required: ['phase', 'focus', 'actions'],
                  },
                },
              },
              required: [
                'readinessLevel',
                'readinessExplanation',
                'executiveSummary',
                'strongestAreas',
                'weakestAreas',
                'keyMistakes',
                'suggestedTopics',
                'recommendedPracticeQuestions',
                'preparationPlan',
              ],
            },
          },
        }),
      );

      const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
      if (!parsed) {
        res.status(502).json({ error: 'Could not generate the final report. Please try again.' });
        return;
      }

      const validLevels = new Set(['Interview Ready', 'Nearly Ready', 'Developing', 'Needs Focused Prep']);
      const rawPlan = Array.isArray(parsed.preparationPlan) ? parsed.preparationPlan : [];

      res.json({
        readinessLevel: validLevels.has(String(parsed.readinessLevel)) ? parsed.readinessLevel : 'Developing',
        readinessExplanation: cleanStr(parsed.readinessExplanation, 600),
        executiveSummary: cleanStr(parsed.executiveSummary, 700),
        strongestAreas: cleanStrList(parsed.strongestAreas, 6, 220),
        weakestAreas: cleanStrList(parsed.weakestAreas, 6, 220),
        keyMistakes: cleanStrList(parsed.keyMistakes, 8, 280),
        suggestedTopics: cleanStrList(parsed.suggestedTopics, 8, 160),
        recommendedPracticeQuestions: cleanStrList(parsed.recommendedPracticeQuestions, 6, 300),
        preparationPlan: rawPlan
          .map((p) => {
            const obj = p as Record<string, unknown>;
            return {
              phase: cleanStr(obj.phase, 80),
              focus: cleanStr(obj.focus, 180),
              actions: cleanStrList(obj.actions, 5, 220),
            };
          })
          .filter((p) => p.phase)
          .slice(0, 4),
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Personalized Learning Plan Generator
  app.post('/api/learning/generate-plan', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const role = cleanStr(body.role, 120);
    const experienceLevel = cleanStr(body.experienceLevel, 40) || 'Intermediate';
    const weakTopics = cleanStrList(body.weakTopics, 10, 140);
    const weakCompetencies = cleanStrList(body.weakCompetencies, 6, 80);
    const mistakes = cleanStrList(body.mistakes, 10, 260);
    const technologies = cleanStrList(body.technologies, 16, 60);

    const prompt = [
      `Create a personalized, targeted study and practice plan for a ${experienceLevel} ${role} candidate.`,
      `Known Technologies: ${technologies.join(', ') || 'General'}`,
      `Weak Competencies Observed: ${weakCompetencies.join(', ') || 'Needs initial baseline'}`,
      `Topics Needing Work: ${weakTopics.join(', ') || role + ' core fundamentals'}`,
      `Specific Technical Mistakes/Gaps: ${mistakes.join(' | ') || 'None logged yet'}`,
      ``,
      `Return exactly 4 prioritized learning modules directly addressing the gaps above.`,
      `For each module include:`,
      `- topic: specific actionable skill (e.g., "SQL JOINs, GROUP BY & Query Optimization" instead of vague "Databases").`,
      `- category: concise category name.`,
      `- priority: "High", "Medium", or "Low".`,
      `- reason: why this matters based on the candidate's actual mistakes/gaps.`,
      `- explanation: crisp, plain-English core concept refresher (3-5 sentences).`,
      `- exercises: exactly 3 progressively harder exercises labeled "Foundational", "Applied", and "Interview-Ready".`,
      `- practiceQuestions: 3 realistic interview questions targeting this exact topic.`,
    ].join('\n');

    try {
      const interaction = await createWithRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          system_instruction:
            'You are a practical technical mentor designing targeted, progressively harder practice plans rooted in a candidate’s real evaluation gaps.',
          generation_config: {
            thinking_level: 'low',
          },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                modules: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      topic: { type: 'string' },
                      category: { type: 'string' },
                      priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                      reason: { type: 'string' },
                      explanation: { type: 'string' },
                      exercises: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            level: { type: 'string', enum: ['Foundational', 'Applied', 'Interview-Ready'] },
                            prompt: { type: 'string' },
                            goal: { type: 'string' },
                          },
                          required: ['level', 'prompt', 'goal'],
                        },
                      },
                      practiceQuestions: { type: 'array', items: { type: 'string' } },
                    },
                    required: ['topic', 'category', 'priority', 'reason', 'explanation', 'exercises', 'practiceQuestions'],
                  },
                },
              },
              required: ['modules'],
            },
          },
        }),
      );

      const parsed = safeParseJson<{ modules?: Array<Record<string, unknown>> }>(interaction.output_text);
      const rawModules = Array.isArray(parsed?.modules) ? parsed.modules : [];
      if (rawModules.length === 0) {
        res.status(502).json({ error: 'Could not generate a study plan. Please try again.' });
        return;
      }

      const modules = rawModules.slice(0, 6).map((m) => {
        const prio = cleanStr(m.priority, 16);
        const rawEx = Array.isArray(m.exercises) ? m.exercises : [];
        return {
          topic: cleanStr(m.topic, 130),
          category: cleanStr(m.category, 70) || 'Core Skill',
          priority: prio === 'High' || prio === 'Low' ? prio : 'Medium',
          reason: cleanStr(m.reason, 550),
          explanation: cleanStr(m.explanation, 1500),
          exercises: rawEx
            .map((e) => {
              const ex = e as Record<string, unknown>;
              const lvl = cleanStr(ex.level, 30);
              return {
                level: lvl === 'Applied' || lvl === 'Interview-Ready' ? lvl : 'Foundational',
                prompt: cleanStr(ex.prompt, 400),
                goal: cleanStr(ex.goal, 240),
              };
            })
            .filter((e) => e.prompt)
            .slice(0, 4),
          practiceQuestions: cleanStrList(m.practiceQuestions, 5, 280),
        };
      });

      res.json({ modules });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Context-Aware AI Interview Mentor Chat
  app.post('/api/mentor/chat', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const message = cleanStr(body.message, 4000);
    const contextSummary = cleanStr(body.contextSummary, 6000);
    const recentChat = Array.isArray(body.history) ? body.history.slice(-12) : [];

    if (!message) {
      res.status(400).json({ error: 'Please enter a message for the AI Mentor.' });
      return;
    }

    const chatTranscript = recentChat
      .map((entry) => {
        const e = entry as Record<string, unknown>;
        const speaker = e.role === 'assistant' ? 'Mentor' : 'Candidate';
        return `${speaker}: ${cleanStr(e.content, 1600)}`;
      })
      .join('\n');

    const prompt = [
      `CANDIDATE CONTEXT & INTERVIEW HISTORY:`,
      contextSummary || 'No interviews completed yet. Coach the candidate toward their target role.',
      ``,
      chatTranscript ? `RECENT CONVERSATION:\n${chatTranscript}\n` : '',
      `CURRENT CANDIDATE QUESTION:`,
      message,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const interaction = await createWithRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          system_instruction:
            'You are the candidate’s personal AI Interview Mentor inside INTERVIEWIQ. Use their actual interview scores, evaluation mistakes, and target role directly in your answers. Be clear, direct, technically accurate, structured with clean concise paragraphs or bullet points, and never use empty flattery or generic boilerplate.',
          generation_config: {
            thinking_level: 'low',
          },
          store: false,
        }),
      );

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Mentor returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply: reply.slice(0, 9500) });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`INTERVIEWIQ server running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
