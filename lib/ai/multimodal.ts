import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import { env } from '@/lib/env';
import { AiProviderError, AiProviderUnavailable } from './types';
import { classifyAiError, logAiUsage } from './log';

function extractJsonText(raw: string): string {
  const cleaned = raw.trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) return fenced[1].trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

/**
 * Runs structured JSON extraction and analysis directly on a PDF or image buffer
 * using Gemini multimodal inlineData (serverless-safe, zero native OCR deps).
 */
export async function aiCompleteMultimodalJson<T>(params: {
  fileBuffer: Buffer;
  mimeType: string;
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  userId?: string;
  timeoutMs?: number;
  maxTokens?: number;
}): Promise<{ data: T; provider: 'gemini'; model: string }> {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new AiProviderUnavailable('gemini', 'GEMINI_API_KEY is required for PDF/image CV scanning.');
  }

  const startTime = Date.now();
  const modelName = 'gemini-2.5-flash';
  const genAI = new GoogleGenerativeAI(apiKey);
  const timeoutMs = params.timeoutMs ?? 35000;

  try {
    const model = genAI.getGenerativeModel({
      model: modelName,
      systemInstruction: { role: 'system', parts: [{ text: params.systemPrompt }] },
      generationConfig: {
        maxOutputTokens: params.maxTokens ?? 4096,
        temperature: 0.25,
        responseMimeType: 'application/json',
      },
    });

    const apiPromise = model.generateContent([
      {
        inlineData: {
          mimeType: params.mimeType,
          data: params.fileBuffer.toString('base64'),
        },
      },
      { text: params.userPrompt },
    ]);

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Multimodal AI timed out after ${timeoutMs}ms`)), timeoutMs)
    );

    const result = await Promise.race([apiPromise, timeoutPromise]);
    const rawText = result.response.text();
    const jsonStr = extractJsonText(rawText);
    const parsedObj = JSON.parse(jsonStr);
    const validated = params.schema.parse(parsedObj);

    const tokens = result.response.usageMetadata?.totalTokenCount;
    logAiUsage(params.userId, 'parse_resume', 'gemini', modelName, true, tokens, null, Date.now() - startTime);

    return { data: validated, provider: 'gemini', model: modelName };
  } catch (err: any) {
    const code = classifyAiError(err);
    logAiUsage(params.userId, 'parse_resume', 'gemini', modelName, false, null, code, Date.now() - startTime);
    if (err instanceof z.ZodError) {
      throw new AiProviderError('gemini', 'AI returned incomplete structured CV JSON. Please retry.', err, 'INVALID_JSON');
    }
    throw new AiProviderError('gemini', err?.message || 'Multimodal CV extraction failed', err, code);
  }
}
