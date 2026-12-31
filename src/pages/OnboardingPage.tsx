import { useState } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import {
  INTERVIEW_DOMAINS,
  POPULAR_ROLES,
  type DifficultyLevel,
  type ExperienceLevel,
  type UserProfile,
} from '../types';

interface OnboardingPageProps {
  initialProfile: UserProfile | null;
  defaultName: string;
  defaultEmail: string;
  onSave: (profile: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}

const EXPERIENCE_LEVELS: Array<{ value: ExperienceLevel; desc: string }> = [
  { value: 'Beginner', desc: 'Student, fresher, or transitioning into the field.' },
  { value: 'Intermediate', desc: 'Strong fundamentals with internship or project experience.' },
  { value: 'Advanced', desc: 'Deep production, system design, or specialization experience.' },
];

const SUGGESTED_TECHS = [
  'Python', 'Java', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL',
  'PostgreSQL', 'MongoDB', 'AWS', 'Docker', 'Kubernetes', 'Machine Learning',
  'PyTorch', 'Data Structures', 'System Design', 'Spring Boot', 'Git', 'REST APIs',
];

export function OnboardingPage({
  initialProfile,
  defaultName,
  defaultEmail,
  onSave,
}: OnboardingPageProps) {
  const isCustomInitial =
    initialProfile?.targetRole &&
    !(POPULAR_ROLES as readonly string[]).includes(initialProfile.targetRole);

  const [name, setName] = useState(initialProfile?.name || defaultName || '');
  const [education, setEducation] = useState(initialProfile?.education || '');
  const [academicYear, setAcademicYear] = useState(initialProfile?.academicYear || 'Final Year / Graduating');
  const [selectedRole, setSelectedRole] = useState(
    isCustomInitial ? '__custom__' : initialProfile?.targetRole || POPULAR_ROLES[0],
  );
  const [customRole, setCustomRole] = useState(isCustomInitial ? initialProfile?.targetRole || '' : '');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    initialProfile?.experienceLevel || 'Beginner',
  );
  const [preferredDomain, setPreferredDomain] = useState(
    initialProfile?.preferredDomain || INTERVIEW_DOMAINS[0],
  );
  const [technologies, setTechnologies] = useState<string[]>(
    initialProfile?.technologies?.length ? initialProfile.technologies : ['SQL', 'Data Structures'],
  );
  const [techInput, setTechInput] = useState('');
  const [difficultyPreference, setDifficultyPreference] = useState<DifficultyLevel>(
    initialProfile?.difficultyPreference || 'Adaptive',
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const addTech = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    if (technologies.some((t) => t.toLowerCase() === clean.toLowerCase())) return;
    if (technologies.length >= 25) return;
    setTechnologies((prev) => [...prev, clean]);
    setTechInput('');
  };

