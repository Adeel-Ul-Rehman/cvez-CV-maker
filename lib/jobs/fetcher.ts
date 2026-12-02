import { env } from '@/lib/env';
import { isSafeExternalUrl, stripUnsafeHtmlToText } from '@/lib/security';
import type { ExtractedCvProfile, RawExternalJob } from './types';

const FETCH_TIMEOUT_MS = 6500;

async function fetchJsonWithTimeout(url: string, headers: Record<string, string> = {}): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CVez-JobMatcher/1.0 (+https://cvez.app)',
        ...headers,
      },
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseDateSafe(raw: unknown): Date {
  if (typeof raw === 'number') {
    const ms = raw > 1e12 ? raw : raw * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }
  if (typeof raw === 'string' && raw.trim()) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

async function fetchRemotive(query: string): Promise<RawExternalJob[]> {
  const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=20`;
  const data = await fetchJsonWithTimeout(url);
  let jobs: any[] = Array.isArray(data?.jobs) ? data.jobs : [];

  // Fallback to general latest Remotive feed if narrow search returned nothing
  if (jobs.length === 0) {
    const fallbackData = await fetchJsonWithTimeout('https://remotive.com/api/remote-jobs?limit=25');
    jobs = Array.isArray(fallbackData?.jobs) ? fallbackData.jobs : [];
  }

  const out: RawExternalJob[] = [];
  for (const item of jobs.slice(0, 25)) {
    const applyUrl = isSafeExternalUrl(item?.url);
    if (!applyUrl || !item?.title) continue;
    const location = String(item.candidate_required_location || 'Remote / Worldwide').trim();
    out.push({
      externalId: `remotive:${String(item.id)}`,
      source: 'remotive',
      title: String(item.title).slice(0, 160),
      company: String(item.company_name || 'Company').slice(0, 120),
      location: location || 'Remote / Worldwide',
      isRemote: true,
      jobType: item.job_type ? String(item.job_type).replace(/_/g, ' ') : 'Full-time',
      salary: item.salary ? String(item.salary).slice(0, 80) : null,
      description: stripUnsafeHtmlToText(item.description || ''),
      applyUrl,
      companyLogo: isSafeExternalUrl(item.company_logo_url || item.company_logo),
      tags: Array.isArray(item.tags) ? item.tags.map((t: any) => String(t)).slice(0, 10) : [],
      postedAt: parseDateSafe(item.publication_date),
    });
  }
  return out;
}

async function fetchArbeitnow(): Promise<RawExternalJob[]> {
  const data = await fetchJsonWithTimeout('https://www.arbeitnow.com/api/job-board-api');
  const jobs: any[] = Array.isArray(data?.data) ? data.data : [];

  const out: RawExternalJob[] = [];
  for (const item of jobs.slice(0, 35)) {
    const applyUrl = isSafeExternalUrl(item?.url);
    if (!applyUrl || !item?.title) continue;
    out.push({
      externalId: `arbeitnow:${String(item.slug || item.url)}`,
      source: 'arbeitnow',
      title: String(item.title).slice(0, 160),
      company: String(item.company_name || 'Company').slice(0, 120),
      location: String(item.location || (item.remote ? 'Remote' : 'Europe')).slice(0, 120),
      isRemote: Boolean(item.remote),
      jobType: Array.isArray(item.job_types) && item.job_types[0] ? String(item.job_types[0]) : 'Full-time',
      salary: null,
      description: stripUnsafeHtmlToText(item.description || ''),
      applyUrl,
      companyLogo: null,
      tags: Array.isArray(item.tags) ? item.tags.map((t: any) => String(t)).slice(0, 10) : [],
      postedAt: parseDateSafe(item.created_at),
    });
  }
  return out;
}

async function fetchRemoteOk(): Promise<RawExternalJob[]> {
  const data = await fetchJsonWithTimeout('https://remoteok.com/api');
  if (!Array.isArray(data)) return [];

  const out: RawExternalJob[] = [];
  // Index 0 on RemoteOK is API metadata/legal notice
  for (const item of data.slice(1, 35)) {
    const applyUrl = isSafeExternalUrl(item?.apply_url || item?.url);
    if (!applyUrl || !item?.position) continue;
    const minSal = item.salary_min ? Number(item.salary_min) : 0;
    const maxSal = item.salary_max ? Number(item.salary_max) : 0;
    const salary =
      minSal > 0 && maxSal > 0
        ? `$${minSal.toLocaleString()} - $${maxSal.toLocaleString()}`
        : minSal > 0
          ? `From $${minSal.toLocaleString()}`
          : null;

    out.push({
      externalId: `remoteok:${String(item.id || item.slug || applyUrl)}`,
      source: 'remoteok',
      title: String(item.position).slice(0, 160),
      company: String(item.company || 'Company').slice(0, 120),
      location: String(item.location || 'Remote / Worldwide').slice(0, 120),
      isRemote: true,
      jobType: 'Remote',
      salary,
      description: stripUnsafeHtmlToText(item.description || ''),
      applyUrl,
      companyLogo: isSafeExternalUrl(item.company_logo || item.logo),
      tags: Array.isArray(item.tags) ? item.tags.map((t: any) => String(t)).slice(0, 10) : [],
      postedAt: parseDateSafe(item.date || item.epoch),
    });
  }
  return out;
}

async function fetchTheMuse(): Promise<RawExternalJob[]> {
  const data = await fetchJsonWithTimeout('https://www.themuse.com/api/public/jobs?page=1');
  const results: any[] = Array.isArray(data?.results) ? data.results : [];

  const out: RawExternalJob[] = [];
  for (const item of results.slice(0, 25)) {
    const applyUrl = isSafeExternalUrl(item?.refs?.landing_page);
    if (!applyUrl || !item?.name) continue;
    const locs = Array.isArray(item.locations) ? item.locations.map((l: any) => l?.name).filter(Boolean) : [];
    const locText = locs.join(', ') || 'Flexible / Multiple Locations';
    const isRemote = locText.toLowerCase().includes('remote') || locText.toLowerCase().includes('flexible');
    const categories = Array.isArray(item.categories) ? item.categories.map((c: any) => c?.name).filter(Boolean) : [];
    const levels = Array.isArray(item.levels) ? item.levels.map((lv: any) => lv?.name).filter(Boolean) : [];

    out.push({
      externalId: `themuse:${String(item.id)}`,
      source: 'themuse',
      title: String(item.name).slice(0, 160),
      company: String(item.company?.name || 'Company').slice(0, 120),
      location: locText.slice(0, 120),
      isRemote,
      jobType: levels[0] ? String(levels[0]) : 'Full-time',
      salary: null,
      description: stripUnsafeHtmlToText(item.contents || ''),
      applyUrl,
      companyLogo: null,
      tags: [...categories, ...levels].slice(0, 10),
      postedAt: parseDateSafe(item.publication_date),
    });
  }
  return out;
}

function resolveJSearchCountry(location: string): string | null {
  const l = (location || '').toLowerCase();
  if (l.includes('pakistan') || l.includes('lahore') || l.includes('karachi') || l.includes('islamabad')) return 'pk';
  if (l.includes('uae') || l.includes('dubai') || l.includes('abu dhabi')) return 'ae';
  if (l.includes('saudi') || l.includes('riyadh') || l.includes('jeddah')) return 'sa';
  if (l.includes('uk') || l.includes('united kingdom') || l.includes('london') || l.includes('manchester')) return 'gb';
  if (l.includes('usa') || l.includes('united states') || l.includes('new york') || l.includes('california') || l.includes('chicago')) return 'us';
  if (l.includes('canada') || l.includes('toronto') || l.includes('vancouver')) return 'ca';
  if (l.includes('germany') || l.includes('berlin') || l.includes('munich')) return 'de';
  if (l.includes('australia') || l.includes('sydney') || l.includes('melbourne')) return 'au';
  if (l.includes('india') || l.includes('bangalore') || l.includes('mumbai') || l.includes('delhi')) return 'in';
  return null;
}

async function fetchJSearchOptional(profile: ExtractedCvProfile): Promise<RawExternalJob[]> {
  const apiKey = env.RAPIDAPI_KEY;
  if (!apiKey) return [];

  const query = `${profile.role} ${profile.remotePreferred ? 'remote' : profile.location}`.trim();
  const country = profile.remotePreferred ? null : resolveJSearchCountry(profile.location);
  const countryParam = country ? `&country=${encodeURIComponent(country)}` : '';
  const url = `https://jsearch.p.rapidapi.com/search-v2?query=${encodeURIComponent(query)}&num_pages=1&date_posted=week${countryParam}`;
  const data = await fetchJsonWithTimeout(url, {
    'x-rapidapi-key': apiKey,
    'x-rapidapi-host': 'jsearch.p.rapidapi.com',
  });

  const rows: any[] = Array.isArray(data?.data?.jobs)
    ? data.data.jobs
    : Array.isArray(data?.data)
      ? data.data
      : [];
  const out: RawExternalJob[] = [];
  for (const item of rows.slice(0, 20)) {
    const applyUrl = isSafeExternalUrl(item?.job_apply_link || item?.job_google_link);
    if (!applyUrl || !item?.job_title) continue;
    const locParts = [item.job_city, item.job_state, item.job_country].filter(Boolean);
    const formattedLoc = item.job_location || locParts.join(', ');
    const location = item.job_is_remote
      ? formattedLoc
        ? `Remote (${formattedLoc})`
        : 'Remote'
      : formattedLoc || profile.location;
    const salary =
      item.job_salary_string
        ? String(item.job_salary_string).slice(0, 80)
        : item.job_min_salary && item.job_max_salary
          ? `${item.job_salary_currency || '$'}${item.job_min_salary}-${item.job_max_salary} / ${item.job_salary_period || 'yr'}`
          : null;

    out.push({
      externalId: `jsearch:${String(item.job_id)}`,
      source: 'jsearch',
      title: String(item.job_title).slice(0, 160),
      company: String(item.employer_name || 'Company').slice(0, 120),
      location: String(location).slice(0, 120),
      isRemote: Boolean(item.job_is_remote),
      jobType: item.job_employment_type ? String(item.job_employment_type) : 'Full-time',
      salary,
      description: stripUnsafeHtmlToText(item.job_description || ''),
      applyUrl,
      companyLogo: isSafeExternalUrl(item.employer_logo),
      tags: Array.isArray(item.job_required_skills)
        ? item.job_required_skills.map((s: any) => String(s)).slice(0, 10)
        : [],
      postedAt: parseDateSafe(item.job_posted_at_datetime_utc || item.job_posted_at_timestamp),
    });
  }
  return out;
}

function resolveAdzunaCountry(location: string): string {
  const l = location.toLowerCase();
  if (l.includes('uk') || l.includes('united kingdom') || l.includes('london') || l.includes('manchester')) return 'gb';
  if (l.includes('canada') || l.includes('toronto') || l.includes('vancouver')) return 'ca';
  if (l.includes('germany') || l.includes('berlin') || l.includes('munich')) return 'de';
  if (l.includes('australia') || l.includes('sydney') || l.includes('melbourne')) return 'au';
  if (l.includes('india') || l.includes('bangalore') || l.includes('mumbai') || l.includes('delhi')) return 'in';
  if (l.includes('france') || l.includes('paris')) return 'fr';
  if (l.includes('netherlands') || l.includes('amsterdam')) return 'nl';
  if (l.includes('singapore')) return 'sg';
  return 'us';
}

async function fetchAdzunaOptional(profile: ExtractedCvProfile): Promise<RawExternalJob[]> {
  const appId = env.ADZUNA_APP_ID;
  const appKey = env.ADZUNA_APP_KEY;
  if (!appId || !appKey) return [];

  const country = resolveAdzunaCountry(profile.location);
  const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${encodeURIComponent(
    appId
  )}&app_key=${encodeURIComponent(appKey)}&results_per_page=20&what=${encodeURIComponent(profile.searchQuery)}`;

  const data = await fetchJsonWithTimeout(url);
  const results: any[] = Array.isArray(data?.results) ? data.results : [];

  const out: RawExternalJob[] = [];
  for (const item of results.slice(0, 20)) {
    const applyUrl = isSafeExternalUrl(item?.redirect_url);
    if (!applyUrl || !item?.title) continue;
    const salary =
      item.salary_min && item.salary_max
        ? `${Math.round(Number(item.salary_min)).toLocaleString()} - ${Math.round(Number(item.salary_max)).toLocaleString()}`
        : null;
    const loc = String(item.location?.display_name || profile.location);

    out.push({
      externalId: `adzuna:${country}:${String(item.id)}`,
      source: 'adzuna',
      title: String(item.title).slice(0, 160),
      company: String(item.company?.display_name || 'Company').slice(0, 120),
      location: loc.slice(0, 120),
      isRemote: loc.toLowerCase().includes('remote'),
      jobType: item.contract_time ? String(item.contract_time).replace(/_/g, ' ') : 'Full-time',
      salary,
      description: stripUnsafeHtmlToText(item.description || ''),
      applyUrl,
      companyLogo: null,
      tags: item.category?.label ? [String(item.category.label)] : [],
      postedAt: parseDateSafe(item.created),
    });
  }
  return out;
}

/**
 * Fetches live jobs from hybrid zero-key public APIs + optional keyed local job APIs in parallel.
 */
export async function fetchJobsForProfile(profile: ExtractedCvProfile): Promise<RawExternalJob[]> {
  const settled = await Promise.allSettled([
    fetchRemotive(profile.searchQuery),
    fetchArbeitnow(),
    fetchRemoteOk(),
    fetchTheMuse(),
    fetchJSearchOptional(profile),
    fetchAdzunaOptional(profile),
  ]);

  const seen = new Set<string>();
  const combined: RawExternalJob[] = [];

  for (const res of settled) {
    if (res.status !== 'fulfilled' || !Array.isArray(res.value)) continue;
    for (const job of res.value) {
      if (seen.has(job.externalId)) continue;
      seen.add(job.externalId);
      combined.push(job);
    }
  }

  return combined;
}

