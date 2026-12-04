import type { CvData } from '@/lib/cv/schema';
import {
  JOB_EXPIRY_DAYS,
  type ExtractedCvProfile,
  type JobCvSource,
  type RawExternalJob,
  type ScoredJobCandidate,
  type WorkScope,
} from './types';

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

interface CountryConfig {
  code: string;
  names: string[];
  cities: string[];
}

const COUNTRIES: CountryConfig[] = [
  {
    code: 'pk',
    names: ['pakistan', 'pk'],
    cities: ['lahore', 'karachi', 'islamabad', 'rawalpindi', 'faisalabad', 'multan', 'peshawar', 'quetta', 'sialkot', 'gujranwala'],
  },
  {
    code: 'ae',
    names: ['uae', 'united arab emirates', 'emirates'],
    cities: ['dubai', 'abu dhabi', 'sharjah', 'ajman'],
  },
  {
    code: 'sa',
    names: ['saudi arabia', 'saudi', 'ksa'],
    cities: ['riyadh', 'jeddah', 'dammam', 'khobar', 'mecca', 'medina'],
  },
  {
    code: 'gb',
    names: ['uk', 'united kingdom', 'england', 'britain', 'great britain', 'scotland', 'wales'],
    cities: ['london', 'manchester', 'birmingham', 'leeds', 'bristol', 'edinburgh', 'glasgow', 'liverpool'],
  },
  {
    code: 'us',
    names: ['usa', 'united states', 'us', 'america'],
    cities: ['new york', 'nyc', 'san francisco', 'california', 'los angeles', 'chicago', 'seattle', 'austin', 'texas', 'boston', 'miami', 'atlanta', 'denver'],
  },
  {
    code: 'ca',
    names: ['canada'],
    cities: ['toronto', 'vancouver', 'montreal', 'ottawa', 'calgary', 'edmonton'],
  },
  {
    code: 'de',
    names: ['germany', 'deutschland'],
    cities: ['berlin', 'munich', 'frankfurt', 'hamburg', 'cologne', 'stuttgart'],
  },
  {
    code: 'in',
    names: ['india'],
    cities: ['bangalore', 'bengaluru', 'mumbai', 'delhi', 'new delhi', 'hyderabad', 'pune', 'chennai', 'noida', 'gurgaon'],
  },
  {
    code: 'au',
    names: ['australia'],
    cities: ['sydney', 'melbourne', 'brisbane', 'perth', 'adelaide'],
  },
  {
    code: 'nl',
    names: ['netherlands', 'holland'],
    cities: ['amsterdam', 'rotterdam', 'utrecht', 'eindhoven'],
  },
  {
    code: 'fr',
    names: ['france'],
    cities: ['paris', 'lyon', 'marseille', 'toulouse'],
  },
  {
    code: 'sg',
    names: ['singapore'],
    cities: ['singapore'],
  },
];

