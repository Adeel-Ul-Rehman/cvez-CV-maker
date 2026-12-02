import { cvDataSchema, type CvData } from './schema';

export function getExtendedSampleData(templateKey: string): CvData | null {
  const raw = getRawExtendedSample(templateKey);
  return raw ? cvDataSchema.parse(raw) : null;
}

function getRawExtendedSample(templateKey: string): any | null {
  switch (templateKey) {
    case 'harvard-ivy-ats':
      return {
        basics: {
          fullName: 'Nathaniel Brooks',
          headline: 'Corporate Strategy & Operations Lead',
          email: 'n.brooks@example.com',
          phone: '+1 (617) 555-0148',
          location: 'Boston, MA, USA',
          linkedin: 'https://linkedin.com/in/nathanielbrooks',
          summary:
            'Analytical operations strategist with 6+ years driving revenue expansion, process redesign, and enterprise turnarounds across Fortune 500 financial services and SaaS companies.',
        },
        sections: [
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'Harvard Business School',
                degree: 'Master of Business Administration (MBA)',
                field: 'General Management',
                location: 'Boston, MA',
                startDate: '2018',
                endDate: '2020',
                description: 'Baker Scholar Distinction · President, Tech & Strategy Club',
              },
              {
                institution: 'University of Michigan',
                degree: 'B.S. in Economics & Mathematics',
                location: 'Ann Arbor, MI',
                startDate: '2014',
                endDate: '2018',
              },
            ],
          },
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Professional Experience',
            visible: true,
            items: [
              {
                company: 'Meridian Capital Partners',
                role: 'Director of Portfolio Operations',
                location: 'Boston, MA',
                startDate: '2022-04',
                current: true,
                description:
                  '• Directed operational due diligence and 100-day value-creation plans across 8 mid-market SaaS acquisitions.\n• Reduced portfolio cloud and vendor overhead by $4.1M annually through strategic procurement consolidation.',
              },
              {
                company: 'Bainbridge Advisory Group',
                role: 'Senior Strategy Associate',
                location: 'New York, NY',
                startDate: '2020-07',
                endDate: '2022-03',
                description:
                  '• Built multi-region market entry financial models for healthcare technology clients generating $85M in new ARR.',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Skills & Technical Tools',
            visible: true,
            items: [
              { name: 'Financial Modeling' },
              { name: 'M&A Due Diligence' },
              { name: 'SQL & Tableau' },
              { name: 'Go-To-Market Strategy' },
              { name: 'P&L Management' },
            ],
          },
        ],
      };

    case 'wallstreet-finance':
      return {
        basics: {
          fullName: 'Victoria Chen, CFA',
          headline: 'Investment Banking Vice President — TMT Coverage',
          email: 'victoria.chen@example.com',
          phone: '+1 (212) 555-0192',
          location: 'New York, NY, USA',
          linkedin: 'https://linkedin.com/in/victoriachencfa',
          summary:
            'CFA charterholder with 7 years of M&A, debt capital markets, and leveraged buyout execution experience totaling $14B+ in closed transaction volume.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Transaction & Banking Experience',
            visible: true,
            items: [
              {
                company: 'Goldstone & Sterling Securities',
                role: 'Vice President, Investment Banking',
                location: 'New York, NY',
                startDate: '2022-01',
                current: true,
                description:
                  '• Led execution on $2.4B cross-border software acquisition, managing valuation, LBO modeling, and buyer syndication.\n• Authored board-level pitchbooks and S-1 IPO roadshow presentations for 6 enterprise cloud issuers.',
              },
              {
                company: 'Atlantic Institutional Advisors',
                role: 'Investment Banking Associate',
                location: 'Chicago, IL',
                startDate: '2019-06',
                endDate: '2021-12',
                description:
                  '• Built DCF, comparable company, and accretion/dilution models across 11 middle-market M&A mandates.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'Wharton School, University of Pennsylvania',
                degree: 'B.S. in Economics (Finance Concentration)',
                location: 'Philadelphia, PA',
                startDate: '2015',
                endDate: '2019',
                description: 'Summa Cum Laude · GPA 3.92/4.0',
              },
            ],
          },
          {
            id: 'cert-1',
            type: 'certifications',
            title: 'Licenses & Credentials',
            visible: true,
            items: [
              { name: 'Chartered Financial Analyst (CFA)', issuer: 'CFA Institute', date: '2022' },
              { name: 'FINRA Series 79 & Series 63', issuer: 'FINRA', date: '2019' },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Core Competencies',
            visible: true,
            items: [
              { name: 'LBO & DCF Valuation' },
              { name: 'Capital IQ / Bloomberg' },
              { name: 'Python & Excel VBA' },
              { name: 'M&A Deal Execution' },
            ],
          },
        ],
      };

    case 'silicon-valley-tech':
      return {
        basics: {
          fullName: 'Ryan Patel',
          headline: 'Senior Distributed Systems & Platform Engineer',
          email: 'ryan.patel@example.dev',
          phone: '+1 (415) 555-0174',
          location: 'San Jose, CA',
          website: 'https://ryanpatel.dev',
          linkedin: 'https://linkedin.com/in/ryanpatel',
          summary:
            'Principal-track backend and infrastructure engineer focused on high-throughput event pipelines, Kubernetes orchestration, and developer productivity platforms.',
        },
        sections: [
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Technical Stack',
            visible: true,
            items: [
              { name: 'Go & Rust', level: 'expert' },
              { name: 'TypeScript & Node.js', level: 'expert' },
              { name: 'Kubernetes & Terraform', level: 'advanced' },
              { name: 'Apache Kafka & Redis', level: 'expert' },
              { name: 'PostgreSQL', level: 'advanced' },
              { name: 'AWS / GCP', level: 'advanced' },
            ],
          },
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Engineering Experience',
            visible: true,
            items: [
              {
                company: 'ScaleStream AI',
                role: 'Staff Infrastructure Engineer',
                location: 'San Francisco, CA',
                startDate: '2023-02',
                current: true,
                description:
                  '• Designed multi-region Kafka ingestion mesh handling 120K events/sec at p99 latency under 18ms.\n• Cut GPU inference cluster idle spend by 34% via custom Kubernetes autoscaler.',
              },
              {
                company: 'CloudForge Systems',
                role: 'Senior Software Engineer',
                location: 'Seattle, WA',
                startDate: '2020-05',
                endDate: '2023-01',
                description:
                  '• Built zero-downtime schema migration engine used across 40+ microservices.',
              },
            ],
          },
          {
            id: 'proj-1',
            type: 'projects',
            title: 'Open Source & Projects',
            visible: true,
            items: [
              {
                name: 'FastQueue Distributed Scheduler',
                url: 'https://github.com/ryanpatel/fastqueue',
                description: 'Raft-backed job scheduler in Go with 1.8K GitHub stars.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'University of California, San Diego',
                degree: 'B.S. in Computer Engineering',
                startDate: '2016',
                endDate: '2020',
              },
            ],
          },
        ],
      };

    case 'compact-single-page':
      return {
        basics: {
          fullName: 'Hannah Kowalski',
          headline: 'Senior Product & Program Manager',
          email: 'hannah.k@example.com',
          phone: '+1 (312) 555-0163',
          location: 'Chicago, IL',
          linkedin: 'https://linkedin.com/in/hannahkowalski',
          summary:
            'Results-driven product leader with 8+ years scaling B2B analytics suites and cross-functional agile delivery teams.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Work Experience',
            visible: true,
            items: [
              {
                company: 'MetricFlow Software',
                role: 'Group Product Manager',
                startDate: '2022-02',
                current: true,
                description:
                  '• Grew enterprise self-serve ARR from $6M to $19M within 24 months across 3 product squads.\n• Launched AI Copilot insights module adopted by 68% of weekly active accounts.',
              },
              {
                company: 'CoreLogistics Tech',
                role: 'Product Manager',
                startDate: '2018-08',
                endDate: '2022-01',
                description:
                  '• Shipped real-time fleet routing portal reducing dispatch manual touchpoints by 42%.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'Northwestern University',
                degree: 'B.A. in Economics & Design',
                startDate: '2014',
                endDate: '2018',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Skills',
            visible: true,
            items: [
              { name: 'Product Strategy' },
              { name: 'SQL & Amplitude' },
              { name: 'A/B Experimentation' },
              { name: 'Roadmapping' },
              { name: 'Agile / Scrum' },
            ],
          },
          {
            id: 'cert-1',
            type: 'certifications',
            title: 'Certifications',
            visible: true,
            items: [{ name: 'Pragmatic Institute Certified', issuer: 'Pragmatic', date: '2021' }],
          },
          {
            id: 'lang-1',
            type: 'languages',
            title: 'Languages',
            visible: true,
            items: [
              { name: 'English', proficiency: 'native' },
              { name: 'Polish', proficiency: 'fluent' },
            ],
          },
        ],
      };

    case 'simple-everyday':
      return {
        basics: {
          fullName: 'David Miller',
          headline: 'Customer Service & Store Operations Associate',
          email: 'david.miller@example.com',
          phone: '+1 (555) 412-7890',
          location: 'Columbus, OH',
          summary:
            'Reliable, friendly, and organized team member with 4 years of retail, cashiering, inventory stocking, and customer support experience. Punctual and quick to learn new tools.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Work History',
            visible: true,
            items: [
              {
                company: 'GreenMart Superstore',
                role: 'Senior Sales & Customer Associate',
                location: 'Columbus, OH',
                startDate: '2022-05',
                current: true,
                description:
                  '• Assisted 100+ shoppers daily with product location, returns, and accurate POS checkout.\n• Trained 6 newly hired associates on inventory scanning and floor safety.',
              },
              {
                company: 'QuickRoute Delivery',
                role: 'Warehouse & Dispatch Helper',
                location: 'Columbus, OH',
                startDate: '2020-09',
                endDate: '2022-04',
                description:
                  '• Sorted 400+ daily parcels accurately and maintained clean, hazard-free loading bays.',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Key Skills',
            visible: true,
            items: [
              { name: 'Customer Communication' },
              { name: 'Cash Handling & POS' },
              { name: 'Inventory Stocking' },
              { name: 'Time Management' },
              { name: 'Microsoft Office' },
              { name: 'Teamwork' },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'Franklin High School',
                degree: 'High School Diploma',
                startDate: '2016',
                endDate: '2020',
              },
            ],
          },
        ],
      };

    case 'fresh-graduate-starter':
      return {
        basics: {
          fullName: 'Ayesha Siddiqui',
          headline: 'Computer Science Graduate | Junior Web Developer',
          email: 'ayesha.siddiqui@example.com',
          phone: '+92 300 5551234',
          location: 'Lahore, Pakistan',
          linkedin: 'https://linkedin.com/in/ayeshasiddiqui',
          summary:
            'Motivated Computer Science graduate eager to contribute clean code, UI polish, and problem-solving skills to an innovative software team.',
        },
        sections: [
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'FAST National University',
                degree: 'B.S. in Computer Science',
                field: 'Software Engineering Track',
                location: 'Lahore',
                startDate: '2022',
                endDate: '2026',
                description: 'CGPA: 3.68 / 4.00 · Dean’s Honor List (3 Semesters)',
              },
            ],
          },
          {
            id: 'proj-1',
            type: 'projects',
            title: 'Academic & Personal Projects',
            visible: true,
            items: [
              {
                name: 'Campus StudyBuddy Portal',
                description: 'Built a Next.js + PostgreSQL peer tutoring scheduler used by 350+ university students.',
              },
              {
                name: 'Smart Expense Tracker Mobile App',
                description: 'Created a Flutter budgeting app with local receipt categorization and monthly charts.',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Technical Skills',
            visible: true,
            items: [
              { name: 'JavaScript & TypeScript' },
              { name: 'React & Next.js' },
              { name: 'Python & SQL' },
              { name: 'Git & GitHub' },
              { name: 'Tailwind CSS' },
              { name: 'REST APIs' },
            ],
          },
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Internships',
            visible: true,
            items: [
              {
                company: 'BrightSpark Digital',
                role: 'Frontend Web Intern',
                startDate: '2025-06',
                endDate: '2025-09',
                description: '• Converted Figma mockups into responsive React components and fixed 25+ UI bugs.',
              },
            ],
          },
        ],
      };

    case 'clean-photo-starter':
      return {
        basics: {
          fullName: 'Clara Bennett',
          headline: 'Primary School Educator & Curriculum Coordinator',
          email: 'clara.bennett@example.com',
          phone: '+44 7700 900412',
          location: 'Manchester, UK',
          photoUrl: '/samples/creative-profile-photo.jpg',
          summary:
            'Warm, patient, and certified educator with 5 years of classroom instruction experience creating engaging lesson plans and inclusive learning environments.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Teaching Experience',
            visible: true,
            items: [
              {
                company: 'Oakwood Primary Academy',
                role: 'Year 4 Class Teacher',
                location: 'Manchester, UK',
                startDate: '2022-09',
                current: true,
                description:
                  '• Delivered differentiated literacy and numeracy lessons for 28 pupils, raising reading attainment by 18%.\n• Organized parent-teacher progress conferences and after-school STEM clubs.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'University of Manchester',
                degree: 'PGCE Primary Education (QTS)',
                startDate: '2020',
                endDate: '2021',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Core Skills',
            visible: true,
            items: [
              { name: 'Curriculum Design' },
              { name: 'Classroom Management' },
              { name: 'SEN Support' },
              { name: 'Safeguarding Certified' },
            ],
          },
        ],
      };

    case 'trades-hospitality-pro':
      return {
        basics: {
          fullName: 'Marco Rossi',
          headline: 'Executive Sous Chef & Kitchen Operations Lead',
          email: 'marco.rossi@example.com',
          phone: '+1 (305) 555-0188',
          location: 'Miami, FL',
          photoUrl: '/photo-test.jpg',
          summary:
            'Hands-on culinary leader with 9 years managing high-volume hotel kitchens, seasonal menu engineering, food safety compliance, and kitchen staff scheduling.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Work Experience',
            visible: true,
            items: [
              {
                company: 'Oceanview Resort & Bistro',
                role: 'Sous Chef',
                location: 'Miami, FL',
                startDate: '2021-04',
                current: true,
                description:
                  '• Supervised a 14-person kitchen brigade serving 350+ covers nightly with consistent plating speed.\n• Cut food waste by 22% through daily inventory audits and seasonal supplier negotiations.',
              },
              {
                company: 'Bella Tavola Kitchen',
                role: 'Line Chef & Grill Lead',
                startDate: '2018-02',
                endDate: '2021-03',
                description: '• Managed grill and saute stations during peak weekend service with 100% health inspection scores.',
              },
            ],
          },
          {
            id: 'cert-1',
            type: 'certifications',
            title: 'Certifications',
            visible: true,
            items: [
              { name: 'ServSafe Food Protection Manager', issuer: 'National Restaurant Assoc.', date: '2023' },
              { name: 'OSHA Kitchen Safety', issuer: 'OSHA', date: '2022' },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Practical Skills',
            visible: true,
            items: [
              { name: 'Menu Costing' },
              { name: 'HACCP Compliance' },
              { name: 'Team Scheduling' },
              { name: 'Vendor Sourcing' },
            ],
          },
          {
            id: 'lang-1',
            type: 'languages',
            title: 'Languages',
            visible: true,
            items: [
              { name: 'English', proficiency: 'fluent' },
              { name: 'Italian', proficiency: 'native' },
              { name: 'Spanish', proficiency: 'conversational' },
            ],
          },
        ],
      };

    case 'uk-london-classic':
      return {
        basics: {
          fullName: 'Charlotte Hughes',
          headline: 'Senior Human Resources Business Partner',
          email: 'charlotte.hughes@example.co.uk',
          phone: '+44 7700 900123',
          location: 'London, United Kingdom',
          linkedin: 'https://linkedin.com/in/charlottehughesuk',
          summary:
            'CIPD Level 7 qualified HR Business Partner with 7 years advising UK technology and professional services firms on talent retention, employee relations, and organisational design.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Employment History',
            visible: true,
            items: [
              {
                company: 'Thames FinTech Group',
                role: 'Senior HR Business Partner',
                location: 'London, UK',
                startDate: '2022-01',
                current: true,
                description:
                  '• Partnered with 4 Engineering and Product VPs across 240 staff on performance cycles and promotion calibration.\n• Reduced voluntary attrition from 16% to 9% via structured career frameworks.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education & Qualifications',
            visible: true,
            items: [
              {
                institution: 'London School of Economics (LSE)',
                degree: 'MSc Human Resources & Organisations',
                location: 'London',
                startDate: '2017',
                endDate: '2018',
              },
            ],
          },
          {
            id: 'ref-1',
            type: 'references',
            title: 'References',
            visible: true,
            items: [
              {
                name: 'Graham Fletcher',
                relationship: 'VP of People',
                company: 'Thames FinTech Group',
                email: 'g.fletcher@example.co.uk',
              },
            ],
          },
        ],
      };

    case 'oxford-academic-cv':
      return {
        basics: {
          fullName: 'Dr. Liam O’Connor, PhD',
          headline: 'Postdoctoral Research Fellow in Computational Biology',
          email: 'liam.oconnor@example.ac.uk',
          phone: '+44 1865 555019',
          location: 'Oxford, United Kingdom',
          website: 'https://scholar.example.org/liamoconnor',
          summary:
            'Computational biologist specializing in single-cell RNA sequencing pipelines, Bayesian spatial transcriptomics, and translational oncology biomarkers.',
        },
        sections: [
          {
            id: 'edu-1',
            type: 'education',
            title: 'Academic Education',
            visible: true,
            items: [
              {
                institution: 'University of Oxford',
                degree: 'DPhil (PhD) in Genomic Medicine & Statistics',
                startDate: '2019',
                endDate: '2023',
              },
              {
                institution: 'Imperial College London',
                degree: 'MRes Bioinformatics',
                startDate: '2018',
                endDate: '2019',
              },
            ],
          },
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Academic Appointments',
            visible: true,
            items: [
              {
                company: 'Wellcome Centre for Human Genetics',
                role: 'Postdoctoral Research Fellow',
                location: 'Oxford, UK',
                startDate: '2023-09',
                current: true,
                description:
                  '• Authored 4 peer-reviewed articles in Nature Methods and Bioinformatics; co-supervised 3 PhD candidates.',
              },
            ],
          },
          {
            id: 'aw-1',
            type: 'awards',
            title: 'Grants & Honors',
            visible: true,
            items: [
              { title: 'Wellcome Early Career Fellowship (£240,000)', issuer: 'Wellcome Trust', date: '2024' },
            ],
          },
        ],
      };

    case 'berlin-euro-modern':
      return {
        basics: {
          fullName: 'Lukas Weber',
          headline: 'Mechatronics & Automation Systems Engineer',
          email: 'lukas.weber@example.de',
          phone: '+49 170 5550194',
          location: 'Berlin, Germany',
          photoUrl: '/photo-test.jpg',
          summary:
            'Precision-focused automation engineer with 5+ years designing PLC robotics cells, industrial IoT telemetry, and ISO-compliant manufacturing lines.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Berufserfahrung / Work History',
            visible: true,
            items: [
              {
                company: 'KraftWerk Robotics GmbH',
                role: 'Senior Automation Engineer',
                location: 'Berlin',
                startDate: '2022-03',
                current: true,
                description:
                  '• Programmed Siemens TIA Portal PLC controllers and KUKA robotic arms across 6 assembly lines.\n• Increased factory OEE efficiency by 19% through predictive vibration analytics.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'TU Berlin',
                degree: 'M.Sc. Mechatronics & Robotics',
                startDate: '2018',
                endDate: '2020',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Technical Skills',
            visible: true,
            items: [
              { name: 'Siemens TIA Portal' },
              { name: 'Python & C++' },
              { name: 'ROS2 Robotics' },
              { name: 'CAD / SolidWorks' },
            ],
          },
          {
            id: 'lang-1',
            type: 'languages',
            title: 'Languages',
            visible: true,
            items: [
              { name: 'German', proficiency: 'native' },
              { name: 'English', proficiency: 'fluent' },
            ],
          },
        ],
      };

    case 'dubai-gulf-executive':
      return {
        basics: {
          fullName: 'Tariq Al-Mansoor',
          headline: 'Regional Commercial Director — MENA & GCC',
          email: 'tariq.almansoor@example.ae',
          phone: '+971 50 555 0142',
          location: 'Dubai, United Arab Emirates',
          photoUrl: '/photo-test.jpg',
          summary:
            'Bilingual executive leader with 10+ years scaling real estate, hospitality, and enterprise distribution networks across the UAE, Saudi Arabia, and Qatar.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Leadership Experience',
            visible: true,
            items: [
              {
                company: 'Crescent Horizon Holdings',
                role: 'Regional Commercial Director',
                location: 'Dubai, UAE',
                startDate: '2021-01',
                current: true,
                description:
                  '• Grew GCC B2B revenue from AED 45M to AED 112M while expanding distribution hubs in Riyadh and Doha.\n• Negotiated strategic government and sovereign enterprise contracts.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'London Business School — Dubai Campus',
                degree: 'Executive MBA',
                startDate: '2018',
                endDate: '2020',
              },
            ],
          },
          {
            id: 'str-1',
            type: 'strengths',
            title: 'Executive Strengths',
            visible: true,
            items: [
              { title: 'GCC Market Expansion', description: 'Deep regulatory & partner network across UAE & KSA.' },
              { title: 'Key Account Negotiation', description: 'Multi-million dirham contract structuring.' },
            ],
          },
          {
            id: 'lang-1',
            type: 'languages',
            title: 'Languages',
            visible: true,
            items: [
              { name: 'Arabic', proficiency: 'native' },
              { name: 'English', proficiency: 'fluent' },
            ],
          },
        ],
      };

    case 'tokyo-asia-structured':
      return {
        basics: {
          fullName: 'Kenji Takahashi',
          headline: 'Supply Chain & Quality Assurance Lead',
          email: 'kenji.takahashi@example.jp',
          phone: '+81 90-5550-0128',
          location: 'Tokyo, Japan',
          photoUrl: '/photo-test.jpg',
          summary:
            'Detail-oriented supply chain and Six Sigma Black Belt specialist with 8 years optimizing semiconductor logistics, ISO 9001 compliance, and supplier QA.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Career History',
            visible: true,
            items: [
              {
                company: 'Nippon Precision Logistics',
                role: 'Quality & Supply Chain Manager',
                location: 'Tokyo',
                startDate: '2020-04',
                current: true,
                description:
                  '• Cut cross-border supplier defect rate from 1.4% to 0.28% across 35 regional vendors.\n• Implemented automated ERP customs documentation tracking.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'Waseda University',
                degree: 'B.Eng. in Industrial & Management Systems',
                startDate: '2014',
                endDate: '2018',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Core Competencies',
            visible: true,
            items: [
              { name: 'Six Sigma Black Belt' },
              { name: 'SAP ERP & Kaizen' },
              { name: 'ISO 9001 Auditing' },
              { name: 'Vendor Logistics' },
            ],
          },
        ],
      };

    case 'corporate-boardroom':
      return {
        basics: {
          fullName: 'Richard Vance',
          headline: 'Chief Operating Officer (COO) — Enterprise SaaS',
          email: 'richard.vance@example.com',
          phone: '+1 (404) 555-0155',
          location: 'Atlanta, GA, USA',
          summary:
            'Seasoned C-suite executive scaling SaaS operations from Series B through $180M ARR, driving EBITDA margin expansion, global GTM alignment, and M&A integration.',
        },
        sections: [
          {
            id: 'str-1',
            type: 'strengths',
            title: 'Boardroom Competencies',
            visible: true,
            items: [
              { title: 'Global P&L Ownership', description: 'Scaled multi-unit P&Ls above $150M with 26% EBITDA.' },
              { title: 'Post-Merger Integration', description: 'Integrated 4 international SaaS acquisitions smoothly.' },
            ],
          },
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Executive Leadership',
            visible: true,
            items: [
              {
                company: 'SummitCloud Enterprise',
                role: 'Chief Operating Officer',
                startDate: '2021-01',
                current: true,
                description:
                  '• Led 420-person global operations, customer success, and revenue ops organization.\n• Improved net dollar retention from 104% to 121% within 6 quarters.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'Emory University — Goizueta Business School',
                degree: 'MBA in Corporate Strategy',
                startDate: '2011',
                endDate: '2013',
              },
            ],
          },
        ],
      };

    case 'management-consultant':
      return {
        basics: {
          fullName: 'Sophia Lindqvist',
          headline: 'Principal Management Consultant — Digital Transformation',
          email: 'sophia.lindqvist@example.com',
          phone: '+46 70 555 0134',
          location: 'Stockholm / London',
          photoUrl: '/samples/creative-profile-photo.jpg',
          summary:
            'Strategy advisor guiding European banking and retail boards on AI operating models, zero-based budgeting, and omnichannel digital growth.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Consulting Experience',
            visible: true,
            items: [
              {
                company: 'Nordic Strategy Partners',
                role: 'Principal Consultant',
                startDate: '2021-06',
                current: true,
                description:
                  '• Directed €25M core banking transformation program delivering 30% faster digital loan underwriting.\n• Led workshops for C-level steering committees across 5 countries.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'Stockholm School of Economics',
                degree: 'M.Sc. in Finance & Strategy',
                startDate: '2016',
                endDate: '2018',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Key Skills',
            visible: true,
            items: [
              { name: 'Operating Model Design' },
              { name: 'Financial Modeling' },
              { name: 'Executive Storytelling' },
              { name: 'Change Leadership' },
            ],
          },
        ],
      };

    case 'legal-healthcare-formal':
      return {
        basics: {
          fullName: 'Dr. Amara Okafor, MD',
          headline: 'Board-Certified Internal Medicine Physician',
          email: 'amara.okafor@example.org',
          phone: '+1 (614) 555-0190',
          location: 'Boston, MA',
          photoUrl: '/samples/creative-profile-photo.jpg',
          summary:
            'Compassionate internal medicine physician with 6 years of inpatient hospitalist care, chronic disease management, and medical resident education.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Clinical Experience',
            visible: true,
            items: [
              {
                company: 'Massachusetts General Medical Group',
                role: 'Attending Internal Medicine Physician',
                startDate: '2021-07',
                current: true,
                description:
                  '• Managed acute inpatient panels averaging 16 complex multi-morbidity patients daily.\n• Spearheaded discharge readmission reduction protocol lowering 30-day readmissions by 14%.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Medical Education & Residency',
            visible: true,
            items: [
              {
                institution: 'Johns Hopkins University School of Medicine',
                degree: 'Doctor of Medicine (MD)',
                startDate: '2014',
                endDate: '2018',
              },
            ],
          },
          {
            id: 'cert-1',
            type: 'certifications',
            title: 'Board Certifications & Licenses',
            visible: true,
            items: [
              { name: 'ABIM Board Certified — Internal Medicine', issuer: 'ABIM', date: '2021' },
              { name: 'ACLS & BLS Provider', issuer: 'AHA', date: '2024' },
            ],
          },
        ],
      };

    case 'nordic-minimal-clean':
      return {
        basics: {
          fullName: 'Freja Holm',
          headline: 'UX Research Lead & Service Designer',
          email: 'freja.holm@example.dk',
          phone: '+45 20 55 01 82',
          location: 'Copenhagen, Denmark',
          website: 'https://frejaholm.design',
          summary:
            'Human-centered service designer simplifying complex civic and fintech workflows through field ethnography, accessibility audits, and design systems.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Experience',
            visible: true,
            items: [
              {
                company: 'NordPay Digital',
                role: 'Lead UX Researcher',
                location: 'Copenhagen',
                startDate: '2022-02',
                current: true,
                description:
                  '• Conducted 80+ moderated accessibility interviews driving WCAG 2.2 AA compliance.\n• Redesigned mobile onboarding flow boosting completion rates from 61% to 84%.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'Copenhagen Institute of Interaction Design',
                degree: 'M.A. Interaction Design',
                startDate: '2018',
                endDate: '2020',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Disciplines',
            visible: true,
            items: [
              { name: 'Design Thinking' },
              { name: 'Usability Testing' },
              { name: 'Figma Prototyping' },
              { name: 'Service Blueprints' },
            ],
          },
        ],
      };

    case 'studio-designer-portfolio':
      return {
        basics: {
          fullName: 'Maya Lin',
          headline: 'Senior Product Designer & Design Systems Architect',
          email: 'maya.lin@example.studio',
          phone: '+1 (206) 555-0133',
          location: 'Seattle, WA',
          website: 'https://mayalin.studio',
          photoUrl: '/samples/creative-profile-photo.jpg',
          summary:
            'Craft-obsessed product designer specializing in multi-platform design systems, interactive motion prototypes, and high-converting SaaS experiences.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Design Experience',
            visible: true,
            items: [
              {
                company: 'Lumina Creative Suite',
                role: 'Senior Product Designer',
                startDate: '2022-04',
                current: true,
                description:
                  '• Built Figma token architecture shared across web, iOS, and Android engineering teams.\n• Redesigned canvas collaboration toolbar elevating daily team sharing by 42%.',
              },
            ],
          },
          {
            id: 'proj-1',
            type: 'projects',
            title: 'Selected Projects',
            visible: true,
            items: [
              {
                name: 'Aura Design System v3',
                description: '140+ accessible React & Figma UI primitives with automated dark mode tokens.',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Skills & Tools',
            visible: true,
            items: [
              { name: 'Figma & Tokens Studio' },
              { name: 'Framer Motion' },
              { name: 'UI Architecture' },
              { name: 'User Research' },
            ],
          },
        ],
      };

    case 'split-banner-modern':
      return {
        basics: {
          fullName: 'Julian Vance',
          headline: 'Growth Marketing Lead & Brand Strategist',
          email: 'julian.vance@example.com',
          phone: '+1 (512) 555-0167',
          location: 'Austin, TX',
          photoUrl: '/photo-test.jpg',
          summary:
            'Data-driven growth marketer scaling B2C and SaaS acquisition channels through lifecycle automation, paid social optimization, and conversion copywriting.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Marketing Experience',
            visible: true,
            items: [
              {
                company: 'Velocity Labs',
                role: 'Head of Growth Marketing',
                startDate: '2021-09',
                current: true,
                description:
                  '• Scaled monthly qualified pipeline 3.4x while lowering blended CAC by 29% across paid & organic funnels.\n• Built automated HubSpot lifecycle journeys increasing trial-to-paid conversion to 18.5%.',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Core Channels',
            visible: true,
            items: [
              { name: 'Paid Acquisition' },
              { name: 'SEO & Content' },
              { name: 'HubSpot & GA4' },
              { name: 'CRO Testing' },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'UT Austin',
                degree: 'B.B.A. in Marketing',
                startDate: '2016',
                endDate: '2020',
              },
            ],
          },
        ],
      };

    case 'bold-editorial-magazine':
      return {
        basics: {
          fullName: 'Elena Rostova',
          headline: 'Creative Director & Editorial Brand Lead',
          email: 'elena.rostova@example.media',
          phone: '+1 (917) 555-0124',
          location: 'Brooklyn, NY',
          website: 'https://elenarostova.com',
          photoUrl: '/samples/creative-profile-photo.jpg',
          summary:
            'Award-winning creative director shaping bold visual storytelling, editorial campaigns, and global brand identities across print, digital media, and luxury commerce.',
        },
        sections: [
          {
            id: 'exp-1',
            type: 'experience',
            title: 'Editorial & Creative Experience',
            visible: true,
            items: [
              {
                company: 'Atelier Modern Media',
                role: 'Creative Director',
                startDate: '2021-03',
                current: true,
                description:
                  '• Directed visual rebrand and digital flagship launch driving 145% growth in organic editorial readership.\n• Managed multidisciplinary studio of 12 photographers, art directors, and copywriters.',
              },
            ],
          },
          {
            id: 'edu-1',
            type: 'education',
            title: 'Education',
            visible: true,
            items: [
              {
                institution: 'Parsons School of Design',
                degree: 'BFA Communication Design',
                startDate: '2014',
                endDate: '2018',
              },
            ],
          },
          {
            id: 'sk-1',
            type: 'skills',
            title: 'Craft & Direction',
            visible: true,
            items: [
              { name: 'Art Direction' },
              { name: 'Typography' },
              { name: 'Brand Strategy' },
              { name: 'Adobe Creative Cloud' },
            ],
          },
        ],
      };

    default:
      return null;
  }
}
