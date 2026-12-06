/**
 * Client-side automatic image compression using HTML5 Canvas (WebP with JPEG fallback).
 * Preserves alpha transparency (WebP), caps max dimensions, and always picks the smaller result
 * so every uploaded photo (Mentors, Gallery, Blogs, Challenges, Logo, Popup, Chat) stays ultra-light.
 */
export function compressImageFileToDataUrl(
  file,
  { maxWidth = 1200, maxHeight = 1200, quality = 0.8 } = {}
) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve('');
      return;
    }

    const readRaw = () => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    };

    const mime = String(file.type || '').toLowerCase();
    // Keep vectors, animated GIFs, or non-images untouched
    if (!mime.startsWith('image/') || mime === 'image/svg+xml' || mime === 'image/gif') {
      readRaw();
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        resolve('');
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          let targetW = img.naturalWidth || img.width;
          let targetH = img.naturalHeight || img.height;
          if (!targetW || !targetH) {
            resolve(rawDataUrl);
            return;
          }

          const scale = Math.min(1, maxWidth / targetW, maxHeight / targetH);
          targetW = Math.max(1, Math.round(targetW * scale));
          targetH = Math.max(1, Math.round(targetH * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, targetW, targetH);

          // Try WebP first (supports alpha transparency & best compression)
          let compressed = '';
          try {
            const webp = canvas.toDataURL('image/webp', quality);
            if (webp.startsWith('data:image/webp')) {
              compressed = webp;
            }
          } catch {}

          // Fallback to JPEG for opaque photos if WebP isn't supported
          if (!compressed) {
            const outMime = mime === 'image/png' ? 'image/png' : 'image/jpeg';
            compressed = canvas.toDataURL(outMime, quality);
          }

          // Always pick whichever is smaller so tiny images never inflate
          resolve(compressed && compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
