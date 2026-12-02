export type PresetDomainKey =
  | 'general'
  | 'tech'
  | 'business'
  | 'healthcare'
  | 'creative'
  | 'operations';

export const PRESET_DOMAINS: { key: PresetDomainKey; label: string }[] = [
  { key: 'general', label: 'General' },
  { key: 'tech', label: 'Tech & Data' },
  { key: 'business', label: 'Business' },
  { key: 'healthcare', label: 'Healthcare' },
  { key: 'creative', label: 'Creative' },
  { key: 'operations', label: 'Trades & Ops' },
];

export const DOMAIN_SKILLS_PRESETS: Record<PresetDomainKey, { name: string; description?: string }[]> = {
  general: [
    { name: 'Project Coordination' },
    { name: 'Client Communication' },
    { name: 'Microsoft Office & Excel' },
    { name: 'Problem Solving' },
    { name: 'Team Leadership' },
    { name: 'Time Management' },
  ],
  tech: [
    { name: 'Frontend', description: 'React, Next.js, TypeScript, Tailwind CSS' },
    { name: 'Backend & APIs', description: 'Node.js, Python, PostgreSQL, REST' },
    { name: 'Cloud & DevOps', description: 'Docker, Git, CI/CD, AWS / Vercel' },
    { name: 'TypeScript' },
    { name: 'SQL & Databases' },
    { name: 'System Design' },
  ],
  business: [
    { name: 'Financial Modeling & Budgeting' },
    { name: 'Strategic Planning' },
    { name: 'CRM & Pipeline Management', description: 'HubSpot, Salesforce, Reporting' },
    { name: 'Stakeholder Management' },
    { name: 'Market Research & KPI Analysis' },
    { name: 'Negotiation & B2B Sales' },
  ],
  healthcare: [
    { name: 'Patient Assessment & Care' },
    { name: 'Electronic Health Records (EHR)' },
    { name: 'Clinical Documentation & HIPAA' },
    { name: 'Care Plan Coordination' },
    { name: 'Infection Control & Safety' },
    { name: 'Medication Administration' },
  ],
  creative: [
    { name: 'UI/UX Design', description: 'Figma, Wireframing, Design Systems' },
    { name: 'Brand Identity & Typography' },
    { name: 'Content Strategy & Copywriting' },
    { name: 'Adobe Creative Suite' },
    { name: 'Motion & Video Editing' },
    { name: 'User Research & Prototyping' },
  ],
  operations: [
    { name: 'Supply Chain & Inventory Control' },
    { name: 'Quality Assurance & Safety (OSHA)' },
    { name: 'Scheduling & Dispatch' },
    { name: 'Vendor & Fleet Coordination' },
    { name: 'Equipment Maintenance' },
    { name: 'Process Improvement (Lean)' },
  ],
};

export const DOMAIN_INTERESTS_PRESETS: Record<PresetDomainKey, string[]> = {
  general: [
    'Community Volunteering',
    'Public Speaking & Mentoring',
    'Reading Non-Fiction',
    'Marathon Running & Fitness',
    'Travel & Cultural Exchange',
    'Photography',
  ],
  tech: [
    'Open Source Contributing',
    'Applied AI & Automation',
    'Technical Blogging',
    'Hackathons & Prototyping',
    'Chess & Strategy Games',
    'Smart Home Tinkering',
  ],
  business: [
    'Startup Mentoring',
    'Behavioral Economics',
    'Industry Networking Panels',
    'Podcasts on Leadership',
    'Golf & Endurance Cycling',
    'Financial Literacy Workshops',
  ],
  healthcare: [
    'Medical Outreach Camps',
    'Health Education Volunteering',
    'Mindfulness & Wellness',
    'Medical Ethics Reading',
    'Community First Aid Training',
    'Outdoor Trail Running',
  ],
  creative: [
    'Editorial Illustration',
    'Documentary Cinema',
    'Analog & Street Photography',
    'Museum & Exhibition Curation',
    'Typography Sketchbooks',
    'Acoustic Music',
  ],
  operations: [
    'Habitat / Community Building',
    'Woodworking & Restoration',
    'Logistics & Efficiency Puzzles',
    'Youth Sports Coaching',
    'Automotive Restoration',
    'Hiking & Orienteering',
  ],
};

