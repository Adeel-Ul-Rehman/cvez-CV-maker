import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/middleware';
import { badRequest, handleApiError } from '@/lib/errors';
import { enforceAiRateLimit } from '@/lib/ai/rate-limit';
import { aiCompleteJson, logAiUsage } from '@/lib/ai';
import { aiCompleteMultimodalJson } from '@/lib/ai/multimodal';
import { extractDocxPlainText } from '@/lib/templates/docx-importer';
import { saveUploadedCvForJobs } from '@/lib/jobs/service';
import { extractCvJobProfile } from '@/lib/jobs/matcher';
import {
  validateDocxZipMagicBytes,
  validateImageMagicBytes,
  validatePdfMagicBytes,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

const MAX_CV_FILE_BYTES = 6 * 1024 * 1024;

const parsedJobCvSchema = z.object({
  isCvDocument: z.boolean(),
  detectedDocumentType: z.string().optional().nullable(),
  rejectionReason: z.string().optional().nullable(),
  basics: z
    .object({
      fullName: z.string().optional().nullable(),
      headline: z.string().optional().nullable(),
      location: z.string().optional().nullable(),
      summary: z.string().optional().nullable(),
    })
    .optional(),
  experience: z
    .array(
      z.object({
        company: z.string().optional().nullable(),
        role: z.string().optional().nullable(),
        location: z.string().optional().nullable(),
        description: z.string().optional().nullable(),
      })
    )
    .optional(),
  education: z
    .array(
      z.object({
        degree: z.string().optional().nullable(),
        field: z.string().optional().nullable(),
      })
    )
    .optional(),
  skills: z
    .array(
      z.object({
        name: z.string(),
      })
    )
    .optional(),
});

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

    if (!file && rawTextInput.length < 40) {
      throw badRequest(
        'Upload your CV (.pdf, .docx, or CV image) or paste resume text.',
        'MISSING_CV_INPUT'
      );
    }

    let sourceMode: 'text' | 'multimodal' = 'text';
    let cvText = rawTextInput.slice(0, 20000);
    let mediaBuffer: Buffer | null = null;
    let mediaMimeType = '';
    let uploadName = 'Pasted CV Profile';

    if (file && file.size > 0) {
      if (file.size > MAX_CV_FILE_BYTES) {
        throw badRequest('File exceeds the 6 MB maximum limit.', 'FILE_TOO_LARGE');
      }

      uploadName = (file.name || 'Uploaded CV').slice(0, 120);
      const lowerName = uploadName.toLowerCase();
      const rawBuf = Buffer.from(await file.arrayBuffer());

      if (lowerName.endsWith('.docx')) {
        if (!validateDocxZipMagicBytes(rawBuf)) {
          throw badRequest('Invalid Word (.docx) file.', 'INVALID_FILE_SIGNATURE');
        }
        cvText = extractDocxPlainText(rawBuf);
        if (cvText.replace(/\s+/g, '').length < 35) {
          throw badRequest('The Word document looks empty or unreadable as a CV.', 'INVALID_CV_DOCUMENT');
        }
        sourceMode = 'text';
      } else if (lowerName.endsWith('.pdf')) {
        if (!validatePdfMagicBytes(rawBuf)) {
          throw badRequest('Invalid PDF file.', 'INVALID_FILE_SIGNATURE');
        }
        sourceMode = 'multimodal';
        mediaBuffer = rawBuf;
        mediaMimeType = 'application/pdf';
      } else if (
        lowerName.endsWith('.png') ||
        lowerName.endsWith('.jpg') ||
        lowerName.endsWith('.jpeg') ||
        lowerName.endsWith('.webp')
      ) {
        const expectedMime = lowerName.endsWith('.png')
          ? 'image/png'
          : lowerName.endsWith('.webp')
            ? 'image/webp'
            : 'image/jpeg';

        if (!validateImageMagicBytes(rawBuf, expectedMime)) {
          throw badRequest('Invalid image file. Use PNG, JPG, or WebP.', 'INVALID_FILE_SIGNATURE');
        }
        sourceMode = 'multimodal';
        mediaBuffer = rawBuf;
        mediaMimeType = expectedMime;
      } else {
        throw badRequest('Unsupported file format. Use PDF, DOCX, PNG, JPG, or WebP.', 'UNSUPPORTED_FILE_TYPE');
      }
    }

    const systemPrompt = `You are a strict CV Verification & Job Profile Extractor.
First check if the input is genuinely a CV / Resume. If it is NOT a CV (e.g. selfie, receipt, invoice, random PDF, meme, form):
Return ONLY: {"isCvDocument":false,"detectedDocumentType":"<type>","rejectionReason":"This file looks like a <type>, not a CV or Resume."}

When isCvDocument is true, extract the candidate's target role/headline, city/country location, summary, top work history roles, education, and skills accurately without inventing facts.
Return ONLY valid JSON:
{
  "isCvDocument": true,
  "detectedDocumentType": "CV / Resume",
  "rejectionReason": null,
  "basics": { "fullName": "", "headline": "", "location": "", "summary": "" },
  "experience": [{ "company": "", "role": "", "location": "", "description": "" }],
  "education": [{ "degree": "", "field": "" }],
  "skills": [{ "name": "" }]
}`;

    let aiOut: z.infer<typeof parsedJobCvSchema>;
    let usedProvider = 'gemini';
    let usedModel = 'gemini-2.5-flash';

    if (sourceMode === 'multimodal' && mediaBuffer) {
      const multiRes = await aiCompleteMultimodalJson({
        fileBuffer: mediaBuffer,
        mimeType: mediaMimeType,
        systemPrompt,
        userPrompt: 'Verify whether this document is a CV/Resume and extract its profile JSON for job matching.',
        schema: parsedJobCvSchema,
        userId,
        maxTokens: 1800,
      });
      aiOut = multiRes.data;
      usedProvider = multiRes.provider;
      usedModel = multiRes.model;
    } else {
      const textRes = await aiCompleteJson(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Verify and extract CV JSON:\n\n${cvText}` },
        ],
        {
          userId,
          feature: 'parse_resume',
          temperature: 0.1,
          maxTokens: 1800,
        },
        parsedJobCvSchema
      );
      aiOut = textRes.data;
      usedProvider = textRes.provider;
      usedModel = textRes.model;
      logAiUsage(userId, 'parse_resume', usedProvider, usedModel, true, textRes.tokensUsed, null, Date.now() - startTime);
    }

    if (!aiOut.isCvDocument) {
      throw badRequest(
        aiOut.rejectionReason ||
          `Unrelated file (${aiOut.detectedDocumentType || 'not a CV'}). Please upload a real CV.`,
        'INVALID_CV_DOCUMENT'
      );
    }

    const cvData = {
      basics: {
        fullName: aiOut.basics?.fullName || '',
        headline: aiOut.basics?.headline || '',
        location: aiOut.basics?.location || '',
        summary: aiOut.basics?.summary || '',
      },
      sections: [
        {
          id: 'exp-uploaded',
          type: 'experience',
          title: 'Experience',
          visible: true,
          items: (aiOut.experience || []).slice(0, 6).map((e) => ({
            company: e.company || '',
            role: e.role || '',
            location: e.location || '',
            description: e.description || '',
          })),
        },
        {
          id: 'edu-uploaded',
          type: 'education',
          title: 'Education',
          visible: true,
          items: (aiOut.education || []).slice(0, 4).map((e) => ({
            degree: e.degree || '',
            field: e.field || '',
          })),
        },
        {
          id: 'skills-uploaded',
          type: 'skills',
          title: 'Skills',
          visible: true,
          items: (aiOut.skills || [])
            .filter((s) => s.name?.trim())
            .slice(0, 30)
            .map((s) => ({ name: s.name.trim() })),
        },
      ],
    };

    const preferences = await saveUploadedCvForJobs(userId, uploadName, cvData);

    const extractedProfile = extractCvJobProfile('uploaded', uploadName, cvData, {
      cvSource: 'uploaded',
      preferredLocation: preferences.preferredLocation,
      preferredRole: preferences.preferredRole,
      remoteOnly: preferences.remoteOnly,
      workScope: preferences.workScope,
      openToRelocate: preferences.openToRelocate,
      openToRemote: preferences.openToRemote,
      minMatchScore: preferences.minMatchScore,
    });

    return NextResponse.json({
      ok: true,
      data: {
        preferences,
        extractedProfile,
      },
    });
  } catch (err) {
    if (userId) {
      logAiUsage(
        userId,
        'parse_resume',
        'none',
        'none',
        false,
        null,
        err instanceof Error ? err.message : 'Job CV upload failed',
        Date.now() - startTime
      );
    }
    return handleApiError(err);
  }
}
