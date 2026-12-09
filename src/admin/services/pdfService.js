/**
 * Diversity Collective Ventura County — Admin PDF & Document Service
 * Validation, Client-Side Size Formatting, GitHub Storage & Local Fallback.
 */

import { getApiBase, getFallbackApiBase } from '../../services/liveSync.js';
import { getStoredToken } from './adminClient.js';

export const MAX_PDF_SIZE_BYTES = 15 * 1024 * 1024; // 15 Megabytes

/**
 * Format bytes into human-readable file size (e.g. "340 KB", "2.4 MB")
 */
export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || isNaN(bytes) || bytes <= 0) {
    return 'PDF Document';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

/**
 * Strict PDF File Validator
 * Validates file presence, MIME type, and size limit.
 */
export function validatePdfFile(file, options = {}) {
  const maxBytes = options.maxSizeBytes || (options.maxSizeMb ? options.maxSizeMb * 1024 * 1024 : MAX_PDF_SIZE_BYTES);

  if (!file) {
    return {
      isValid: false,
      error: 'No document file was selected. Please choose a valid PDF.'
    };
  }

  // Handle file name extraction
  const fileName = String(file.name || file.fileName || 'document.pdf');
  const lowerName = fileName.toLowerCase();
  const fileType = String(file.type || '').toLowerCase();

  // Validate extension and MIME type
  const isPdfExtension = lowerName.endsWith('.pdf');
  const isPdfMime = fileType === 'application/pdf' || fileType === 'application/x-pdf';

  if (!isPdfExtension && !isPdfMime) {
    return {
      isValid: false,
      error: `Invalid file type "${fileType || 'unknown'}". Only PDF (.pdf) documents are accepted for sponsorship packets.`
    };
  }

  // Check file size
  const sizeBytes = typeof file.size === 'number' ? file.size : 0;
  if (sizeBytes > maxBytes) {
    const sizeFormatted = formatFileSize(sizeBytes);
    const limitFormatted = formatFileSize(maxBytes);
    return {
      isValid: false,
      error: `File size (${sizeFormatted}) exceeds the maximum allowed limit of ${limitFormatted}. Please compress the PDF.`
    };
  }

  // Sanitize filename for safe URLs and storage
  const cleanBase = fileName
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 60);

  const cleanFileName = `${cleanBase}.pdf`;

  return {
    isValid: true,
    fileName: cleanFileName,
    originalName: fileName,
    sizeBytes,
    sizeFormatted: formatFileSize(sizeBytes),
    mimeType: 'application/pdf'
  };
}

/**
 * Read File or Blob as Base64 Data URL
 */
export function readPdfAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file provided to read.'));

    // If already a data URL or path URL string
    if (typeof file === 'string') {
      return resolve(file);
    }

    const actualFile = (file && typeof file === 'object' && !file.type && !file.size && (file.file || file.blob))
      ? (file.file || file.blob)
      : file;

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read PDF file contents.'));
    reader.onload = (e) => {
      resolve(e.target.result);
    };
    reader.readAsDataURL(actualFile);
  });
}

/**
 * Upload and Store PDF Document
 * Commits directly to GitHub repository if credentials exist,
 * or persists as base64 data URL / object URL locally.
 */
export async function uploadAndStorePdf(file, options = {}) {
  const validation = validatePdfFile(file, options);
  if (!validation.isValid) {
    throw new Error(validation.error);
  }

  const dataUrl = await readPdfAsDataUrl(file);
  const cleanBase64 = String(dataUrl).replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  const token = getStoredToken() || null;

  const postUpload = async (baseUrl, payload) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90000);
    try {
      return await fetch(`${baseUrl}/admin/documents/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        signal: controller.signal,
        body: JSON.stringify(payload)
      });
    } finally {
      clearTimeout(timer);
    }
  };

  const postWithFallback = async (payload) => {
    let res = null;
    let lastError = null;
    try {
      res = await postUpload(getApiBase(), payload);
    } catch (netErr) {
      lastError = netErr;
    }
    if (!res || !res.ok) {
      const fallbackUrl = getFallbackApiBase();
      if (getApiBase() !== fallbackUrl) {
        try {
          res = await postUpload(fallbackUrl, payload);
        } catch (e) {
          if (!lastError) lastError = e;
        }
      }
    }
    if (!res || !res.ok) {
      const errBody = res ? await res.json().catch(() => ({})) : {};
      const msg =
        errBody?.error ||
        (lastError?.name === 'AbortError'
          ? 'PDF upload timed out. Please try again.'
          : lastError?.message) ||
        (res ? `Upload failed (HTTP ${res.status}). Please sign in again and retry.` : 'Unable to reach upload server.');
      throw new Error(msg);
    }
    return res.json().catch(() => ({}));
  };

  // For PDFs > ~900 KB, upload in 400 KB base64 chunks so Worker/Turso never hit body/memory/timeout limits
  const CHUNK_SIZE = 400000;
  let resultData = null;
  if (cleanBase64.length > CHUNK_SIZE * 3) {
    const totalChunks = Math.ceil(cleanBase64.length / CHUNK_SIZE);
    // Chunk 0 deletes old chunks & creates table first
    const firstChunk = cleanBase64.slice(0, CHUNK_SIZE);
    await postWithFallback({
      title: validation.fileName,
      fileName: validation.fileName,
      chunkIndex: 0,
      totalChunks,
      chunkData: firstChunk,
      totalSizeBytes: validation.sizeBytes
    });

    // Upload middle chunks (1 .. totalChunks - 2) in parallel waves of 3
    for (let idx = 1; idx < totalChunks - 1; idx += 3) {
      const wave = [];
      for (let w = idx; w < Math.min(idx + 3, totalChunks - 1); w++) {
        wave.push(
          postWithFallback({
            title: validation.fileName,
            fileName: validation.fileName,
            chunkIndex: w,
            totalChunks,
            chunkData: cleanBase64.slice(w * CHUNK_SIZE, (w + 1) * CHUNK_SIZE),
            totalSizeBytes: validation.sizeBytes
          })
        );
      }
      await Promise.all(wave);
    }

    // Final chunk writes metadata row and returns serving URL
    const lastIdx = totalChunks - 1;
    resultData = await postWithFallback({
      title: validation.fileName,
      fileName: validation.fileName,
      chunkIndex: lastIdx,
      totalChunks,
      chunkData: cleanBase64.slice(lastIdx * CHUNK_SIZE),
      totalSizeBytes: validation.sizeBytes
    });
  } else {
    resultData = await postWithFallback({
      title: validation.fileName,
      fileName: validation.fileName,
      fileData: dataUrl
    });
  }

  if (resultData && resultData.url) {
    return {
      url: resultData.url,
      fileName: resultData.fileName || validation.fileName,
      fileSize: validation.sizeFormatted,
      sizeBytes: validation.sizeBytes,
      provider: 'turso_worker'
    };
  }

  throw new Error('Upload succeeded but server did not return a document URL.');
}