export const DOMAIN_STRENGTHS_PRESETS: Record<PresetDomainKey, { title: string; description: string }[]> = {
  general: [
    {
      title: 'Cross-Functional Collaboration',
      description: 'Aligns diverse teams around clear milestones and delivers consistent results under tight deadlines.',
    },
    {
      title: 'Clear & Empathetic Communication',
      description: 'Translates complex requirements into practical action plans for clients, peers, and leadership.',
    },
  ],
  tech: [
    {
      title: 'End-to-End Product Ownership',
      description: 'Takes features cleanly from architecture and API design through testing, deployment, and monitoring.',
    },
    {
      title: 'Performance & Reliability Focus',
      description: 'Eliminates bottlenecks and strengthens validation to keep user-facing applications fast and secure.',
    },
  ],
  business: [
    {
      title: 'Data-Driven Decision Making',
      description: 'Turns revenue metrics, funnel conversion, and customer feedback into repeatable growth initiatives.',
    },
    {
      title: 'Executive Stakeholder Alignment',
      description: 'Builds trust with leadership and external partners through structured reporting and negotiation.',
    },
  ],
  healthcare: [
    {
      title: 'Compassionate Patient Advocacy',
      description: 'Maintains calm precision during high-acuity situations while keeping families clearly informed.',
    },
    {
      title: 'Clinical Safety & Compliance',
      description: 'Consistently adheres to documentation standards, infection control, and quality protocols.',
    },
  ],
  creative: [
    {
      title: 'User-First Visual Storytelling',
      description: 'Balances aesthetic craft with usability testing so designs feel intuitive across mobile and desktop.',
    },
    {
      title: 'Rapid Concept-to-Ship Execution',
      description: 'Moves swiftly from rough sketches and wireframes to polished design systems.',
    },
  ],
  operations: [
    {
      title: 'Zero-Incident Safety Discipline',
      description: 'Proactively spots hazards, maintains equipment readiness, and enforces compliant workflows.',
    },
    {
      title: 'Workflow & Cost Optimization',
      description: 'Streamlines handoffs, reduces waste, and keeps schedules on track under shifting demand.',
    },
  ],
};

export const CUSTOM_SECTION_SUGGESTIONS = [
  'Volunteering & Community',
  'Publications & Research',
  'Leadership & Activities',
  'Honors & Scholarships',
  'Conferences & Talks',
  'Patents & Inventions',
];

export function detectDomainFromHeadline(text?: string | null): PresetDomainKey {
  const s = (text || '').toLowerCase();
  if (!s) return 'general';
  if (/(software|developer|engineer|data|ai|ml|cloud|devops|qa|cyber|it|programmer|tech)/.test(s)) {
    return 'tech';
  }
  if (/(nurse|doctor|physician|medical|clinical|pharma|therapist|health|dental|care)/.test(s)) {
    return 'healthcare';
  }
  if (/(design|ui|ux|artist|creative|writer|editor|video|photographer|brand|architect)/.test(s)) {
    return 'creative';
  }
  if (/(finance|accountant|sales|marketing|manager|consultant|hr|business|analyst|product|executive)/.test(s)) {
    return 'business';
  }
  if (/(logistics|warehouse|operations|technician|mechanic|electrician|driver|chef|hospitality|construction)/.test(s)) {
    return 'operations';
  }
  return 'general';
}

/**
 * Splits comma, semicolon, or newline separated entries cleanly, trimming
 * leading bullet characters and removing duplicates/blanks.
 */
export function parseMultiEntryInput(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  const parts = raw
    .split(/[,;\n]+/)
    .map((p) => p.trim().replace(/^[•\-*▪▸]\s*/, '').trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const item of parts) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }
  return unique;
}

export function linesFromDescription(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split('\n')
    .map((l) => l.trim().replace(/^[•\-*▪▸]\s*/, ''))
    .filter(Boolean);
}

export function bulletsToDescription(lines: string[], withBulletPrefix = true): string {
  const cleaned = lines.map((l) => l.trim().replace(/^[•\-*▪▸]\s*/, '')).filter(Boolean);
  if (cleaned.length === 0) return '';
  return withBulletPrefix ? cleaned.map((l) => `• ${l}`).join('\n') : cleaned.join(' ');
}

export function cleanFormattingText(raw: string): string {
  if (!raw || !raw.trim()) return '';
  const hasBulletIntent = raw.includes('\n') || /^[•\-*▪▸]/.test(raw.trim());
  const lines = raw
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((line) => {
      const stripped = line.replace(/^[•\-*▪▸]+\s*/, '').trim();
      if (!stripped) return '';
      const capitalized = stripped.charAt(0).toUpperCase() + stripped.slice(1);
      return hasBulletIntent ? `• ${capitalized}` : capitalized;
    })
    .filter(Boolean);
  return lines.join('\n');
}

