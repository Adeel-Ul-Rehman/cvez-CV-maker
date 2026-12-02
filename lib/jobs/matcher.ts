import type { CvData } from '@/lib/cv/schema';
import type { ExtractedCvProfile, RawExternalJob, ScoredJobCandidate } from './types';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'have', 'are',
  'was', 'were', 'will', 'can', 'using', 'into', 'over', 'more', 'all', 'also',
  'work', 'working', 'team', 'years', 'year', 'experience', 'resume', 'cv',
  'built', 'managed', 'developed', 'created', 'designed', 'led', 'based',
  'strong', 'good', 'excellent', 'professional', 'senior', 'junior', 'lead',
]);

const GENERIC_CV_TITLES = new Set([
  'my cv', 'untitled cv', 'new cv', 'resume', 'my resume', 'curriculum vitae',
]);

const LOCATION_ALIASES: Record<string, string[]> = {
  uk: ['united kingdom', 'england', 'london', 'manchester', 'birmingham'],
  'united kingdom': ['uk', 'london', 'england'],
  usa: ['united states', 'us', 'new york', 'san francisco', 'california', 'texas'],
  us: ['united states', 'usa'],
  'united states': ['usa', 'us'],
  uae: ['united arab emirates', 'dubai', 'abu dhabi'],
  pakistan: ['lahore', 'karachi', 'islamabad', 'rawalpindi', 'faisalabad', 'multan'],
  india: ['bangalore', 'bengaluru', 'mumbai', 'delhi', 'hyderabad', 'pune'],
  canada: ['toronto', 'vancouver', 'montreal', 'ottawa'],
  germany: ['berlin', 'munich', 'frankfurt', 'hamburg', 'deutschland'],
};

