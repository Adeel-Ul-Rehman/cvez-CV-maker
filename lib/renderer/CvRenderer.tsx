import React from 'react';
import type { RenderContext } from './types';
import { baseCvStyles } from './styles';
import { EuropassTemplate } from '@/components/cv-templates/EuropassTemplate';
import { JobhireChronologicalTemplate } from '@/components/cv-templates/JobhireChronologicalTemplate';
import { JobhireCreativeTemplate } from '@/components/cv-templates/JobhireCreativeTemplate';
import { AdeelSignatureTemplate } from '@/components/cv-templates/AdeelSignatureTemplate';
import { ExecutiveModernPhotoTemplate } from '@/components/cv-templates/ExecutiveModernPhotoTemplate';
import { CreativeProfileTemplate } from '@/components/cv-templates/CreativeProfileTemplate';
import { TealMinimalistTemplate } from '@/components/cv-templates/TealMinimalistTemplate';
import { NavyExecutiveSidebarTemplate } from '@/components/cv-templates/NavyExecutiveSidebarTemplate';
import { DynamicDocxTemplate } from '@/components/cv-templates/DynamicDocxTemplate';
import { AtsAndClassicCollection } from '@/components/cv-templates/collections/AtsAndClassicCollection';
import { SidebarAndEditorialCollection } from '@/components/cv-templates/collections/SidebarAndEditorialCollection';
import { BannerAndRegionalCollection } from '@/components/cv-templates/collections/BannerAndRegionalCollection';
import { PremiumEngineTemplate } from '@/components/cv-templates/collections/PremiumEngineTemplate';
import { PREMIUM_BLUEPRINTS } from '@/templates/premium-80-catalog';

const ATS_AND_CLASSIC_KEYS = new Set([
  'harvard-ivy-ats',
  'wallstreet-finance',
  'silicon-valley-tech',
  'compact-single-page',
  'simple-everyday',
  'fresh-graduate-starter',
  'uk-london-classic',
  'oxford-academic-cv',
  'corporate-boardroom',
  'nordic-minimal-clean',
]);

const SIDEBAR_AND_EDITORIAL_KEYS = new Set([
  'trades-hospitality-pro',
  'berlin-euro-modern',
  'management-consultant',
  'studio-designer-portfolio',
  'bold-editorial-magazine',
]);

const BANNER_AND_REGIONAL_KEYS = new Set([
  'clean-photo-starter',
  'dubai-gulf-executive',
  'tokyo-asia-structured',
  'legal-healthcare-formal',
  'split-banner-modern',
]);

/**
 * Self-contained CV Document Renderer.
 * Dispatches to the appropriate template component and applies strict print/preview styling.
 */
