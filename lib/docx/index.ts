import type { CvData, CvConfig } from '@/lib/cv/schema';
import { resolveTemplateDefinition } from '@/lib/cv/template-catalog';
import { generateEuropassDocx } from './europass';
import { generateJobhireChronologicalDocx } from './jobhire-chronological';
import { generateJobhireCreativeDocx } from './jobhire-creative';
import { generateAdeelSignatureDocx } from './new-templates';
import { generateUniversalDocx } from './universal-docx';

/**
 * Dispatcher to generate an editable Microsoft Word (.docx) document Buffer
 * faithfully matched to every built-in and imported CV template.
 */
export async function generateDocx(
  templateKey: string,
  cv: { data: CvData; config: CvConfig }
): Promise<Buffer> {
  const context = { data: cv.data, config: cv.config };

  switch (templateKey) {
    case 'adeel-signature':
      return await generateAdeelSignatureDocx(context);
    case 'jobhire-chronological':
      return await generateJobhireChronologicalDocx(context);
    case 'jobhire-creative':
      return await generateJobhireCreativeDocx(context);
    case 'europass':
      return await generateEuropassDocx(context);
    default: {
      const templateDef = await resolveTemplateDefinition(templateKey, { includeInactive: true }).catch(() => undefined);
      return await generateUniversalDocx(templateKey, context, templateDef);
    }
  }
}

export * from './types';
export * from './common';
