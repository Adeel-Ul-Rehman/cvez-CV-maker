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

  return (
    <div style={baseCvStyles(ctx)} data-cv-root="true">
      {renderTemplate()}
    </div>
  );
};
