import { getBrowser, attachSsrfGuard } from './browser';
import { renderCvHtml } from './render-html';
import type { CvData, CvConfig } from '@/lib/cv/schema';

export async function generatePng(cv: {
  templateKey: string;
  data: CvData;
  config: CvConfig;
}): Promise<Buffer> {
  const html = await renderCvHtml(cv);
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await attachSsrfGuard(page);
    // 794px corresponds to 210mm at 96 DPI. deviceScaleFactor 2 produces high-DPI retina output (~1588x2246)
    await page.setViewport({
      width: 794,
      height: 1123,
      deviceScaleFactor: 2,
    });

    await page.setContent(html, { waitUntil: 'load', timeout: 30000 });
    await page.evaluate(async () => {
      if (document.fonts) await document.fonts.ready;
      const imgs = Array.from(document.images);
      await Promise.all(
        imgs.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        })
      );
    });

    const screenshot = await page.screenshot({
      fullPage: true,
      type: 'png',
    });

    return Buffer.from(screenshot);
  } finally {
    await page.close().catch(() => {});
  }
}

export async function generateJpg(cv: {
  templateKey: string;
  data: CvData;
  config: CvConfig;
}): Promise<Buffer> {
  const html = await renderCvHtml(cv);
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await attachSsrfGuard(page);
    await page.setViewport({
      width: 794,
      height: 1123,
      deviceScaleFactor: 2,
    });

    await page.setContent(html, { waitUntil: 'load', timeout: 30000 });
    await page.evaluate(async () => {
      if (document.fonts) await document.fonts.ready;
      const imgs = Array.from(document.images);
      await Promise.all(
        imgs.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        })
      );
    });

    const screenshot = await page.screenshot({
      fullPage: true,
      type: 'jpeg',
      quality: 95,
    });

    return Buffer.from(screenshot);
  } finally {
    await page.close().catch(() => {});
  }
}
