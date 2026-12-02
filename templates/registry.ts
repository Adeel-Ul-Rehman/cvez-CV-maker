import type { TemplateDefinition } from '@/types';
export type { TemplateDefinition };
import { europassTemplate } from './europass/definition';
import { jobhireChronologicalTemplate } from './jobhire-chronological/definition';
import { jobhireCreativeTemplate } from './jobhire-creative/definition';
import { adeelSignatureTemplate } from './adeel-signature/definition';
import { executiveModernPhotoTemplate } from './executive-modern-photo/definition';
import { creativeProfileTemplate } from './creative-profile/definition';
import { tealMinimalistTemplate } from './teal-minimalist/definition';
import { navyExecutiveSidebarTemplate } from './navy-executive-sidebar/definition';
import { EXTENDED_TEMPLATES } from './catalog-definitions';
import { PREMIUM_80_TEMPLATES } from './premium-80-catalog';

export const TEMPLATES: TemplateDefinition[] = [
  adeelSignatureTemplate,
  executiveModernPhotoTemplate,
  creativeProfileTemplate,
  tealMinimalistTemplate,
  navyExecutiveSidebarTemplate,
  europassTemplate,
  jobhireChronologicalTemplate,
  jobhireCreativeTemplate,
  ...EXTENDED_TEMPLATES,
  ...PREMIUM_80_TEMPLATES,
];

export const TEMPLATE_KEYS = TEMPLATES.map((t) => t.key);

export type TemplateKey = string;

export function getTemplate(key: string): TemplateDefinition | undefined {
  return TEMPLATES.find((template) => template.key === key);
}

/**
 * Returns true if the template is designed with a profile picture slot.
 */
export function templateSupportsPhoto(key: string): boolean {
  const tpl = getTemplate(key);
  if (!tpl) return false;
  return Boolean(tpl.defaultConfig?.showPhoto);
}
