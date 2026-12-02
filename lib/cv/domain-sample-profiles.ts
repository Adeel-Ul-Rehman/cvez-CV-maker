import { cvDataSchema, type CvData } from './schema';
import { PREMIUM_BLUEPRINTS } from '@/templates/premium-80-catalog';
import { templateSupportsPhoto } from '@/templates/registry';

const PHOTO_FEMALE = '/samples/creative-profile-photo.jpg';
const PHOTO_MALE = '/photo-test.jpg';

const PROFILES: Record<string, { gender: 'm' | 'f'; raw: any }> = {
  product_designer: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Nadia Moreau',
        headline: 'Principal Product Designer & Design Systems Lead',
        email: 'nadia.moreau@example.studio',
        phone: '+1 (415) 555-0181',
        location: 'San Francisco, CA',
        website: 'https://nadiamoreau.design',
        summary: 'Product designer with 7+ years crafting intuitive consumer web apps, accessibility-first design systems, and zero-to-one mobile experiences.',
      },
      sections: [
        {
          id: 'exp-1', type: 'experience', title: 'Experience', visible: true,
          items: [
            { company: 'Canopy Cloud', role: 'Lead Product Designer', startDate: '2022-03', current: true, description: '• Directed Figma token system adopted by 18 product teams.\n• Increased mobile onboarding completion by 32%.' },
            { company: 'Studio North', role: 'Senior UI/UX Designer', startDate: '2019-05', endDate: '2022-02', description: '• Designed responsive SaaS dashboards for B2B analytics startups.' },
          ],
        },
        { id: 'proj-1', type: 'projects', title: 'Selected Work', visible: true, items: [{ name: 'Prism UI Kit', description: 'Open-source accessible design tokens and interactive Figma library.' }] },
        { id: 'sk-1', type: 'skills', title: 'Design Stack', visible: true, items: [{ name: 'Figma & Prototyping', level: 'expert' }, { name: 'Design Systems', level: 'expert' }, { name: 'User Research', level: 'advanced' }, { name: 'HTML / CSS / React', level: 'intermediate' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'Rhode Island School of Design', degree: 'BFA Industrial & Digital Design', startDate: '2015', endDate: '2019' }] },
      ],
    },
  },
  software_engineer: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Arjun Mehta',
        headline: 'Senior Full-Stack Software Engineer',
        email: 'arjun.mehta@example.dev',
        phone: '+1 (650) 555-0144',
        location: 'Seattle, WA',
        website: 'https://arjunmehta.dev',
        summary: 'Full-stack engineer specializing in TypeScript, Next.js, Go microservices, and distributed PostgreSQL databases supporting millions of daily requests.',
      },
      sections: [
        {
          id: 'exp-1', type: 'experience', title: 'Engineering Experience', visible: true,
          items: [
            { company: 'Vertex Cloud', role: 'Senior Software Engineer', startDate: '2022-01', current: true, description: '• Architected GraphQL federation layer reducing p95 latency by 44%.\n• Mentored 5 engineers and led automated CI/CD rollout.' },
            { company: 'NovaLabs', role: 'Full-Stack Developer', startDate: '2019-06', endDate: '2021-12', description: '• Built multi-tenant billing portal processing $18M in annual subscriptions.' },
          ],
        },
        { id: 'proj-1', type: 'projects', title: 'Key Projects', visible: true, items: [{ name: 'EdgeCache KV', url: 'https://github.com/arjunmehta/edgecache', description: 'Low-latency distributed caching daemon written in Go.' }] },
        { id: 'sk-1', type: 'skills', title: 'Technical Skills', visible: true, items: [{ name: 'TypeScript & React', level: 'expert' }, { name: 'Next.js & Node.js', level: 'expert' }, { name: 'Go & Python', level: 'advanced' }, { name: 'PostgreSQL & Redis', level: 'advanced' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'University of Waterloo', degree: 'B.CompSci Honours', startDate: '2015', endDate: '2019' }] },
      ],
    },
  },
  creative_director: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Camille Laurent',
        headline: 'Creative Director & Visual Storyteller',
        email: 'camille@example.studio',
        phone: '+1 (917) 555-0177',
        location: 'New York, NY',
        summary: 'Multidisciplinary creative director leading brand refreshes, digital campaigns, and photography direction for lifestyle and luxury brands.',
      },
      sections: [
        {
          id: 'exp-1', type: 'experience', title: 'Creative Experience', visible: true,
          items: [{ company: 'Maison Atelier', role: 'Creative Director', startDate: '2021-04', current: true, description: '• Directed seasonal global omnichannel campaigns across digital & print.\n• Grew direct-to-consumer engagement by 130% year-over-year.' }],
        },
        { id: 'sk-1', type: 'skills', title: 'Capabilities', visible: true, items: [{ name: 'Art Direction', level: 'expert' }, { name: 'Brand Identity', level: 'expert' }, { name: 'Editorial Typography', level: 'advanced' }, { name: 'Motion Design', level: 'advanced' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'School of Visual Arts', degree: 'BFA Graphic Design', startDate: '2014', endDate: '2018' }] },
      ],
    },
  },
  architect_design: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Henrik Lindholm',
        headline: 'Licensed Project Architect (RIBA / AIA)',
        email: 'henrik@example.arch',
        phone: '+45 33 55 01 99',
        location: 'Copenhagen / London',
        summary: 'Sustainable urban architect with 8 years leading timber mixed-use developments, BIM coordination, and passive-house civic spaces.',
      },
      sections: [
        {
          id: 'exp-1', type: 'experience', title: 'Architectural Practice', visible: true,
          items: [{ company: 'Nordic Form Architects', role: 'Senior Project Architect', startDate: '2020-09', current: true, description: '• Delivered 14,000 m² net-zero mass-timber cultural center on schedule.\n• Managed Revit BIM workflows across structural & MEP consultants.' }],
        },
        { id: 'proj-1', type: 'projects', title: 'Selected Commissions', visible: true, items: [{ name: 'Harbor Pavilion Timber Hub', description: 'Shortlisted for Nordic Sustainable Architecture Prize 2024.' }] },
        { id: 'sk-1', type: 'skills', title: 'Software & Craft', visible: true, items: [{ name: 'Revit & BIM' }, { name: 'Rhino & Grasshopper' }, { name: 'AutoCAD' }, { name: 'Sustainable Design' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'Royal Danish Academy', degree: 'M.Arch Urban Architecture', startDate: '2014', endDate: '2017' }] },
      ],
    },
  },
  brand_strategist: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Sienna Park',
        headline: 'Global Brand & Content Strategist',
        email: 'sienna.park@example.com',
        phone: '+1 (310) 555-0122',
        location: 'Los Angeles, CA',
        summary: 'Strategic storyteller connecting culture, consumer insight, and creative execution for Fortune 500 lifestyle & tech brands.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Experience', visible: true, items: [{ company: 'Momentum Collective', role: 'Associate Strategy Director', startDate: '2021-06', current: true, description: '• Authored positioning playbooks for 7 product launches totaling $90M retail sales.' }] },
        { id: 'sk-1', type: 'skills', title: 'Expertise', visible: true, items: [{ name: 'Brand Positioning', level: 'expert' }, { name: 'Consumer Insights', level: 'advanced' }, { name: 'Campaign Messaging', level: 'expert' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'USC Annenberg', degree: 'M.S. Strategic Public Relations', startDate: '2017', endDate: '2019' }] },
      ],
    },
  },
  media_pr: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Zoe Gallagher',
        headline: 'PR & Digital Communications Manager',
        email: 'zoe.g@example.media',
        phone: '+1 (212) 555-0166',
        location: 'New York, NY',
        summary: 'Media relations strategist securing top-tier press across Forbes, Vogue, and TechCrunch while leading influencer & executive communications.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Communications Experience', visible: true, items: [{ company: 'Beacon Media PR', role: 'Senior Account Director', startDate: '2021-02', current: true, description: '• Secured 180+ national press placements and managed crisis comms for 9 consumer brands.' }] },
        { id: 'sk-1', type: 'skills', title: 'Skills', visible: true, items: [{ name: 'Media Relations', level: 'expert' }, { name: 'Press Kits & Copy', level: 'expert' }, { name: 'Event Production', level: 'advanced' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'NYU Steinhardt', degree: 'B.S. Media, Culture & Communication', startDate: '2015', endDate: '2019' }] },
      ],
    },
  },
  marketing_growth: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Liam Donovan',
        headline: 'Head of Growth & Performance Marketing',
        email: 'liam.donovan@example.io',
        phone: '+1 (512) 555-0195',
        location: 'Austin, TX',
        summary: 'Growth marketer scaling paid acquisition, SEO content flywheels, and CRM retention loops for high-growth SaaS and e-commerce brands.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Marketing Experience', visible: true, items: [{ company: 'PulseCommerce', role: 'Director of Growth', startDate: '2022-01', current: true, description: '• Scaled MRR 2.8x while trimming paid CAC by 24% across Meta & Google Ads.' }] },
        { id: 'sk-1', type: 'skills', title: 'Channels & Stack', visible: true, items: [{ name: 'Paid Social & SEM', level: 'expert' }, { name: 'HubSpot & Lifecycle', level: 'expert' }, { name: 'GA4 & Looker', level: 'advanced' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'University of Texas at Austin', degree: 'B.B.A. Marketing', startDate: '2015', endDate: '2019' }] },
      ],
    },
  },
  product_manager: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Rachel Kim',
        headline: 'Senior Technical Product Manager',
        email: 'rachel.kim@example.com',
        phone: '+1 (415) 555-0131',
        location: 'San Francisco, CA',
        summary: 'Customer-obsessed PM driving B2B fintech workflows, API monetization, and AI-assisted onboarding across cross-functional engineering squads.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Product Experience', visible: true, items: [{ company: 'LedgerFlow', role: 'Senior Product Manager', startDate: '2021-08', current: true, description: '• Launched automated reconciliation engine adopted by 1,400 mid-market finance teams.' }] },
        { id: 'sk-1', type: 'skills', title: 'Product Skills', visible: true, items: [{ name: 'Product Roadmapping', level: 'expert' }, { name: 'SQL & Mixpanel', level: 'advanced' }, { name: 'A/B Experimentation', level: 'advanced' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'UC Berkeley', degree: 'B.A. Computer Science & Economics', startDate: '2015', endDate: '2019' }] },
      ],
    },
  },
  ux_researcher: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Anika Vermeer',
        headline: 'Lead UX Researcher & Accessibility Specialist',
        email: 'anika.v@example.nl',
        phone: '+31 6 5550 1823',
        location: 'Amsterdam, Netherlands',
        summary: 'Mixed-methods researcher translating qualitative interviews and quantitative telemetry into accessible, user-validated product strategy.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Research Experience', visible: true, items: [{ company: 'EuroPay Digital', role: 'Lead UX Researcher', startDate: '2021-03', current: true, description: '• Led 65+ moderated usability studies elevating checkout task success from 72% to 94%.' }] },
        { id: 'sk-1', type: 'skills', title: 'Methods & Tools', visible: true, items: [{ name: 'Usability Testing', level: 'expert' }, { name: 'WCAG 2.2 Audits', level: 'expert' }, { name: 'Survey Design', level: 'advanced' }] },
        { id: 'lang-1', type: 'languages', title: 'Languages', visible: true, items: [{ name: 'Dutch', proficiency: 'native' }, { name: 'English', proficiency: 'fluent' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'Delft University of Technology', degree: 'M.Sc. Design for Interaction', startDate: '2017', endDate: '2019' }] },
      ],
    },
  },
  wellness_counselor: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Dr. Maya Patel, PsyD',
        headline: 'Licensed Clinical Psychologist & Wellness Coach',
        email: 'maya.patel@example.care',
        phone: '+1 (303) 555-0149',
        location: 'Denver, CO',
        summary: 'Compassionate clinical psychologist offering CBT, mindfulness-based stress reduction, and executive burnout counseling.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Clinical Practice', visible: true, items: [{ company: 'Mindful Horizons Clinic', role: 'Senior Clinical Psychologist', startDate: '2020-09', current: true, description: '• Provided evidence-based therapy for 25+ weekly adult & adolescent clients.' }] },
        { id: 'cert-1', type: 'certifications', title: 'Licenses', visible: true, items: [{ name: 'Licensed Psychologist (CO #4921)', issuer: 'DORA', date: '2020' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'University of Denver', degree: 'Doctor of Psychology (PsyD)', startDate: '2015', endDate: '2020' }] },
      ],
    },
  },
  journalist_writer: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Ethan Mercer',
        headline: 'Senior Investigative Journalist & Editor',
        email: 'ethan.mercer@example.press',
        phone: '+1 (202) 555-0118',
        location: 'Washington, D.C.',
        summary: 'Feature writer and digital editor covering technology policy, labor markets, and global supply chains for national publications.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Editorial Experience', visible: true, items: [{ company: 'The Civic Chronicle', role: 'Senior Policy Correspondent', startDate: '2020-11', current: true, description: '• Published 90+ long-form investigations generating 4M+ annual digital reads.' }] },
        { id: 'aw-1', type: 'awards', title: 'Press Honors', visible: true, items: [{ title: 'National Business Reporting Finalist', issuer: 'Press Guild', date: '2023' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'Columbia Journalism School', degree: 'M.S. Journalism', startDate: '2016', endDate: '2017' }] },
      ],
    },
  },
  finance_exec: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Alexander Vance, CPA',
        headline: 'VP Corporate Finance & FP&A',
        email: 'alex.vance@example.com',
        phone: '+1 (212) 555-0137',
        location: 'New York, NY',
        summary: 'CPA and strategic finance executive with 9 years leading annual operating plans, board reporting, and capital allocation for $300M+ enterprises.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Finance Leadership', visible: true, items: [{ company: 'Apex Industrial Corp', role: 'VP of FP&A', startDate: '2021-05', current: true, description: '• Improved forecast variance accuracy to within 1.5% across 6 operating divisions.' }] },
        { id: 'cert-1', type: 'certifications', title: 'Credentials', visible: true, items: [{ name: 'Certified Public Accountant (CPA)', issuer: 'AICPA', date: '2018' }] },
        { id: 'sk-1', type: 'skills', title: 'Financial Stack', visible: true, items: [{ name: 'FP&A & Budgeting' }, { name: 'GAAP & IFRS' }, { name: 'SAP & Adaptive Insights' }, { name: 'M&A Valuation' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'NYU Stern', degree: 'MBA Finance & Accounting', startDate: '2016', endDate: '2018' }] },
      ],
    },
  },
  corporate_vp: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Gregory Sterling',
        headline: 'Chief Operating Officer & Board Advisor',
        email: 'g.sterling@example.com',
        phone: '+1 (312) 555-0188',
        location: 'Chicago, IL',
        summary: 'Executive operator transforming mid-market B2B organizations through operational discipline, GTM scaling, and margin optimization.',
      },
      sections: [
        { id: 'str-1', type: 'strengths', title: 'Executive Strengths', visible: true, items: [{ title: 'Operational Turnarounds', description: 'Expanded EBITDA margin from 11% to 24%.' }, { title: 'P&L Stewardship', description: 'Directed $220M multi-region P&L.' }] },
        { id: 'exp-1', type: 'experience', title: 'Leadership History', visible: true, items: [{ company: 'Vanguard Logistics Group', role: 'Chief Operating Officer', startDate: '2020-02', current: true, description: '• Led 550 staff across North America and automated warehouse dispatch KPIs.' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'University of Chicago Booth', degree: 'Executive MBA', startDate: '2012', endDate: '2014' }] },
      ],
    },
  },
  management_consultant: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Elena Lindqvist',
        headline: 'Engagement Manager — Corporate Strategy',
        email: 'elena.l@example.com',
        phone: '+44 7700 900321',
        location: 'London, UK',
        summary: 'Management consultant partnering with Fortune 100 executives on commercial due diligence, pricing transformation, and digital operating models.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Consulting Experience', visible: true, items: [{ company: 'Apex Strategy Partners', role: 'Engagement Manager', startDate: '2021-09', current: true, description: '• Led 6-person case team unlocking £38M pricing upside for UK retail bank.' }] },
        { id: 'sk-1', type: 'skills', title: 'Core Skills', visible: true, items: [{ name: 'Commercial Due Diligence' }, { name: 'Pricing Strategy' }, { name: 'Executive Workshops' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'INSEAD', degree: 'MBA', startDate: '2019', endDate: '2020' }] },
      ],
    },
  },
  sales_exec: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Jordan Blake',
        headline: 'Enterprise Account Executive ($2.4M Quota)',
        email: 'jordan.blake@example.com',
        phone: '+1 (404) 555-0172',
        location: 'Atlanta, GA',
        summary: 'President’s Club enterprise sales leader closing multi-year Fortune 500 SaaS contracts and driving 140% quota attainment.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Sales Track Record', visible: true, items: [{ company: 'CloudScale Corp', role: 'Enterprise Account Executive', startDate: '2021-04', current: true, description: '• Closed $3.1M new ARR in FY24 (138% of quota); named #2 AE globally.' }] },
        { id: 'sk-1', type: 'skills', title: 'Sales Capabilities', visible: true, items: [{ name: 'MEDDPICC Sales', level: 'expert' }, { name: 'C-Suite Negotiation', level: 'expert' }, { name: 'Salesforce CRM', level: 'advanced' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'University of Georgia', degree: 'B.B.A. Management', startDate: '2014', endDate: '2018' }] },
      ],
    },
  },
  hr_director: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Monica Alvarez',
        headline: 'Director of People Operations & Talent Strategy',
        email: 'monica.a@example.com',
        phone: '+1 (512) 555-0151',
        location: 'Austin, TX',
        summary: 'SHRM-SCP certified HR leader designing inclusive hiring engines, compensation bands, and employee engagement programs for scaling teams.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'HR Leadership', visible: true, items: [{ company: 'BrightWave Tech', role: 'Director of People', startDate: '2021-01', current: true, description: '• Scaled engineering & sales headcount from 110 to 320 with 92% retention.' }] },
        { id: 'sk-1', type: 'skills', title: 'HR Competencies', visible: true, items: [{ name: 'Talent Acquisition' }, { name: 'Compensation Design' }, { name: 'Workday & Greenhouse' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'Cornell University', degree: 'M.I.L.R. Human Resources', startDate: '2015', endDate: '2017' }] },
      ],
    },
  },
  operations_supply: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Carlos Mendez',
        headline: 'Logistics, Fleet & Supply Chain Supervisor',
        email: 'carlos.mendez@example.com',
        phone: '+1 (214) 555-0139',
        location: 'Dallas, TX',
        summary: 'Reliable operations and fleet supervisor with 8 years coordinating CDL dispatch, warehouse inventory accuracy (99.6%), and OSHA safety.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Operations Experience', visible: true, items: [{ company: 'LoneStar Freight Hub', role: 'Logistics Operations Lead', startDate: '2020-06', current: true, description: '• Scheduled 38 daily delivery routes achieving 98.4% on-time arrival.' }] },
        { id: 'cert-1', type: 'certifications', title: 'Licenses & Certifications', visible: true, items: [{ name: 'OSHA 30-Hour Safety', issuer: 'OSHA', date: '2022' }, { name: 'Forklift & Hazmat Certified', issuer: 'TXDOT', date: '2021' }] },
        { id: 'sk-1', type: 'skills', title: 'Core Skills', visible: true, items: [{ name: 'Route Dispatch' }, { name: 'WMS Inventory' }, { name: 'DOT Compliance' }] },
      ],
    },
  },
  ai_engineer: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Dr. Omar Farooq',
        headline: 'Applied AI & LLM Systems Engineer',
        email: 'omar.farooq@example.ai',
        phone: '+1 (415) 555-0162',
        location: 'Mountain View, CA',
        summary: 'Machine learning engineer architecting production RAG pipelines, multimodal fine-tuning, and low-latency vLLM inference clusters.',
      },
      sections: [
        { id: 'sk-1', type: 'skills', title: 'AI / ML Stack', visible: true, items: [{ name: 'PyTorch & CUDA' }, { name: 'LLM Fine-Tuning / RAG' }, { name: 'Python & FastAPI' }, { name: 'Vector DBs (pgvector)' }] },
        { id: 'exp-1', type: 'experience', title: 'AI Engineering Experience', visible: true, items: [{ company: 'Synthetix AI', role: 'Senior ML Engineer', startDate: '2022-05', current: true, description: '• Cut LLM inference cost by 48% via quantization and semantic prompt caching.' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'Georgia Tech', degree: 'M.S. Machine Learning', startDate: '2018', endDate: '2020' }] },
      ],
    },
  },
  devops_cloud: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Daniela Novak',
        headline: 'Principal Cloud & Site Reliability Architect',
        email: 'daniela.novak@example.cloud',
        phone: '+49 171 5550192',
        location: 'Frankfurt, Germany',
        summary: 'AWS & Kubernetes certified cloud architect automating multi-region zero-trust infrastructure with Terraform, ArgoCD, and OpenTelemetry.',
      },
      sections: [
        { id: 'sk-1', type: 'skills', title: 'Cloud & SRE Stack', visible: true, items: [{ name: 'AWS & GCP' }, { name: 'Kubernetes & Helm' }, { name: 'Terraform IaC' }, { name: 'GitHub Actions' }] },
        { id: 'exp-1', type: 'experience', title: 'Experience', visible: true, items: [{ company: 'SkyMesh Cloud', role: 'Principal SRE', startDate: '2021-04', current: true, description: '• Maintained 99.995% platform availability across 18 production clusters.' }] },
        { id: 'cert-1', type: 'certifications', title: 'Cloud Certifications', visible: true, items: [{ name: 'AWS Solutions Architect Pro', issuer: 'AWS', date: '2023' }, { name: 'CKA (Kubernetes Admin)', issuer: 'CNCF', date: '2022' }] },
      ],
    },
  },
  cybersecurity: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Marcus Reid, CISSP',
        headline: 'Lead Information Security & SOC Architect',
        email: 'marcus.reid@example.sec',
        phone: '+1 (703) 555-0175',
        location: 'Reston, VA',
        summary: 'CISSP & OSCP security engineer specializing in cloud threat detection, penetration testing, and SOC2 / ISO 27001 compliance.',
      },
      sections: [
        { id: 'cert-1', type: 'certifications', title: 'Security Credentials', visible: true, items: [{ name: 'CISSP', issuer: 'ISC2', date: '2022' }, { name: 'OSCP (Offensive Security)', issuer: 'OffSec', date: '2021' }] },
        { id: 'exp-1', type: 'experience', title: 'Security Experience', visible: true, items: [{ company: 'ShieldNet Defense', role: 'Lead Security Engineer', startDate: '2021-07', current: true, description: '• Led zero-trust IAM hardening and automated SIEM alert triage reducing MTTR by 60%.' }] },
        { id: 'sk-1', type: 'skills', title: 'Technical Arsenal', visible: true, items: [{ name: 'Penetration Testing' }, { name: 'SIEM / Splunk' }, { name: 'AWS IAM & Zero Trust' }, { name: 'ISO 27001 / SOC2' }] },
      ],
    },
  },
  data_analyst: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Priya Nair',
        headline: 'Senior Product & BI Data Analyst',
        email: 'priya.nair@example.data',
        phone: '+1 (408) 555-0158',
        location: 'San Jose, CA',
        summary: 'Quantitative analyst transforming product telemetry into executive dashboards, churn models, and revenue growth insights.',
      },
      sections: [
        { id: 'sk-1', type: 'skills', title: 'Analytics Stack', visible: true, items: [{ name: 'SQL & Snowflake' }, { name: 'Python (Pandas)' }, { name: 'Tableau & PowerBI' }, { name: 'dbt Modeling' }] },
        { id: 'exp-1', type: 'experience', title: 'Experience', visible: true, items: [{ company: 'MetricPulse', role: 'Senior Data Analyst', startDate: '2021-10', current: true, description: '• Built executive revenue cohort models guiding $4M marketing reallocation.' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'UCLA', degree: 'B.S. Statistics & Data Science', startDate: '2016', endDate: '2020' }] },
      ],
    },
  },
  graduate_cs: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Zainab Tariq',
        headline: 'B.S. Computer Science Candidate | Software Intern',
        email: 'zainab.tariq@example.edu',
        phone: '+92 300 5550191',
        location: 'Lahore, Pakistan',
        summary: 'Final-year Computer Science honours student with internship experience in React, Next.js, and RESTful APIs.',
      },
      sections: [
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'NUST Islamabad', degree: 'B.S. Computer Science (GPA 3.82)', startDate: '2022', endDate: '2026' }] },
        { id: 'proj-1', type: 'projects', title: 'Academic Projects', visible: true, items: [{ name: 'Smart Transit Tracker', description: 'Built real-time campus shuttle ETA app with Flutter and Firebase.' }] },
        { id: 'sk-1', type: 'skills', title: 'Skills', visible: true, items: [{ name: 'JavaScript / React' }, { name: 'Python & C++' }, { name: 'SQL & Git' }] },
      ],
    },
  },
  uk_hr: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Amelia Wright',
        headline: 'HR Manager & Talent Specialist (CIPD)',
        email: 'amelia.wright@example.co.uk',
        phone: '+44 7700 900455',
        location: 'London, UK',
        summary: 'CIPD certified HR leader with 6 years driving UK employment compliance, graduate recruitment, and hybrid culture initiatives.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Employment History', visible: true, items: [{ company: 'Albion Financial UK', role: 'HR Business Partner', startDate: '2021-05', current: true, description: '• Supported 190 London staff on employee relations, onboarding & performance reviews.' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'University of Edinburgh', degree: 'MSc Management & HR', startDate: '2016', endDate: '2017' }] },
        { id: 'ref-1', type: 'references', title: 'References', visible: true, items: [{ name: 'Arthur Pendelton', relationship: 'HR Director', company: 'Albion Financial', email: 'a.pendelton@example.co.uk' }] },
      ],
    },
  },
  hospitality_chef: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Mateo Silva',
        headline: 'Guest Experience & Hospitality Supervisor',
        email: 'mateo.silva@example.com',
        phone: '+34 612 555 019',
        location: 'Madrid, Spain',
        summary: 'Multilingual hospitality professional with 6 years managing 5-star hotel front-desk teams, VIP guest relations, and international reservations.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Hospitality Experience', visible: true, items: [{ company: 'Grand Plaza Hotel', role: 'Front Office Supervisor', startDate: '2021-04', current: true, description: '• Maintained 98% guest satisfaction rating across 220 luxury suites.' }] },
        { id: 'lang-1', type: 'languages', title: 'Languages', visible: true, items: [{ name: 'Spanish', proficiency: 'native' }, { name: 'English', proficiency: 'fluent' }, { name: 'French', proficiency: 'conversational' }] },
        { id: 'sk-1', type: 'skills', title: 'Skills', visible: true, items: [{ name: 'Opera PMS', level: 'expert' }, { name: 'VIP Concierge', level: 'expert' }, { name: 'Team Scheduling', level: 'advanced' }] },
      ],
    },
  },
  engineering_mech: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Stefan Becker',
        headline: 'Certified Mechanical & Maintenance Technician',
        email: 'stefan.becker@example.de',
        phone: '+49 172 5550133',
        location: 'Frankfurt, Germany',
        summary: 'Precision automotive and industrial mechanical technician with 7 years diagnosing PLC faults, hydraulic assemblies, and preventative maintenance.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Technical Work History', visible: true, items: [{ company: 'RheinDrive Motors', role: 'Lead Diagnostic Technician', startDate: '2020-08', current: true, description: '• Completed 95% first-time repair accuracy on hybrid powertrains & workshop diagnostics.' }] },
        { id: 'cert-1', type: 'certifications', title: 'Trade Licenses', visible: true, items: [{ name: 'Master Automotive Technician', issuer: 'HWK', date: '2021' }, { name: 'High-Voltage EV Safety Level 3', issuer: 'TUV', date: '2023' }] },
        { id: 'sk-1', type: 'skills', title: 'Hands-On Skills', visible: true, items: [{ name: 'EV Diagnostics' }, { name: 'PLC Troubleshooting' }, { name: 'CAD Blueprints' }, { name: 'Preventive Maintenance' }] },
      ],
    },
  },
  gulf_director: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Faisal Al-Harbi',
        headline: 'Director of Enterprise Projects — GCC',
        email: 'faisal.alharbi@example.sa',
        phone: '+966 50 555 0144',
        location: 'Riyadh, Saudi Arabia',
        summary: 'PMP-certified infrastructure & digital transformation director leading Vision 2030 public-private mega-programs across Saudi Arabia and UAE.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Executive Experience', visible: true, items: [{ company: 'Arabia Infrastructure Group', role: 'Program Director', startDate: '2020-03', current: true, description: '• Directed SAR 180M smart-city smart-grid deployment ahead of milestone targets.' }] },
        { id: 'lang-1', type: 'languages', title: 'Languages', visible: true, items: [{ name: 'Arabic', proficiency: 'native' }, { name: 'English', proficiency: 'fluent' }] },
        { id: 'cert-1', type: 'certifications', title: 'Credentials', visible: true, items: [{ name: 'PMP Certified', issuer: 'PMI', date: '2020' }] },
      ],
    },
  },
  academic_bio: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Dr. Clara Johansson, PhD',
        headline: 'Research Scientist — Molecular Oncology',
        email: 'clara.j@example.edu',
        phone: '+1 (650) 555-0194',
        location: 'Stanford, CA',
        summary: 'Principal research fellow investigating CRISPR functional screens and tumor microenvironment biomarkers with 12 peer-reviewed publications.',
      },
      sections: [
        { id: 'edu-1', type: 'education', title: 'Education & Fellowships', visible: true, items: [{ institution: 'Stanford University', degree: 'Ph.D. Cancer Biology', startDate: '2018', endDate: '2023' }] },
        { id: 'exp-1', type: 'experience', title: 'Research Experience', visible: true, items: [{ company: 'Stanford Cancer Institute', role: 'Postdoctoral Fellow', startDate: '2023-06', current: true, description: '• Led single-cell spatial profiling study funded by NIH K99 pathway grant.' }] },
        { id: 'aw-1', type: 'awards', title: 'Grants & Honors', visible: true, items: [{ title: 'NIH Pathway to Independence Award', issuer: 'NIH', date: '2024' }] },
      ],
    },
  },
  doctor_clinical: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Sarah Jenkins, BSN, RN',
        headline: 'Registered Nurse — ICU & Critical Care',
        email: 'sarah.jenkins@example.org',
        phone: '+1 (617) 555-0132',
        location: 'Boston, MA',
        summary: 'CCRN-certified critical care nurse with 6 years delivering compassionate telemetry, ventilator, and post-operative ICU patient care.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Clinical Experience', visible: true, items: [{ company: 'Beacon Hill Medical Center', role: 'ICU Registered Nurse', startDate: '2020-07', current: true, description: '• Managed 1:2 high-acuity ICU patient ratios and mentored 8 graduate nurse residents.' }] },
        { id: 'cert-1', type: 'certifications', title: 'Licenses & Certifications', visible: true, items: [{ name: 'Registered Nurse (RN) Compact License', issuer: 'MA BON', date: '2019' }, { name: 'CCRN, ACLS & BLS', issuer: 'AACN / AHA', date: '2024' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'Boston College', degree: 'B.S. in Nursing (BSN)', startDate: '2015', endDate: '2019' }] },
      ],
    },
  },
  legal_counsel: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Jonathan Sterling, Esq.',
        headline: 'Senior Corporate & M&A Counsel',
        email: 'j.sterling@example.law',
        phone: '+1 (212) 555-0142',
        location: 'New York, NY',
        summary: 'New York Bar attorney advising technology and healthcare boards on commercial contracts, SaaS licensing, and cross-border M&A.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Legal Practice', visible: true, items: [{ company: 'Vanguard Global Law LLP', role: 'Senior Corporate Associate', startDate: '2020-09', current: true, description: '• Drafted and negotiated $1.8B+ in SaaS commercial MSAs and strategic acquisitions.' }] },
        { id: 'cert-1', type: 'certifications', title: 'Bar Admissions', visible: true, items: [{ name: 'New York State Bar', issuer: 'NY App. Div.', date: '2019' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'Yale Law School', degree: 'Juris Doctor (J.D.)', startDate: '2015', endDate: '2018' }] },
      ],
    },
  },
  teacher_educator: {
    gender: 'f',
    raw: {
      basics: {
        fullName: 'Hannah Brooks, M.Ed.',
        headline: 'STEM Educator & Curriculum Coordinator',
        email: 'hannah.brooks@example.edu',
        phone: '+1 (503) 555-0169',
        location: 'Portland, OR',
        summary: 'Dedicated educator with 7 years developing hands-on science and mathematics curricula and leading inclusive classroom instruction.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Teaching Experience', visible: true, items: [{ company: 'Cascade Prep Academy', role: 'Lead STEM Teacher', startDate: '2020-08', current: true, description: '• Raised AP STEM exam pass rates from 74% to 93% via project-based labs.' }] },
        { id: 'cert-1', type: 'certifications', title: 'Teaching Credentials', visible: true, items: [{ name: 'State Teaching License (Grades 6–12)', issuer: 'TSPC', date: '2019' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'University of Oregon', degree: 'M.Ed. Curriculum & Teaching', startDate: '2017', endDate: '2019' }] },
      ],
    },
  },
  retail_support: {
    gender: 'm',
    raw: {
      basics: {
        fullName: 'Kevin Torres',
        headline: 'Customer Care & Store Team Supervisor',
        email: 'kevin.torres@example.com',
        phone: '+1 (602) 555-0127',
        location: 'Phoenix, AZ',
        summary: 'Dependable and energetic customer service & store operations lead with 4 years resolving client inquiries, training staff, and hitting daily sales goals.',
      },
      sections: [
        { id: 'exp-1', type: 'experience', title: 'Work Experience', visible: true, items: [{ company: 'SunValley Retail Group', role: 'Shift Supervisor', startDate: '2022-03', current: true, description: '• Supervised 8 floor associates, opened/closed POS registers & maintained 97% CSAT.' }] },
        { id: 'sk-1', type: 'skills', title: 'Skills', visible: true, items: [{ name: 'Customer Service' }, { name: 'POS & Cash Handling' }, { name: 'Zendesk / CRM' }, { name: 'Inventory & Stocking' }] },
        { id: 'edu-1', type: 'education', title: 'Education', visible: true, items: [{ institution: 'Arizona Community College', degree: 'Associate Degree in Business', startDate: '2019', endDate: '2021' }] },
      ],
    },
  },
};

export function getDomainSampleForPremiumTemplate(templateKey: string): CvData | null {
  const bp = PREMIUM_BLUEPRINTS[templateKey];
  if (!bp) return null;

  const entry = PROFILES[bp.domainProfile] || PROFILES.software_engineer;
  const clone = JSON.parse(JSON.stringify(entry.raw));

  if (templateSupportsPhoto(templateKey)) {
    clone.basics.photoUrl = entry.gender === 'f' ? PHOTO_FEMALE : PHOTO_MALE;
  } else {
    clone.basics.photoUrl = '';
  }

  return cvDataSchema.parse(clone);
}

