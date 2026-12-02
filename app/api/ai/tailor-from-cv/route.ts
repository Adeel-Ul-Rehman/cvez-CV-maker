import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/middleware';
import { badRequest, handleApiError } from '@/lib/errors';
import { enforceAiRateLimit } from '@/lib/ai/rate-limit';
import { aiCompleteJson, logAiUsage } from '@/lib/ai';
import { aiCompleteMultimodalJson } from '@/lib/ai/multimodal';
import { extractDocxPlainText } from '@/lib/templates/docx-importer';
import { getMergedTemplateCatalog } from '@/lib/cv/template-catalog';
import {
  validateDocxZipMagicBytes,
  validateImageMagicBytes,
  validatePdfMagicBytes,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

const MAX_CV_FILE_BYTES = 6 * 1024 * 1024; // 6 MB limit

const tailorAiOutputSchema = z.object({
  isCvDocument: z.boolean(),
  detectedDocumentType: z.string().optional().nullable(),
  rejectionReason: z.string().optional().nullable(),
  suggestedTitle: z.string().optional().nullable(),
  recommendedTemplateKey: z.string().optional().nullable(),
  templateReason: z.string().optional().nullable(),
  matchEstimate: z
    .object({
      currentScore: z.number().min(0).max(100).optional(),
      tailoredScore: z.number().min(0).max(100).optional(),
      summary: z.string().optional(),
    })
    .optional(),
  basics: z
    .object({
      fullName: z.string().optional().nullable(),
      headline: z.string().optional().nullable(),
      email: z.string().optional().nullable(),
      phone: z.string().optional().nullable(),
      location: z.string().optional().nullable(),
      website: z.string().optional().nullable(),
      linkedin: z.string().optional().nullable(),
      summary: z.string().optional().nullable(),
    })
    .optional(),
  experience: z
    .array(
      z.object({
        company: z.string(),
        role: z.string(),
        startDate: z.string().optional().nullable(),
        endDate: z.string().optional().nullable(),
        current: z.boolean().optional().nullable(),
        location: z.string().optional().nullable(),
        description: z.string().optional().nullable(),
      })
    )
    .optional(),
  education: z
    .array(
      z.object({
        institution: z.string(),
        degree: z.string(),
        field: z.string().optional().nullable(),
        startDate: z.string().optional().nullable(),
        endDate: z.string().optional().nullable(),
        current: z.boolean().optional().nullable(),
        location: z.string().optional().nullable(),
        description: z.string().optional().nullable(),
      })
    )
    .optional(),
  skills: z
    .array(
      z.object({
        name: z.string(),
        level: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).optional().nullable(),
        description: z.string().optional().nullable(),
      })
    )
    .optional(),
  projects: z
    .array(
      z.object({
        name: z.string(),
        url: z.string().optional().nullable(),
        description: z.string().optional().nullable(),
        startDate: z.string().optional().nullable(),
        endDate: z.string().optional().nullable(),
      })
    )
    .optional(),
  certifications: z
    .array(
      z.object({
        name: z.string(),
        issuer: z.string().optional().nullable(),
        date: z.string().optional().nullable(),
        url: z.string().optional().nullable(),
      })
    )
    .optional(),
  languages: z
    .array(
      z.object({
        name: z.string(),
        proficiency: z.string().optional().nullable(),
      })
    )
    .optional(),
  interests: z
    .array(
      z.object({
        name: z.string(),
        description: z.string().optional().nullable(),
      })
    )
    .optional(),
  missingSkills: z
    .array(
      z.object({
        name: z.string(),
        importance: z.enum(['high', 'medium']).optional(),
        reason: z.string().optional().nullable(),
      })
    )
    .optional(),
  missingDetails: z.array(z.string()).optional(),
});

function sanitizeHttpUrl(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const normalized =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : trimmed.includes('.') && !trimmed.includes(' ')
      ? `https://${trimmed}`
      : '';
  if (!normalized) return '';
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 200);
    }
  } catch {
    // ignore invalid URL
  }
  return '';
}

function sanitizeEmail(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim().slice(0, 120);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : '';
}

