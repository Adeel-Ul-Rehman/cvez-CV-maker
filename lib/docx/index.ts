import type { CvData, CvConfig } from '@/lib/cv/schema';
import { getTemplate } from '@/templates/registry';
import { generateEuropassDocx } from './europass';
import { generateJobhireChronologicalDocx } from './jobhire-chronological';
import { generateJobhireCreativeDocx } from './jobhire-creative';
import { generateAdeelSignatureDocx } from './new-templates';

/**
 * Dispatcher to generate an editable Microsoft Word (.docx) document Buffer
 * for any of the registered CV templates.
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
      const tpl = getTemplate(templateKey);
      const hints = (context.config as any)?.layoutHints || tpl?.layoutHints;
      if (hints?.columns === 2 || hints?.hasSidebar) {
        return await generateJobhireCreativeDocx(context);
      }
      if (hints?.headerStyle === 'centered') {
        return await generateJobhireChronologicalDocx(context);
      }
      if (tpl?.defaultConfig?.showPhoto || context.config?.showPhoto) {
        return await generateEuropassDocx(context);
      }
      return await generateAdeelSignatureDocx(context);
    }
  }
}

export * from './types';
export * from './common';
