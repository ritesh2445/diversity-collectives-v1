/**
 * Try sharing via Web Share API ONLY if the browser supports attaching an actual image file
 * (e.g. iOS Safari / Android Chrome). Returns true if handled, false to fall back to web intent URLs.
 */
export async function tryNativeImageFileShare({ title, text, url, imageUrl }) {
  if (typeof navigator === 'undefined' || !navigator.share || typeof navigator.canShare !== 'function' || !imageUrl) {
    return false;
  }
  try {
    const absImgUrl = imageUrl.startsWith('/')
      ? `${window.location.origin}${imageUrl}`
      : imageUrl;
    const jpegBlob = await imageToJpegBlob(absImgUrl);
    if (!jpegBlob) return false;
    const file = new File([jpegBlob], 'diversity-collective-card.jpg', { type: 'image/jpeg' });
    if (!navigator.canShare({ files: [file] })) return false;
    await navigator.share({ files: [file], title, text, url });
    return true;
  } catch (err) {
    return err?.name === 'AbortError';
  }
}

/**
 * Share a card/event/photo via Web Share API with an attached JPEG image file when supported
 * (fixes iOS Safari / Facebook iOS share sheet dropping the image when only a URL is passed).
 */
export async function shareCardWithImage({ title, text, url, imageUrl }) {
  if (typeof navigator === 'undefined' || !navigator.share) {
    return false;
  }

  const sharePayload = { title, text, url };

  if (imageUrl && typeof navigator.canShare === 'function' && typeof document !== 'undefined') {
    try {
      const absImgUrl = imageUrl.startsWith('/')
        ? `${window.location.origin}${imageUrl}`
        : imageUrl;
      const jpegBlob = await imageToJpegBlob(absImgUrl);
      if (jpegBlob) {
        const file = new File([jpegBlob], 'diversity-collective-card.jpg', { type: 'image/jpeg' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title, text, url });
          return true;
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError') return true;
      // Fall back to standard URL share below
    }
  }

  try {
    await navigator.share(sharePayload);
    return true;
  } catch (err) {
    return err?.name === 'AbortError';
  }
}

async function imageToJpegBlob(srcUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 3500);

    img.onload = () => {
      clearTimeout(timer);
      try {
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 600) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => resolve(blob || null), 'image/jpeg', 0.9);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };

    img.src = srcUrl;
  });
}