function normalizeProficiency(raw?: string | null): 'basic' | 'conversational' | 'fluent' | 'native' {
  const v = (raw || '').toLowerCase();
  if (v.includes('native') || v.includes('c2') || v.includes('mother')) return 'native';
  if (v.includes('fluent') || v.includes('c1') || v.includes('proficient')) return 'fluent';
  if (v.includes('basic') || v.includes('beginner') || v.includes('a1') || v.includes('a2')) return 'basic';
  return 'conversational';
}

function clamp(raw?: string | null, max = 100): string {
  if (!raw) return '';
  return raw.trim().slice(0, max);
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  let userId = '';

  try {
    const authUser = await requireAuth(req);
    userId = authUser.userId;

    enforceAiRateLimit(userId, 'parse_resume');

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const rawTextInput = String(formData.get('rawText') || '').trim();
    const jobDescription = String(formData.get('jobDescription') || '').trim();
    const extraNotes = String(formData.get('extraNotes') || '').trim();

    if (jobDescription.length < 30 || jobDescription.length > 8000) {
      throw badRequest(
        'Please provide a target Job Description (30 to 8,000 characters).',
        'INVALID_JOB_DESCRIPTION'
      );
    }

    if (!file && rawTextInput.length < 40) {
      throw badRequest(
        'Please upload your CV (.pdf, .docx, or CV image) or paste your resume text.',
        'MISSING_CV_INPUT'
      );
    }

    // Detect mode: Word/Text vs Multimodal PDF/Image
    let sourceMode: 'text' | 'multimodal' = 'text';
    let cvText = rawTextInput.slice(0, 24000);
    let mediaBuffer: Buffer | null = null;
    let mediaMimeType = '';

    if (file && file.size > 0) {
      if (file.size > MAX_CV_FILE_BYTES) {
        throw badRequest('Uploaded CV file exceeds the 6 MB maximum size limit.', 'FILE_TOO_LARGE');
      }

      const fileName = (file.name || '').toLowerCase();
      const rawBuf = Buffer.from(await file.arrayBuffer());

      if (fileName.endsWith('.docx')) {
        if (!validateDocxZipMagicBytes(rawBuf)) {
          throw badRequest('Invalid Word (.docx) file signature.', 'INVALID_FILE_SIGNATURE');
        }
        cvText = extractDocxPlainText(rawBuf);
        if (cvText.replace(/\s+/g, '').length < 35) {
          throw badRequest(
            'The uploaded Word file appears empty or unreadable as a CV. Please upload a valid resume.',
            'INVALID_CV_DOCUMENT'
          );
        }
        sourceMode = 'text';
      } else if (fileName.endsWith('.pdf')) {
        if (!validatePdfMagicBytes(rawBuf)) {
          throw badRequest('Invalid PDF file signature.', 'INVALID_FILE_SIGNATURE');
        }
        sourceMode = 'multimodal';
        mediaBuffer = rawBuf;
        mediaMimeType = 'application/pdf';
      } else if (
        fileName.endsWith('.png') ||
        fileName.endsWith('.jpg') ||
        fileName.endsWith('.jpeg') ||
        fileName.endsWith('.webp')
      ) {
        const expectedMime = fileName.endsWith('.png')
          ? 'image/png'
          : fileName.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg';

        if (!validateImageMagicBytes(rawBuf, expectedMime)) {
          throw badRequest(
            'Invalid or corrupted image file. Only PNG, JPG, and WebP images are supported.',
            'INVALID_FILE_SIGNATURE'
          );
        }
        sourceMode = 'multimodal';
        mediaBuffer = rawBuf;
        mediaMimeType = expectedMime;
      } else {
        throw badRequest(
          'Unsupported file format. Please upload a .pdf, .docx, .png, .jpg, or .webp CV file.',
          'UNSUPPORTED_FILE_TYPE'
        );
      }
    }

    // Build concise representative template catalog index for accurate selection
    const fullCatalog = await getMergedTemplateCatalog();
    const sampledCatalog = fullCatalog
      .filter((_, idx) => idx < 28 || idx % 3 === 0)
      .slice(0, 42)
      .map((t) => `${t.key} (${t.category}${t.isAts ? ', ATS' : ''}${t.supportsPhoto ? ', Photo' : ', No-Photo'})`)
      .join('\n');

    const systemPrompt = `You are a strict CV Verification, Extraction & Career Tailoring AI.

FIRST AND MOST IMPORTANT RULE — VERIFY AUTHENTIC CV DOCUMENT:
Determine whether the supplied document/image/text is an actual CV / Resume / Professional Career Profile of a person.
If it is ANYTHING ELSE (e.g., selfie, portrait photo with no resume text, receipt, invoice, academic transcript/marksheet with no career CV layout, textbook page, meme, code file, blank document, contract, letter, or landscape image):
Return ONLY:
{
  "isCvDocument": false,
  "detectedDocumentType": "<clear short description, e.g. 'Store Invoice' or 'Portrait Selfie'>",
  "rejectionReason": "This file appears to be a <type> rather than a CV or Resume. Please upload a clear CV/Resume (.pdf, .docx, or photo of your CV)."
}

SECOND RULE — STRICT TRUTHFULNESS WHEN isCvDocument IS true:
- Extract all real details from the CV accurately (basics, experience, education, skills, projects, certifications, languages, interests).
- Reword ONLY the candidate's headline, summary, and experience bullets to align clearly with the target job description using strong action verbs and measurable phrasing where metrics exist in their CV.
- NEVER fabricate companies, job titles, dates, degrees, or unverified metrics.
- Any important skill or keyword required by the Job Description that does NOT appear in the candidate's CV MUST go into "missingSkills" (never silently added to "skills")!
- Any essential missing contact details (e.g. "Phone number", "Location", "Email address", "LinkedIn URL") should be listed in "missingDetails".
- Pick the single best "recommendedTemplateKey" from the PROVIDED TEMPLATE LIST matching the industry, formality, and ATS expectations of the target job (prefer clean ATS templates for US/corporate/engineering/finance, Europass/EU for European roles, Academic for research/university, Creative/Modern for design/marketing).

Return ONLY valid JSON using these exact property names when isCvDocument is true:
{
  "isCvDocument": true,
  "detectedDocumentType": "CV / Resume",
  "rejectionReason": null,
  "suggestedTitle": "Role Name - Company",
  "recommendedTemplateKey": "<exact key from catalog list>",
  "templateReason": "<why this template suits the role>",
  "matchEstimate": { "currentScore": 62, "tailoredScore": 86, "summary": "<short explanation>" },
  "basics": {
    "fullName": "", "headline": "", "email": "", "phone": "",
    "location": "", "website": "", "linkedin": "", "summary": ""
  },
  "experience": [
    { "company": "", "role": "", "startDate": "", "endDate": "", "current": false, "location": "", "description": "• bullet 1\n• bullet 2" }
  ],
  "education": [
    { "institution": "", "degree": "", "field": "", "startDate": "", "endDate": "", "current": false, "location": "", "description": "" }
  ],
  "skills": [
    { "name": "", "level": "intermediate", "description": null }
  ],
  "projects": [
    { "name": "", "url": "", "description": "", "startDate": "", "endDate": "" }
  ],
  "certifications": [
    { "name": "", "issuer": "", "date": "", "url": "" }
  ],
  "languages": [
    { "name": "", "proficiency": "fluent" }
  ],
  "interests": [
    { "name": "", "description": null }
  ],
  "missingSkills": [
    { "name": "<keyword missing from CV>", "importance": "high", "reason": "<why job asks for it>" }
  ],
  "missingDetails": ["Phone number"]
}`;

    const userPrompt = `ACTIVE TEMPLATE CATALOG:
${sampledCatalog}

TARGET JOB DESCRIPTION:
${jobDescription}

${extraNotes ? `CANDIDATE EXTRA NOTES / UPDATES:\n${extraNotes}\n` : ''}
${sourceMode === 'text' ? `UPLOADED CV TEXT:\n${cvText}` : 'Inspect the attached PDF or CV image carefully: first verify it is a genuine CV/Resume, then extract and tailor it to the target job above.'}`;

    let aiOut: z.infer<typeof tailorAiOutputSchema>;
    let usedProvider = 'gemini';
    let usedModel = 'gemini-2.5-flash';

    if (sourceMode === 'multimodal' && mediaBuffer) {
      const multiRes = await aiCompleteMultimodalJson({
        fileBuffer: mediaBuffer,
        mimeType: mediaMimeType,
        systemPrompt,
        userPrompt,
        schema: tailorAiOutputSchema,
        userId,
        maxTokens: 4096,
      });
      aiOut = multiRes.data;
      usedProvider = multiRes.provider;
      usedModel = multiRes.model;
    } else {
      const textRes = await aiCompleteJson(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        {
          userId,
          feature: 'parse_resume',
          temperature: 0.25,
          maxTokens: 4096,
        },
        tailorAiOutputSchema
      );
      aiOut = textRes.data;
      usedProvider = textRes.provider;
      usedModel = textRes.model;
      logAiUsage(userId, 'parse_resume', usedProvider, usedModel, true, textRes.tokensUsed, null, Date.now() - startTime);
    }

    // Reject non-CV documents clearly
    if (!aiOut.isCvDocument) {
      throw badRequest(
        aiOut.rejectionReason ||
          `The uploaded file appears to be "${aiOut.detectedDocumentType}" rather than a CV/Resume. Please upload an authentic CV.`,
        'INVALID_CV_DOCUMENT'
      );
    }

    // Resolve recommended template against real catalog
    const chosenTpl =
      fullCatalog.find((t) => t.key === aiOut.recommendedTemplateKey) ||
      fullCatalog.find((t) => t.key === 'harvard-ivy-ats') ||
      fullCatalog[0];

    const b = aiOut.basics || {};
    const sanitizedBasics = {
      fullName: clamp(b.fullName, 100) || 'Your Name',
      headline: clamp(b.headline, 160),
      email: sanitizeEmail(b.email),
      phone: clamp(b.phone, 30),
      location: clamp(b.location, 100),
      website: sanitizeHttpUrl(b.website),
      linkedin: sanitizeHttpUrl(b.linkedin),
      summary: clamp(b.summary, 2000),
      photoUrl: '',
    };

    const sections: any[] = [];
    const expItems = (aiOut.experience || [])
      .filter((e) => e.company?.trim() && e.role?.trim())
      .slice(0, 12)
      .map((e) => ({
        company: clamp(e.company, 100),
        role: clamp(e.role, 100),
        startDate: clamp(e.startDate, 30) || '2022',
        endDate: e.endDate ? clamp(e.endDate, 30) : '',
        current: Boolean(e.current),
        location: clamp(e.location, 100),
        description: clamp(e.description, 2000),
      }));
    if (expItems.length > 0) {
      sections.push({
        id: `sec-exp-${Date.now()}`,
        type: 'experience',
        title: 'Work Experience',
        visible: true,
        items: expItems,
      });
    }

    const eduItems = (aiOut.education || [])
      .filter((ed) => ed.institution?.trim() && ed.degree?.trim())
      .slice(0, 8)
      .map((ed) => ({
        institution: clamp(ed.institution, 100),
        degree: clamp(ed.degree, 100),
        field: clamp(ed.field, 100),
        startDate: clamp(ed.startDate, 30) || '2018',
        endDate: ed.endDate ? clamp(ed.endDate, 30) : '',
        current: Boolean(ed.current),
        location: clamp(ed.location, 100),
        description: clamp(ed.description, 2000),
      }));
    if (eduItems.length > 0) {
      sections.push({
        id: `sec-edu-${Date.now()}`,
        type: 'education',
        title: 'Education',
        visible: true,
        items: eduItems,
      });
    }

    const skillItems = (aiOut.skills || [])
      .filter((s) => s.name?.trim())
      .slice(0, 30)
      .map((s) => ({
        name: clamp(s.name, 120),
        level: s.level || null,
        description: clamp(s.description, 400) || null,
      }));
    if (skillItems.length > 0) {
      sections.push({
        id: `sec-skills-${Date.now()}`,
        type: 'skills',
        title: 'Skills',
        visible: true,
        items: skillItems,
      });
    }

    const projItems = (aiOut.projects || [])
      .filter((p) => p.name?.trim())
      .slice(0, 10)
      .map((p) => ({
        name: clamp(p.name, 100),
        url: sanitizeHttpUrl(p.url),
        description: clamp(p.description, 2000),
        startDate: clamp(p.startDate, 30),
        endDate: clamp(p.endDate, 30),
      }));
    if (projItems.length > 0) {
      sections.push({
        id: `sec-proj-${Date.now()}`,
        type: 'projects',
        title: 'Projects',
        visible: true,
        items: projItems,
      });
    }

    const certItems = (aiOut.certifications || [])
      .filter((c) => c.name?.trim())
      .slice(0, 10)
      .map((c) => ({
        name: clamp(c.name, 100),
        issuer: clamp(c.issuer, 100),
        date: clamp(c.date, 30),
        url: sanitizeHttpUrl(c.url),
      }));
    if (certItems.length > 0) {
      sections.push({
        id: `sec-certs-${Date.now()}`,
        type: 'certifications',
        title: 'Certifications',
        visible: true,
        items: certItems,
      });
    }

    const langItems = (aiOut.languages || [])
      .filter((l) => l.name?.trim())
      .slice(0, 10)
      .map((l) => ({
        name: clamp(l.name, 80),
        proficiency: normalizeProficiency(l.proficiency),
      }));
    if (langItems.length > 0) {
      sections.push({
        id: `sec-lang-${Date.now()}`,
        type: 'languages',
        title: 'Languages',
        visible: true,
        items: langItems,
      });
    }

    const interestItems = (aiOut.interests || [])
      .filter((i) => i.name?.trim())
      .slice(0, 12)
      .map((i) => ({
        name: clamp(i.name, 100),
        description: clamp(i.description, 500) || null,
      }));
    if (interestItems.length > 0) {
      sections.push({
        id: `sec-int-${Date.now()}`,
        type: 'interests',
        title: 'Interests',
        visible: true,
        items: interestItems,
      });
    }

    const computedMissingDetails = Array.from(
      new Set([
        ...(aiOut.missingDetails || []),
        ...(!sanitizedBasics.email ? ['Email address'] : []),
        ...(!sanitizedBasics.phone ? ['Phone number'] : []),
        ...(!sanitizedBasics.location ? ['City / Location'] : []),
      ])
    ).slice(0, 6);

    const suggestedTitle =
      clamp(aiOut.suggestedTitle, 90) ||
      `${sanitizedBasics.headline || sanitizedBasics.fullName} — Tailored CV`.slice(0, 90);

    return NextResponse.json({
      ok: true,
      data: {
        provider: usedProvider,
        model: usedModel,
        suggestedTitle,
        recommendedTemplate: {
          key: chosenTpl.key,
          name: chosenTpl.name,
          category: chosenTpl.category,
          supportsPhoto: chosenTpl.supportsPhoto,
          reason:
            aiOut.templateReason ||
            `Selected "${chosenTpl.name}" (${chosenTpl.category}) for clean ATS hierarchy matching this role.`,
          defaultConfig: chosenTpl.defaultConfig,
          layoutHints: chosenTpl.layoutHints,
        },
        matchEstimate: {
          currentScore: Number(aiOut.matchEstimate?.currentScore ?? 62),
          tailoredScore: Number(aiOut.matchEstimate?.tailoredScore ?? 86),
          summary:
            aiOut.matchEstimate?.summary ||
            'Summary and experience bullets tailored to align with target role terminology.',
        },
        parsed: {
          basics: sanitizedBasics,
          sections,
        },
        missingSkills: (aiOut.missingSkills || [])
          .filter((ms) => ms.name?.trim())
          .slice(0, 12)
          .map((ms) => ({
            name: ms.name,
            importance: ms.importance || 'medium',
            reason: ms.reason || null,
          })),
        missingDetails: computedMissingDetails,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