  const removeTech = (value: string) => {
    setTechnologies((prev) => prev.filter((t) => t !== value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const finalRole = selectedRole === '__custom__' ? customRole.trim() : selectedRole;
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!education.trim()) {
      setError('Please enter your education or degree.');
      return;
    }
    if (!finalRole) {
      setError('Please select or enter a target job role.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        email: defaultEmail || initialProfile?.email || 'candidate@interviewiq.app',
        name: name.trim(),
        education: education.trim(),
        academicYear: academicYear.trim(),
        targetRole: finalRole,
        experienceLevel,
        preferredDomain,
        technologies,
        difficultyPreference,
        onboardingComplete: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#0D5C46] mb-2">
          {initialProfile?.onboardingComplete ? 'Profile Settings' : 'Step 1 of 2 · Candidate Onboarding'}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#111827]">
          {initialProfile?.onboardingComplete
            ? 'Update your candidate profile'
            : 'Personalize your interview coach'}
        </h1>
        <p className="text-sm text-[#4B5563] mt-2">
          Questions, difficulty calibration, ideal answers, and study plans adapt directly to this profile.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-5">
          <h2 className="text-base font-semibold text-[#111827]">Background</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#4B5563] block mb-1.5">Candidate Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="e.g., Meghna Mishra"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#4B5563] block mb-1.5">Current Academic Year</span>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] focus:border-[#0D5C46] focus:outline-none"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="Final Year / Graduating">Final Year / Graduating</option>
                <option value="Postgraduate / Master's">Postgraduate / Master&apos;s</option>
                <option value="Recent Graduate">Recent Graduate</option>
                <option value="Working Professional">Working Professional</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#4B5563] block mb-1.5">Education &amp; Degree</span>
            <input
              type="text"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              maxLength={160}
              placeholder="e.g., B.Tech in Computer Science & Engineering"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
            />
          </label>
        </section>

        <section className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-5">
          <h2 className="text-base font-semibold text-[#111827]">Target Job Role</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {POPULAR_ROLES.map((role) => {
              const active = selectedRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={`px-3.5 py-2.5 rounded-lg text-left text-sm font-medium border transition-colors ${
                    active
                      ? 'bg-[#ECF5F1] border-[#0D5C46] text-[#0A4837]'
                      : 'bg-[#FAF9F5] border-[#E2DFD5] text-[#374151] hover:border-[#B5B0A2]'
                  }`}
                >
                  {role}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedRole('__custom__')}
              className={`px-3.5 py-2.5 rounded-lg text-left text-sm font-medium border transition-colors ${
                selectedRole === '__custom__'
                  ? 'bg-[#ECF5F1] border-[#0D5C46] text-[#0A4837]'
                  : 'bg-[#FAF9F5] border-dashed border-[#C7C3B7] text-[#4B5563] hover:border-[#0D5C46]'
              }`}
            >
              + Custom Role
            </button>
          </div>

          {selectedRole === '__custom__' && (
            <label className="block">
              <span className="text-xs font-medium text-[#4B5563] block mb-1.5">Specify Custom Role</span>
              <input
                type="text"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                maxLength={120}
                placeholder="e.g., Site Reliability Engineer, Embedded Systems Engineer"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
              />
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <label className="block">
              <span className="text-xs font-medium text-[#4B5563] block mb-1.5">Preferred Interview Domain</span>
              <select
                value={preferredDomain}
                onChange={(e) => setPreferredDomain(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] focus:border-[#0D5C46] focus:outline-none"
              >
                {INTERVIEW_DOMAINS.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#4B5563] block mb-1.5">Default Difficulty Preference</span>
              <select
                value={difficultyPreference}
                onChange={(e) => setDifficultyPreference(e.target.value as DifficultyLevel)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] focus:border-[#0D5C46] focus:outline-none"
              >
                <option value="Adaptive">Adaptive (adjusts to your answers)</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </label>
          </div>
        </section>

        <section className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-4">
          <h2 className="text-base font-semibold text-[#111827]">Experience Level</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {EXPERIENCE_LEVELS.map((lvl) => {
              const active = experienceLevel === lvl.value;
              return (
                <button
                  key={lvl.value}
                  type="button"
                  onClick={() => setExperienceLevel(lvl.value)}
                  className={`p-4 rounded-lg text-left border transition-colors ${
                    active
                      ? 'bg-[#ECF5F1] border-[#0D5C46] text-[#111827]'
                      : 'bg-[#FAF9F5] border-[#E2DFD5] text-[#374151] hover:border-[#B5B0A2]'
                  }`}
                >
                  <p className="text-sm font-semibold">{lvl.value}</p>
                  <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">{lvl.desc}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="p-6 rounded-xl bg-white border border-[#E2DFD5] space-y-4">
          <h2 className="text-base font-semibold text-[#111827]">Languages &amp; Technologies Known</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTech(techInput);
                }
              }}
              placeholder="Add a language, framework, or tool (press Enter)"
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D4CFC3] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => addTech(techInput)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#EFEDE6] hover:bg-[#E2DFD5] border border-[#D4CFC3] text-sm font-medium text-[#111827] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>

          {technologies.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {technologies.map((tech) => (
                <span
                  key={tech}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#ECF5F1] border border-[#B7DCD0] text-xs font-medium text-[#0A4837]"
                >
                  {tech}
                  <button
                    type="button"
                    onClick={() => removeTech(tech)}
                    aria-label={`Remove ${tech}`}
                    className="text-[#0D5C46]/70 hover:text-[#0A4837]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="pt-2">
            <p className="text-xs text-[#6B7280] mb-2">Quick add:</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_TECHS.filter((t) => !technologies.includes(t))
                .slice(0, 12)
                .map((tech) => (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => addTech(tech)}
                    className="px-2.5 py-1 rounded-md bg-[#FAF9F5] border border-[#E2DFD5] hover:border-[#0D5C46] text-xs text-[#4B5563] hover:text-[#111827] transition-colors"
                  >
                    + {tech}
                  </button>
                ))}
            </div>
          </div>
        </section>

        {error && (
          <p className="text-sm text-[#BE123C]" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-4 pb-8">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] disabled:opacity-60 text-sm font-semibold text-white transition-colors"
          >
            {saving ? 'Saving Profile...' : initialProfile?.onboardingComplete ? 'Save Changes' : 'Save & Configure Interview'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
