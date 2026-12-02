import type { TemplateDefinition, SupportedSection } from '@/types';

const ALL_SECTIONS: SupportedSection[] = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'languages',
  'strengths',
  'interests',
  'awards',
  'references',
  'custom',
];

export const EXTENDED_TEMPLATES: TemplateDefinition[] = [
  // =========================================================================
  // A. USA, ATS & TECHNICAL (No Photo)
  // =========================================================================
  {
    key: 'harvard-ivy-ats',
    name: 'Harvard Ivy Classic',
    description:
      'Prestigious Ivy-League single-column layout with centered serif header, crisp horizontal dividers, and right-aligned dates for 100% ATS pass rates.',
    category: 'USA',
    sourceFile: 'builtin/harvard-ivy-ats',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Georgia',
      fontSizePt: 10,
      primaryColor: '#111827',
      spacingScale: 1.0,
      showPhoto: false,
      pageSize: 'LETTER',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'centered' },
  },
  {
    key: 'wallstreet-finance',
    name: 'Wall Street & Finance',
    description:
      'High-density institutional format engineered for banking, accounting, consulting, and corporate finance roles with crisp hairline borders.',
    category: 'Business',
    sourceFile: 'builtin/wallstreet-finance',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Garamond',
      fontSizePt: 10,
      primaryColor: '#1E293B',
      spacingScale: 0.95,
      showPhoto: false,
      pageSize: 'LETTER',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'centered' },
  },
  {
    key: 'silicon-valley-tech',
    name: 'Silicon Valley Tech',
    description:
      'Modern engineering resume featuring sharp left accent markers, categorized tech stack pills, and prominent featured projects.',
    category: 'Technical',
    sourceFile: 'builtin/silicon-valley-tech',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Inter',
      fontSizePt: 9.5,
      primaryColor: '#2563EB',
      spacingScale: 1.0,
      showPhoto: false,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },
  {
    key: 'compact-single-page',
    name: 'Compact ATS Express',
    description:
      'Ultra-efficient condensed single-column grid built for experienced professionals fitting rich work history cleanly on one page.',
    category: 'ATS',
    sourceFile: 'builtin/compact-single-page',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Arial',
      fontSizePt: 9,
      primaryColor: '#1D4ED8',
      spacingScale: 0.9,
      showPhoto: false,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },

  // =========================================================================
  // B. SIMPLE / EVERYDAY / STUDENT / GENERAL WORKFORCE (2 No Photo, 2 Photo)
  // =========================================================================
  {
    key: 'simple-everyday',
    name: 'Simple Everyday CV',
    description:
      'Friendly, clear, and easy-to-read template tailored for any everyday job seeker, customer associate, driver, or first-time CV creator.',
    category: 'Simple',
    sourceFile: 'builtin/simple-everyday',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Open Sans',
      fontSizePt: 10.5,
      primaryColor: '#2563EB',
      spacingScale: 1.05,
      showPhoto: false,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },
  {
    key: 'fresh-graduate-starter',
    name: 'Student & Fresh Graduate',
    description:
      'Education-first starter layout emphasizing degrees, academic projects, internships, and core skills for students entering the workforce.',
    category: 'Simple',
    sourceFile: 'builtin/fresh-graduate-starter',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Lato',
      fontSizePt: 10,
      primaryColor: '#059669',
      spacingScale: 1.0,
      showPhoto: false,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },
  {
    key: 'clean-photo-starter',
    name: 'Clean Photo Starter',
    description:
      'Approachable, clean resume with a soft top profile photo header and spacious sections ideal for retail, teaching, hospitality, and office support.',
    category: 'Simple',
    sourceFile: 'builtin/clean-photo-starter',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Roboto',
      fontSizePt: 10,
      primaryColor: '#0284C7',
      spacingScale: 1.0,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },
  {
    key: 'trades-hospitality-pro',
    name: 'Trades & Hospitality Pro',
    description:
      'Practical competency-first two-column CV highlighting hands-on skills, safety certifications, languages, and reliable work history with portrait.',
    category: 'Simple',
    sourceFile: 'builtin/trades-hospitality-pro',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Open Sans',
      fontSizePt: 9.5,
      primaryColor: '#D97706',
      spacingScale: 1.0,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 2, hasSidebar: true, sidebarPosition: 'left', headerStyle: 'left' },
  },

  // =========================================================================
  // C. UK, EUROPEAN, GULF & ASIAN REGIONAL FORMATS (2 No Photo, 3 Photo)
  // =========================================================================
  {
    key: 'uk-london-classic',
    name: 'UK London Standard',
    description:
      'Authentic British & Commonwealth CV layout featuring a clean personal profile statement, reverse-chronological career history, and references.',
    category: 'UK',
    sourceFile: 'builtin/uk-london-classic',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Calibri',
      fontSizePt: 10,
      primaryColor: '#1E3A8A',
      spacingScale: 1.0,
      showPhoto: false,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },
  {
    key: 'oxford-academic-cv',
    name: 'Oxford Academic & Research',
    description:
      'Scholarly CV format crafted for professors, researchers, medical fellows, and scientists with publications, awards, certifications, and references.',
    category: 'Academic',
    sourceFile: 'builtin/oxford-academic-cv',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Georgia',
      fontSizePt: 10,
      primaryColor: '#4C1D95',
      spacingScale: 1.0,
      showPhoto: false,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'centered' },
  },
  {
    key: 'berlin-euro-modern',
    name: 'Berlin Euro Modern',
    description:
      'Sleek DACH & European resume with crisp vertical accent bar, square portrait frame, structured timeline, and bilingual proficiency layout.',
    category: 'EU',
    sourceFile: 'builtin/berlin-euro-modern',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Inter',
      fontSizePt: 9.5,
      primaryColor: '#0F766E',
      spacingScale: 1.0,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 2, hasSidebar: true, sidebarPosition: 'left', headerStyle: 'left' },
  },
  {
    key: 'dubai-gulf-executive',
    name: 'Gulf & Dubai Executive',
    description:
      'Executive Middle East & international corporate format featuring a warm amber-gold header band, circular portrait, and language highlights.',
    category: 'Business',
    sourceFile: 'builtin/dubai-gulf-executive',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Montserrat',
      fontSizePt: 9.5,
      primaryColor: '#B45309',
      spacingScale: 1.0,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'banner' },
  },
  {
    key: 'tokyo-asia-structured',
    name: 'Asia & Tokyo Structured Grid',
    description:
      'Methodical tabular-grid resume inspired by East Asian & Singapore corporate CVs, featuring neat bordered blocks and right-corner ID photo.',
    category: 'Asian',
    sourceFile: 'builtin/tokyo-asia-structured',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Roboto',
      fontSizePt: 9.5,
      primaryColor: '#1E293B',
      spacingScale: 0.95,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },

  // =========================================================================
  // D. BUSINESS, LEADERSHIP, LEGAL & HEALTHCARE (1 No Photo, 2 Photo)
  // =========================================================================
  {
    key: 'corporate-boardroom',
    name: 'Corporate Boardroom VP',
    description:
      'Authoritative C-suite & Director template featuring bold dual-tone header rules, core strengths grid, and spacious executive history.',
    category: 'Business',
    sourceFile: 'builtin/corporate-boardroom',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Merriweather',
      fontSizePt: 9.5,
      primaryColor: '#0F172A',
      spacingScale: 1.0,
      showPhoto: false,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },
  {
    key: 'management-consultant',
    name: 'Management Consultant',
    description:
      'Strategy-firm inspired two-column template with soft slate right sidebar for key competencies & credentials alongside impact-led experience.',
    category: 'Business',
    sourceFile: 'builtin/management-consultant',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Lato',
      fontSizePt: 9.5,
      primaryColor: '#1E3A8A',
      spacingScale: 1.0,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 2, hasSidebar: true, sidebarPosition: 'right', headerStyle: 'left' },
  },
  {
    key: 'legal-healthcare-formal',
    name: 'Legal & Healthcare Formal',
    description:
      'Dignified formal CV with refined editorial serif headings, framed top-left portrait, and prominent licenses & certifications.',
    category: 'Classic',
    sourceFile: 'builtin/legal-healthcare-formal',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Merriweather',
      fontSizePt: 9.5,
      primaryColor: '#881337',
      spacingScale: 1.0,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },

  // =========================================================================
  // E. CREATIVE, MINIMAL & MODERN VISUAL (1 No Photo, 3 Photo)
  // =========================================================================
  {
    key: 'nordic-minimal-clean',
    name: 'Nordic Minimalist',
    description:
      'Scandinavian-inspired whitespace design with refined uppercase tracking, subtle vertical timeline markers, and effortless visual balance.',
    category: 'Minimal',
    sourceFile: 'builtin/nordic-minimal-clean',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Poppins',
      fontSizePt: 9.5,
      primaryColor: '#334155',
      spacingScale: 1.05,
      showPhoto: false,
      pageSize: 'A4',
    },
    layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
  },
  {
    key: 'studio-designer-portfolio',
    name: 'Studio Designer Dark Rail',
    description:
      'Full-bleed dark slate left sidebar with rounded portrait, vibrant accent skill bars, and standout project cards for creatives & marketers.',
    category: 'Creative',
    sourceFile: 'builtin/studio-designer-portfolio',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Poppins',
      fontSizePt: 9.5,
      primaryColor: '#4F46E5',
      spacingScale: 1.0,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 2, hasSidebar: true, sidebarPosition: 'left', headerStyle: 'left' },
  },
  {
    key: 'split-banner-modern',
    name: 'Split Banner Modern',
    description:
      'High-impact full-width colored top banner with portrait avatar and contact chips, transitioning into a crisp 2-column content grid below.',
    category: 'Modern',
    sourceFile: 'builtin/split-banner-modern',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Montserrat',
      fontSizePt: 9.5,
      primaryColor: '#0369A1',
      spacingScale: 1.0,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 2, hasSidebar: true, sidebarPosition: 'right', headerStyle: 'banner' },
  },
  {
    key: 'bold-editorial-magazine',
    name: 'Editorial Magazine',
    description:
      'Distinctive media & brand layout with oversized editorial masthead, framed portrait, tinted summary callout box, and crisp multi-section grid.',
    category: 'Creative',
    sourceFile: 'builtin/bold-editorial-magazine',
    supportedSections: ALL_SECTIONS,
    defaultConfig: {
      fontFamily: 'Georgia',
      fontSizePt: 9.5,
      primaryColor: '#BE123C',
      spacingScale: 1.0,
      showPhoto: true,
      pageSize: 'A4',
    },
    layoutHints: { columns: 2, hasSidebar: true, sidebarPosition: 'left', headerStyle: 'left' },
  },
];