function tokenizeText(input: string): string[] {
  return (input || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function detectCountryAndCityTokens(locationStr: string): {
  cityTokens: string[];
  countryTokens: string[];
  matchedCountryCodes: Set<string>;
} {
  const lower = (locationStr || '').toLowerCase();
  const rawTokens = tokenizeText(locationStr).filter(
    (t) => t !== 'remote' && t !== 'worldwide' && t !== 'anywhere' && t !== 'global'
  );

  const citySet = new Set<string>();
  const countrySet = new Set<string>();
  const matchedCountryCodes = new Set<string>();

  for (const cfg of COUNTRIES) {
    const matchedName = cfg.names.some((n) => new RegExp(`\\b${n.replace(/\s+/g, '\\s+')}\\b`, 'i').test(lower));
    const matchedCity = cfg.cities.some((c) => new RegExp(`\\b${c.replace(/\s+/g, '\\s+')}\\b`, 'i').test(lower));
    if (matchedName || matchedCity) {
      matchedCountryCodes.add(cfg.code);
      for (const n of cfg.names) countrySet.add(n);
      for (const c of cfg.cities) countrySet.add(c);
      if (matchedCity) {
        for (const c of cfg.cities) {
          if (new RegExp(`\\b${c.replace(/\s+/g, '\\s+')}\\b`, 'i').test(lower)) {
            citySet.add(c);
          }
        }
      }
    }
  }

  for (const tok of rawTokens) {
    const isCountryName = COUNTRIES.some((c) => c.names.includes(tok));
    if (!isCountryName) {
      citySet.add(tok);
    }
    countrySet.add(tok);
  }

  return {
    cityTokens: Array.from(citySet),
    countryTokens: Array.from(countrySet),
    matchedCountryCodes,
  };
}

function detectExplicitOtherCountryRestriction(
  jobLoc: string,
  userCountryCodes: Set<string>
): boolean {
  const lower = (jobLoc || '').toLowerCase();
  // Pure worldwide / anywhere has no restriction
  if (
    lower === 'remote' ||
    lower === 'anywhere' ||
    lower === 'worldwide' ||
    lower.includes('worldwide') ||
    lower.includes('anywhere')
  ) {
    return false;
  }

  for (const cfg of COUNTRIES) {
    const mentionsCountry =
      cfg.names.some((n) => new RegExp(`\\b${n}\\b`, 'i').test(lower)) ||
      cfg.cities.some((c) => new RegExp(`\\b${c}\\b`, 'i').test(lower));
    if (mentionsCountry && !userCountryCodes.has(cfg.code)) {
      return true;
    }
  }

  // Regional restrictions like "Europe Only", "EMEA", "North America", "LATAM"
  if (
    (/\beurope\b|\bemea\b|\beu only\b/i.test(lower) &&
      !userCountryCodes.has('gb') &&
      !userCountryCodes.has('de') &&
      !userCountryCodes.has('nl') &&
      !userCountryCodes.has('fr')) ||
    (/\bnorth america\b|\bus only\b|\bu\.s\. only\b/i.test(lower) &&
      !userCountryCodes.has('us') &&
      !userCountryCodes.has('ca'))
  ) {
    return true;
  }

  return false;
}

export function resolveCountryCodeFromLocation(location: string): string | null {
  const { matchedCountryCodes } = detectCountryAndCityTokens(location);
  const first = Array.from(matchedCountryCodes)[0];
  return first || null;
}

export function extractCvJobProfile(
  cvId: string,
  cvTitle: string,
  data: Partial<CvData> | Record<string, any> | null | undefined,
  overrides?: {
    cvSource?: JobCvSource;
    preferredLocation?: string | null;
    preferredRole?: string | null;
    remoteOnly?: boolean;
    workScope?: WorkScope;
    openToRelocate?: boolean;
    openToRemote?: boolean;
    minMatchScore?: number;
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
    'Professional';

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
        if (typeof item === 'string') {
          addSkill(item);
        } else if (item?.name) {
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

  if (skillSet.size < 5 && basics.summary) {
    for (const tok of tokenizeText(String(basics.summary)).slice(0, 15)) {
      addSkill(tok);
    }
  }

  const skills = Array.from(skillSet.values()).slice(0, 25);
  const { cityTokens, countryTokens } = detectCountryAndCityTokens(detectedLocation);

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

  const workScope: WorkScope = overrides?.workScope || 'national';
  const openToRelocate = Boolean(overrides?.openToRelocate);
  const openToRemote = overrides?.openToRemote !== undefined ? Boolean(overrides.openToRemote) : true;
  const minMatchScore = Math.min(95, Math.max(40, Number(overrides?.minMatchScore ?? 60)));

  return {
    cvId,
    cvTitle: cvTitle || 'Untitled CV',
    cvSource: overrides?.cvSource || 'library',
    role: detectedRole,
    location: detectedLocation,
    locationTokens: Array.from(new Set([...cityTokens, ...countryTokens])),
    cityTokens,
    countryTokens,
    skills,
    keywords: Array.from(keywordSet),
    searchQuery: searchTerms.join(' ') || detectedRole,
    remotePreferred:
      Boolean(overrides?.remoteOnly) ||
      (workScope === 'international' && openToRemote) ||
      detectedLocation.toLowerCase().includes('remote') ||
      detectedLocation.toLowerCase().includes('worldwide'),
    workScope,
    openToRelocate,
    openToRemote,
    minMatchScore,
  };
}

export function scoreJobsForProfile(
  rawJobs: RawExternalJob[],
  profile: ExtractedCvProfile,
  remoteOnly: boolean
): ScoredJobCandidate[] {
  const roleTokens = tokenizeText(profile.role);
  const scored: ScoredJobCandidate[] = [];
  const seenKeys = new Set<string>();
  const nowMs = Date.now();
  const maxAgeMs = JOB_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
  const { matchedCountryCodes: userCountryCodes } = detectCountryAndCityTokens(profile.location);

  for (const job of rawJobs) {
    // 1. Strict 7-day expiry gate
    if (nowMs - job.postedAt.getTime() > maxAgeMs) {
      continue;
    }

    const titleLower = job.title.toLowerCase();
    const locLower = job.location.toLowerCase();
    const jobIsPureRemote =
      job.isRemote || /\b(remote|anywhere|worldwide|work from home|wfh)\b/i.test(locLower);

    if (remoteOnly && !jobIsPureRemote) {
      continue;
    }

    const cityMatched = profile.cityTokens.some((ct) =>
      new RegExp(`\\b${ct.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(locLower)
    );
    const countryMatched = profile.countryTokens.some((ct) =>
      new RegExp(`\\b${ct.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(locLower)
    );
    const foreignRestricted = detectExplicitOtherCountryRestriction(job.location, userCountryCodes);
    const isTrulyGlobalRemote =
      jobIsPureRemote && !foreignRestricted && (locLower.includes('worldwide') || locLower.includes('anywhere') || locLower === 'remote');

    // 2. Work Scope + Remote/Relocate Gating (prevents 90 irrelevant remote spam jobs)
    const hasSpecificLocation = profile.cityTokens.length > 0 || profile.countryTokens.length > 0;
    if (profile.workScope === 'local') {
      if (hasSpecificLocation) {
        const allowViaLocal = cityMatched || (profile.cityTokens.length === 0 && countryMatched);
        const allowViaRemote = profile.openToRemote && jobIsPureRemote && !foreignRestricted && (countryMatched || isTrulyGlobalRemote);
        if (!allowViaLocal && !allowViaRemote) {
          continue;
        }
      }
    } else if (profile.workScope === 'national') {
      if (hasSpecificLocation) {
        const allowViaNational = countryMatched || cityMatched;
        const allowViaRemote = profile.openToRemote && jobIsPureRemote && !foreignRestricted;
        if (!allowViaNational && !allowViaRemote) {
          continue;
        }
      }
    } else if (profile.workScope === 'international') {
      if (!profile.openToRemote && !profile.openToRelocate && hasSpecificLocation) {
        if (!countryMatched && !cityMatched) continue;
      } else if (profile.openToRemote && !profile.openToRelocate) {
        if (!jobIsPureRemote && !countryMatched && !cityMatched) continue;
      }
    }

    const tagsLower = job.tags.map((t) => t.toLowerCase());
    const haystack = `${titleLower} ${job.company.toLowerCase()} ${tagsLower.join(' ')} ${job.description.toLowerCase()}`;

    // 3. Skills match (up to 50 points)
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
        : 20;

    // 4. Role / Headline similarity (up to 25 points)
    let roleMatches = 0;
    for (const rt of roleTokens) {
      if (titleLower.includes(rt) || tagsLower.some((t) => t.includes(rt))) {
        roleMatches += 1;
      }
    }
    const roleScore =
      roleTokens.length > 0
        ? Math.min(25, Math.round((roleMatches / Math.min(roleTokens.length, 3)) * 25))
        : 10;

    // Must have real topical overlap with either target role or skills
    if (roleMatches === 0 && matchedSkills.length === 0) {
      continue;
    }

    // 5. Location / Scope match (up to 15 points)
    let locationMatchedLabel = '';
    let locationScore = 4;
    if (cityMatched) {
      locationScore = 15;
      locationMatchedLabel = `Local match`;
    } else if (countryMatched) {
      locationScore = profile.workScope === 'local' ? 10 : 15;
      locationMatchedLabel = `Matches ${profile.location}`;
    } else if (jobIsPureRemote && !foreignRestricted) {
      locationScore = profile.remotePreferred ? 14 : 11;
      locationMatchedLabel = 'Remote-friendly';
    } else if (profile.workScope === 'international' && profile.openToRelocate) {
      locationScore = 9;
      locationMatchedLabel = 'International / Relocate';
    }

    // 6. Freshness boost (up to 10 points, strictly <= 7d)
    const ageDays = Math.max(0, (nowMs - job.postedAt.getTime()) / (1000 * 60 * 60 * 24));
    const freshnessScore = ageDays <= 1.5 ? 10 : ageDays <= 4 ? 8 : 5;

    const totalScore = Math.min(99, Math.max(10, skillScore + roleScore + locationScore + freshnessScore));

    // Reject below user's minimum match threshold (e.g. 60%, 70%, etc.)
    if (totalScore < profile.minMatchScore) {
      continue;
    }

    // Deduplicate identical role + company across boards
    const dedupKey = `${titleLower.replace(/[^a-z0-9]/g, '').slice(0, 40)}::${job.company
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 25)}`;
    if (seenKeys.has(dedupKey)) {
      continue;
    }
    seenKeys.add(dedupKey);

    const reasonParts: string[] = [];
    if (roleMatches > 0) reasonParts.push('Matches role');
    if (matchedSkills.length > 0) {
      reasonParts.push(
        `${matchedSkills.length} skill${matchedSkills.length > 1 ? 's' : ''} (${matchedSkills.slice(0, 3).join(', ')})`
      );
    }
    if (locationMatchedLabel) reasonParts.push(locationMatchedLabel);

    scored.push({
      ...job,
      matchScore: totalScore,
      matchedSkills: matchedSkills.slice(0, 12),
      matchReason: reasonParts.join(' · ') || 'Matches CV profile',
    });
  }

  return scored.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return b.postedAt.getTime() - a.postedAt.getTime();
  });
}