export const CvRenderer: React.FC<RenderContext> = (ctx) => {
  const { templateKey, data, config } = ctx;

  const renderTemplate = () => {
    if (ATS_AND_CLASSIC_KEYS.has(templateKey)) {
      return <AtsAndClassicCollection templateKey={templateKey} data={data} config={config} />;
    }
    if (SIDEBAR_AND_EDITORIAL_KEYS.has(templateKey)) {
      return <SidebarAndEditorialCollection templateKey={templateKey} data={data} config={config} />;
    }
    if (BANNER_AND_REGIONAL_KEYS.has(templateKey)) {
      return <BannerAndRegionalCollection templateKey={templateKey} data={data} config={config} />;
    }
    if (PREMIUM_BLUEPRINTS[templateKey]) {
      return <PremiumEngineTemplate templateKey={templateKey} data={data} config={config} />;
    }

    switch (templateKey) {
      case 'adeel-signature':
        return <AdeelSignatureTemplate data={data} config={config} />;
      case 'executive-modern-photo':
        return <ExecutiveModernPhotoTemplate data={data} config={config} />;
      case 'creative-profile':
        return <CreativeProfileTemplate data={data} config={config} />;
      case 'teal-minimalist':
        return <TealMinimalistTemplate data={data} config={config} />;
      case 'navy-executive-sidebar':
        return <NavyExecutiveSidebarTemplate data={data} config={config} />;
      case 'jobhire-chronological':
        return <JobhireChronologicalTemplate data={data} config={config} />;
      case 'jobhire-creative':
        return <JobhireCreativeTemplate data={data} config={config} />;
      case 'europass':
        return <EuropassTemplate data={data} config={config} />;
      default:
        return <DynamicDocxTemplate data={data} config={config} />;
    }
  };

  const textAlign = (config as any)?.textAlign || 'left';
  const headingStyle = (config as any)?.headingStyle || 'uppercase';
  const photoShape = (config as any)?.photoShape || 'rounded';
  const primaryColor = config?.primaryColor || '#2563EB';

  const liveOverrideCss = `
    [data-cv-root="true"],
    [data-cv-root="true"] *:not(svg):not(path):not(circle):not(rect):not(line):not(polygon) {
      font-family: var(--cv-font) !important;
    }
    [data-cv-root="true"] p,
    [data-cv-root="true"] li,
    [data-cv-root="true"] [data-cv-body="true"] {
      line-height: var(--cv-line-height) !important;
    }
    [data-cv-root="true"][data-text-align="left"] p,
    [data-cv-root="true"][data-text-align="left"] li,
    [data-cv-root="true"][data-text-align="left"] [data-cv-body="true"] {
      text-align: left !important;
    }
    [data-cv-root="true"][data-text-align="justify"] p,
    [data-cv-root="true"][data-text-align="justify"] li,
    [data-cv-root="true"][data-text-align="justify"] [data-cv-body="true"] {
      text-align: justify !important;
    }
    [data-cv-root="true"][data-text-align="center"] p,
    [data-cv-root="true"][data-text-align="center"] li,
    [data-cv-root="true"][data-text-align="center"] [data-cv-body="true"] {
      text-align: center !important;
      justify-content: center !important;
    }
    [data-cv-root="true"][data-text-align="center"] [data-cv-heading="true"] {
      text-align: center !important;
      justify-content: center !important;
    }
    [data-cv-root="true"][data-heading-style="uppercase"] [data-cv-heading="true"] {
      text-transform: uppercase !important;
    }
    [data-cv-root="true"][data-heading-style="capitalize"] [data-cv-heading="true"] {
      text-transform: capitalize !important;
      letter-spacing: 0.25px !important;
    }
    [data-cv-root="true"][data-heading-style="underlined"] [data-cv-heading="true"] {
      text-transform: uppercase !important;
      border-bottom: 2px solid ${primaryColor} !important;
      padding-bottom: 3px !important;
    }
    [data-cv-root="true"][data-heading-style="underlined"] [data-cv-heading="true"][data-cv-dark="true"] {
      border-bottom-color: #ffffff !important;
    }
    [data-cv-root="true"][data-heading-style="bordered"] [data-cv-heading="true"] {
      border-left: 4px solid ${primaryColor} !important;
      border-bottom: none !important;
      padding: 2px 8px !important;
      border-radius: 3px !important;
      background-color: rgba(37, 99, 235, 0.06) !important;
    }
    [data-cv-root="true"][data-heading-style="bordered"] [data-cv-heading="true"][data-cv-dark="true"] {
      border-left-color: #ffffff !important;
      background-color: rgba(255, 255, 255, 0.14) !important;
    }
    [data-cv-root="true"][data-photo-shape="circle"] [data-cv-photo="true"] {
      border-radius: 50% !important;
    }
    [data-cv-root="true"][data-photo-shape="rounded"] [data-cv-photo="true"] {
      border-radius: 10px !important;
    }
    [data-cv-root="true"][data-photo-shape="square"] [data-cv-photo="true"] {
      border-radius: 0px !important;
    }
  `.trim();

  return (
    <div
      style={baseCvStyles(ctx)}
      data-cv-root="true"
      data-text-align={textAlign}
      data-heading-style={headingStyle}
      data-photo-shape={photoShape}
    >
      <style dangerouslySetInnerHTML={{ __html: liveOverrideCss }} />
      {renderTemplate()}
    </div>
  );
};
