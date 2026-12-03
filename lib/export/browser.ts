import fs from 'fs';
import path from 'path';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';
import { env } from '@/lib/env';
import { isPrivateOrInternalHost, isSafeRasterDataUrl } from '@/lib/security';

let cachedBrowser: Browser | null = null;
let browserLaunchPromise: Promise<Browser> | null = null;

/**
 * Detect local Chrome/Edge executable path on development machines.
 */
function findLocalBrowserExecutable(): string {
  if (env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(env.PUPPETEER_EXECUTABLE_PATH)) {
    return env.PUPPETEER_EXECUTABLE_PATH;
  }

  const platform = process.platform;

  if (platform === 'win32') {
    const candidates = [
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      process.env.LOCALAPPDATA
        ? path.join(process.env.LOCALAPPDATA, 'Google\\Chrome\\Application\\chrome.exe')
        : '',
      process.env.PROGRAMFILES
        ? path.join(process.env.PROGRAMFILES, 'Google\\Chrome\\Application\\chrome.exe')
        : '',
      process.env['PROGRAMFILES(X86)']
        ? path.join(process.env['PROGRAMFILES(X86)'], 'Google\\Chrome\\Application\\chrome.exe')
        : '',
    ].filter(Boolean);

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  } else if (platform === 'darwin') {
    const macCandidate = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    if (fs.existsSync(macCandidate)) return macCandidate;
  } else {
    // Linux
    const linuxCandidates = [
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium-browser',
      '/usr/bin/chromium',
    ];
    for (const candidate of linuxCandidates) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  }

  throw new Error(
    'No local Chrome or Chromium executable found. Please install Google Chrome or set PUPPETEER_EXECUTABLE_PATH.'
  );
}

/**
 * Returns a cached Browser instance or launches a new one.
 * Uses @sparticuz/chromium on Vercel/serverless Linux, or local Chrome in development.
 */
export async function getBrowser(): Promise<Browser> {
  if (cachedBrowser && cachedBrowser.connected) {
    return cachedBrowser;
  }
  if (browserLaunchPromise) {
    return browserLaunchPromise;
  }

  browserLaunchPromise = (async () => {
    const isVercel = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_VERSION);
    const isLinuxProd = process.env.NODE_ENV === 'production' && process.platform === 'linux';

    let executablePath: string;
    let defaultArgs: string[] = [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--font-render-hinting=none',
    ];

    if ((isVercel || isLinuxProd) && !env.PUPPETEER_EXECUTABLE_PATH) {
      let chromiumError: any = null;
      try {
        const chromiumMod = await import('@sparticuz/chromium');
        const chromium: any = (chromiumMod as any).default || chromiumMod;

        let resolvedExec = '';
        try {
          resolvedExec = await chromium.executablePath();
        } catch {
          const fallbackBinDir = path.join(process.cwd(), 'node_modules', '@sparticuz', 'chromium', 'bin');
          if (fs.existsSync(fallbackBinDir)) {
            resolvedExec = await chromium.executablePath(fallbackBinDir);
          }
        }

        if (!resolvedExec) {
          throw new Error('Serverless Chromium binary path resolved to empty string.');
        }

        executablePath = resolvedExec;
        const cArgs = Array.isArray(chromium.args) ? chromium.args : [];
        defaultArgs = [
          ...cArgs,
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--font-render-hinting=none',
        ];
      } catch (err: any) {
        chromiumError = err;
        console.error('[Browser] Serverless @sparticuz/chromium initialization failed:', err);
        try {
          executablePath = findLocalBrowserExecutable();
        } catch {
          throw new Error(
            `Headless Chromium failed to initialize in serverless environment: ${chromiumError?.message || 'unknown error'}`
          );
        }
      }
    } else {
      executablePath = findLocalBrowserExecutable();
    }

    try {
      cachedBrowser = await puppeteer.launch({
        args: defaultArgs,
        executablePath,
        headless: true,
      });
    } catch (launchErr: any) {
      cachedBrowser = null;
      throw launchErr;
    }

    return cachedBrowser;
  })();

  try {
    return await browserLaunchPromise;
  } finally {
    browserLaunchPromise = null;
  }
}

/**
 * Intercepts all outbound Puppeteer requests to block SSRF attempts against
 * loopback/private/cloud-metadata IPs, file:// URIs, and unsafe data: payloads.
 */
export async function attachSsrfGuard(page: Page): Promise<void> {
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    const url = request.url();

    if (url === 'about:blank') {
      request.continue();
      return;
    }

    if (url.startsWith('data:')) {
      if (isSafeRasterDataUrl(url) || url.startsWith('data:font/') || url.startsWith('data:text/css')) {
        request.continue();
      } else {
        request.abort('blockedbyclient');
      }
      return;
    }

    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        request.abort('blockedbyclient');
        return;
      }
      if (isPrivateOrInternalHost(parsed.hostname)) {
        request.abort('blockedbyclient');
        return;
      }
      request.continue();
    } catch {
      request.abort('blockedbyclient');
    }
  });
}

/**
 * Closes the cached browser instance if open.
 */
export async function closeBrowser(): Promise<void> {
  if (cachedBrowser) {
    try {
      if (cachedBrowser.connected) {
        await cachedBrowser.close();
      }
    } catch {
      // Ignore close error
    } finally {
      cachedBrowser = null;
    }
  }
}
