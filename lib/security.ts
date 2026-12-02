/**
 * Escapes HTML special characters to prevent XSS in server-rendered HTML templates.
 */
export function escapeHtml(str: string | null | undefined): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Checks whether an IPv4/IPv6 address or hostname belongs to loopback, link-local,
 * or private network ranges (SSRF protection).
 */
export function isPrivateOrInternalHost(hostname: string): boolean {
  const host = (hostname || '').toLowerCase().replace(/^\[|\]$/g, '').trim();
  if (!host) return true;

  if (
    host === 'localhost' ||
    host === 'ip6-localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    host === '::' ||
    host === '::1'
  ) {
    return true;
  }

  // Handle IPv4-mapped IPv6 like ::ffff:127.0.0.1
  const cleanHost = host.startsWith('::ffff:') ? host.slice(7) : host;

  const ipv4Match = cleanHost.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = parseInt(ipv4Match[1], 10);
    const b = parseInt(ipv4Match[2], 10);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // Cloud metadata / link-local
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }

  if (
    cleanHost.includes(':') &&
    (cleanHost === '::1' ||
      cleanHost.startsWith('fc') ||
      cleanHost.startsWith('fd') ||
      cleanHost.startsWith('fe80'))
  ) {
    return true;
  }

  return false;
}

/**
 * Validates strictly raster (PNG/JPEG/WebP/GIF) base64 Data URIs.
 * Explicitly rejects SVG data URIs (data:image/svg+xml) which can harbor scripts.
 */
export function isSafeRasterDataUrl(val: string): boolean {
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(val.trim());
}

/**
 * Validates photoUrl for CV basics: allows safe local "/" paths (not "//"),
 * public http(s) URLs (no private/loopback SSRF hosts), or safe raster data URIs.
 */
export function isSafePhotoUrl(val: string): boolean {
  const trimmed = (val || '').trim();
  if (!trimmed) return true;

  // Reject protocol-relative //evil.com and allow local /path
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }

  if (trimmed.startsWith('data:')) {
    return isSafeRasterDataUrl(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    return !isPrivateOrInternalHost(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Validates raw uploaded image binary magic bytes against claimed MIME type.
 */
export function validateImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (!buf || buf.length < 12) return false;

  if (mimeType === 'image/png') {
    // 89 50 4E 47 0D 0A 1A 0A
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }

  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    // FF D8 FF
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }

  if (mimeType === 'image/webp') {
    // "RIFF" .... "WEBP"
    return (
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP'
    );
  }

  return false;
}

/**
 * Verifies ZIP/DOCX PK\x03\x04 magic signature.
 */
export function validateDocxZipMagicBytes(buf: Buffer): boolean {
  if (!buf || buf.length < 4) return false;
  return buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05);
}

/**
 * Verifies PDF "%PDF-" magic bytes signature.
 */
export function validatePdfMagicBytes(buf: Buffer): boolean {
  if (!buf || buf.length < 5) return false;
  const header = buf.subarray(0, 16).toString('ascii');
  return header.includes('%PDF-');
}

/**
 * Prevents open redirects by ensuring redirect targets stay inside our own origin path.
 */
export function sanitizeInternalRedirect(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  return trimmed;
}

/**
 * Strictly validates external job/apply/logo URLs so only public http(s) URLs are persisted or rendered.
 * Rejects javascript:, data:, file:, relative links, and loopback/private SSRF targets.
 */
export function isSafeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (isPrivateOrInternalHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Strips arbitrary/untrusted HTML tags from third-party job descriptions into clean readable text.
 */
export function stripUnsafeHtmlToText(raw: string | null | undefined, maxLength = 8000): string {
  if (!raw || typeof raw !== 'string') return '';
  const withNewlines = raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|section|article)>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/li>/gi, '')
    .replace(/<[^>]+>/g, ' ');

  const decoded = withNewlines
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (decoded.length > maxLength) {
    return `${decoded.slice(0, maxLength).trimEnd()}...`;
  }
  return decoded;
}
