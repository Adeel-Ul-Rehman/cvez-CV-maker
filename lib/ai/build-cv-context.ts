import { getTemplate } from '@/templates/registry';
import type { CvContext } from '@/lib/schemas/ai';

export interface BuildCvContextInput {
  basics?: {
    fullName?: string | null;
    headline?: string | null;
    title?: string | null;
    summary?: string | null;
  } | null;
  sections?: any[] | null;
  templateKey?: string | null;
}

/**
 * Builds a complete, sanitized CvContext payload from the user's active CV
 * data + chosen template metadata so all AI features generate tailored,
 * template-aware suggestions.
 */
export function buildCvContext({
  basics,
  sections,
  templateKey,
}: BuildCvContextInput): CvContext {
  const safeSections = Array.isArray(sections) ? sections : [];
  const tpl = templateKey ? getTemplate(templateKey) : undefined;

  const findSectionItems = (type: string) =>
    safeSections.find((s) => s?.type === type)?.items || [];

  const experienceItems = findSectionItems('experience');
  const educationItems = findSectionItems('education');
  const skillItems = findSectionItems('skills');
  const strengthItems = findSectionItems('strengths');
  const certItems = findSectionItems('certifications');
  const projectItems = findSectionItems('projects');
  const interestItems = findSectionItems('interests');

  const headline = (basics?.headline || basics?.title || '').trim();

  return {
    fullName: basics?.fullName?.trim() || undefined,
    headline: headline || undefined,
    summary: basics?.summary?.trim() || undefined,
    templateKey: templateKey || undefined,
    templateName: tpl?.name || undefined,
    templateCategory: tpl?.category || undefined,
    experiences: experienceItems
      .filter((e: any) => e && (e.role || e.company || e.description))
      .slice(0, 10)
      .map((e: any) => ({
        role: e.role || '',
        company: e.company || '',
        description: e.description || '',
        startDate: e.startDate || '',
        endDate: e.current ? 'Present' : e.endDate || '',
      })),
    education: educationItems
      .filter((ed: any) => ed && (ed.degree || ed.institution || ed.field))
      .slice(0, 6)
      .map((ed: any) => ({
        degree: ed.degree || '',
        institution: ed.institution || '',
        field: ed.field || '',
        graduationDate: ed.endDate || ed.startDate || '',
      })),
    skills: skillItems
      .map((s: any) => (typeof s === 'string' ? s : [s?.name, s?.description].filter(Boolean).join(': ')))
      .filter(Boolean)
      .slice(0, 40),
    strengths: strengthItems
      .map((st: any) => st?.title || st?.name || '')
      .filter(Boolean)
      .slice(0, 20),
    certifications: certItems
      .map((c: any) => c?.name || c?.title || '')
      .filter(Boolean)
      .slice(0, 20),
    projects: projectItems
      .filter((p: any) => p && (p.name || p.description))
      .slice(0, 8)
      .map((p: any) => ({
        name: p.name || '',
        description: p.description || '',
      })),
    interests: interestItems
      .map((it: any) => (typeof it === 'string' ? it : it?.name || ''))
      .filter(Boolean)
      .slice(0, 20),
  };
}