function tokenizeText(input: string): string[] {
  return (input || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export function extractCvJobProfile(
  cvId: string,
  cvTitle: string,
  data: Partial<CvData> | Record<string, any> | null | undefined,
  overrides?: {
    preferredLocation?: string | null;
    preferredRole?: string | null;
    remoteOnly?: boolean;
  }
): ExtractedCvProfile {
  const basics = (data?.basics || {}) as Record<string, any>;
  const sections = Array.isArray(data?.sections) ? (data!.sections as any[]) : [];

  const experienceSection = sections.find((s) => s?.type === 'experience' && Array.isArray(s.items));
  const latestExp = experienceSection?.items?.[0] || null;

  const cleanCvTitle =
    cvTitle && !GENERIC_CV_TITLES.has(cvTitle.trim().toLowerCase()) ? cvTitle.trim() : '';

  const detectedRole =
    overrides?.preferredRole?.trim() ||
    String(basics.headline || '').trim() ||
    String(basics.title || '').trim() ||
    String(latestExp?.role || '').trim() ||
    cleanCvTitle ||
    'Software & Digital Professional';

  const detectedLocation =
    overrides?.preferredLocation?.trim() ||
    String(basics.location || '').trim() ||
    String(latestExp?.location || '').trim() ||
    'Remote / Worldwide';

  const skillSet = new Map<string, string>();
  const addSkill = (raw: string) => {
    const clean = (raw || '').trim();
    if (clean.length < 2 || clean.length > 40) return;
    const key = clean.toLowerCase();
    if (!skillSet.has(key)) skillSet.set(key, clean);
  };

  for (const sec of sections) {
    if (!sec || sec.visible === false || !Array.isArray(sec.items)) continue;
    if (sec.type === 'skills') {
      for (const item of sec.items) {
        if (item?.name) {
          addSkill(item.name);
        }
      }
    } else if (sec.type === 'experience' || sec.type === 'projects') {
      for (const item of sec.items.slice(0, 4)) {
        const text = `${item?.role || ''} ${item?.name || ''} ${item?.description || ''}`;
        for (const tok of tokenizeText(text).slice(0, 12)) {
          if (tok.length >= 3 && skillSet.size < 30) {
            addSkill(tok);
          }
        }
      }
    } else if (sec.type === 'education') {
      for (const item of sec.items.slice(0, 2)) {
        for (const tok of tokenizeText(`${item?.degree || ''} ${item?.field || ''}`)) {
          if (tok.length >= 3 && skillSet.size < 30) {
            addSkill(tok);
          }
        }
      }
    }
  }

  // Fallback extract from summary if few explicit skills were entered
  if (skillSet.size < 5 && basics.summary) {
    for (const tok of tokenizeText(String(basics.summary)).slice(0, 15)) {
      addSkill(tok);
    }
  }

  const skills = Array.from(skillSet.values()).slice(0, 25);

  // Location tokens + country/region aliases
  const rawLocTokens = tokenizeText(detectedLocation);
  const locTokenSet = new Set<string>(rawLocTokens);
  for (const tok of rawLocTokens) {
    const aliases = LOCATION_ALIASES[tok];
    if (aliases) {
      for (const a of aliases) locTokenSet.add(a);
    }
  }

  const keywordSet = new Set<string>([
    ...tokenizeText(detectedRole),
    ...skills.flatMap((s) => [s.toLowerCase(), ...tokenizeText(s)]),
  ]);

  const roleMainTerms = tokenizeText(detectedRole).slice(0, 3);
  const topSkillTerms = skills
    .filter((s) => s.length <= 24)
    .slice(0, 2)
    .map((s) => s.toLowerCase());
  const searchTerms = Array.from(new Set([...roleMainTerms, ...topSkillTerms])).slice(0, 4);

  return {
    cvId,
    cvTitle: cvTitle || 'Untitled CV',
    role: detectedRole,
    location: detectedLocation,
    locationTokens: Array.from(locTokenSet),
    skills,
    keywords: Array.from(keywordSet),
    searchQuery: searchTerms.join(' ') || detectedRole,
    remotePreferred:
      Boolean(overrides?.remoteOnly) ||
      detectedLocation.toLowerCase().includes('remote') ||
      detectedLocation.toLowerCase().includes('worldwide'),
  };
}

export function scoreJobsForProfile(
  rawJobs: RawExternalJob[],
  profile: ExtractedCvProfile,
  remoteOnly: boolean
): ScoredJobCandidate[] {
  const roleTokens = tokenizeText(profile.role);
  const scored: ScoredJobCandidate[] = [];
  const nowMs = Date.now();

  for (const job of rawJobs) {
    if (remoteOnly && !job.isRemote && !job.location.toLowerCase().includes('remote')) {
      continue;
    }

    const titleLower = job.title.toLowerCase();
    const locLower = job.location.toLowerCase();
    const tagsLower = job.tags.map((t) => t.toLowerCase());
    const haystack = `${titleLower} ${job.company.toLowerCase()} ${tagsLower.join(' ')} ${job.description.toLowerCase()}`;

    // 1. Skills match (up to 50 points)
    const matchedSkills: string[] = [];
    for (const skill of profile.skills) {
      const sLower = skill.toLowerCase();
      if (sLower.length < 2) continue;
      const inTags = tagsLower.some((t) => t === sLower || t.includes(sLower));
      const inText =
        sLower.length <= 3
          ? new RegExp(`(^|[^a-z0-9])${sLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i').test(
              haystack
            )
          : haystack.includes(sLower);
      if (inTags || inText) {
        matchedSkills.push(skill);
      }
    }

    const skillScore =
      profile.skills.length > 0
        ? Math.min(50, Math.round((matchedSkills.length / Math.min(profile.skills.length, 6)) * 50))
        : 22;

    // 2. Role / Headline similarity (up to 25 points)
    let roleMatches = 0;
    for (const rt of roleTokens) {
      if (titleLower.includes(rt) || tagsLower.some((t) => t.includes(rt))) {
        roleMatches += 1;
      }
    }
    const roleScore =
      roleTokens.length > 0
        ? Math.min(25, Math.round((roleMatches / Math.min(roleTokens.length, 3)) * 25))
        : 12;

    // 3. Location / Remote match (up to 15 points)
    let locationMatchedLabel = '';
    let locationScore = 4; // worldwide fallback
    const exactLocMatch = profile.locationTokens.some(
      (lt) => lt !== 'remote' && lt !== 'worldwide' && locLower.includes(lt)
    );
    if (exactLocMatch) {
      locationScore = 15;
      locationMatchedLabel = `Matches ${profile.location}`;
    } else if (job.isRemote || locLower.includes('remote') || locLower.includes('anywhere') || locLower.includes('worldwide')) {
      locationScore = profile.remotePreferred ? 15 : 12;
      locationMatchedLabel = 'Remote-friendly';
    }

    // 4. Freshness boost (up to 10 points)
    const ageDays = Math.max(0, (nowMs - job.postedAt.getTime()) / (1000 * 60 * 60 * 24));
    const freshnessScore = ageDays <= 2 ? 10 : ageDays <= 7 ? 7 : ageDays <= 14 ? 4 : 1;

    const totalScore = Math.min(99, Math.max(10, skillScore + roleScore + locationScore + freshnessScore));

    // Drop very low-relevance noise unless few skills were provided on CV
    if (profile.skills.length >= 2 && totalScore < 28 && roleMatches === 0 && matchedSkills.length === 0) {
      continue;
    }

    const reasonParts: string[] = [];
    if (roleMatches > 0) reasonParts.push(`Matches target role`);
    if (matchedSkills.length > 0) {
      reasonParts.push(
        `${matchedSkills.length} matching skill${matchedSkills.length > 1 ? 's' : ''} (${matchedSkills.slice(0, 4).join(', ')})`
      );
    }
    if (locationMatchedLabel) reasonParts.push(locationMatchedLabel);

    scored.push({
      ...job,
      matchScore: totalScore,
      matchedSkills: matchedSkills.slice(0, 12),
      matchReason: reasonParts.length > 0 ? reasonParts.join(' · ') : `Relevant to your CV profile`,
    });
  }

  return scored
    .sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return b.postedAt.getTime() - a.postedAt.getTime();
    })
    .slice(0, 35);
}

