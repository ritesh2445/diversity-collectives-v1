import QRCode from 'qrcode';

const DEFAULT_PUBLIC_ORIGIN = 'https://diversitycollective.org';

/**
 * Derive the canonical public URL for a Signature Event or Event.
 * Never returns an /admin URL.
 */
export function getCanonicalPublicEventUrl(evt, origin = DEFAULT_PUBLIC_ORIGIN) {
  const safeOrigin = (origin || DEFAULT_PUBLIC_ORIGIN).replace(/\/+$/, '');
  const slug = String(evt?.slug || evt?.id || '').trim().replace(/^\/+|\/+$/g, '');

  if (evt?.link && typeof evt.link === 'string') {
    const link = evt.link.trim();
    if (link.startsWith('http://') || link.startsWith('https://')) {
      if (!link.includes('/admin')) return link;
    } else if (link.startsWith('/') && !link.startsWith('/admin')) {
      return `${safeOrigin}${link}`;
    }
  }

  return slug ? `${safeOrigin}/events/${slug}` : `${safeOrigin}/events`;
}

/**
 * Generate a high-resolution PNG Data URL for the public event URL.
 */
export async function generateEventQrPngDataUrl(publicUrl, size = 512) {
  return QRCode.toDataURL(publicUrl, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#3B0F44',
      light: '#FFFFFF'
    }
  });
}

/**
 * Generate a crisp vector SVG string for the public event URL.
 */
export async function generateEventQrSvg(publicUrl) {
  return QRCode.toString(publicUrl, {
    type: 'svg',
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#3B0F44',
      light: '#FFFFFF'
    }
  });
}
