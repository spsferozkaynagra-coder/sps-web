/**
 * Processes an uploaded signature image (PNG, JPG, WebP, etc.) on the client:
 * - Preserves existing alpha transparency on clean PNG signatures
 * - Gently removes white/light paper backgrounds on scanned or camera photos
 * - Auto-trims blank margins around the ink strokes for crisp CR80 card placement
 * - Exports a compact transparent PNG data URL guaranteed to stay lightweight
 */
export function processSignatureImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image file selected.'));
      return;
    }
    const mime = (file.type || '').toLowerCase();
    const isSvg = mime.includes('svg') || file.name.toLowerCase().endsWith('.svg');
    if (isSvg) {
      reject(new Error('SVG files are not allowed for security. Please select a PNG, JPG, or WebP photo.'));
      return;
    }
    if (mime && !mime.startsWith('image/')) {
      reject(new Error('Please select an image file (PNG, JPG, or WebP).'));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('Signature image must be smaller than 15 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image. Please try a PNG or JPG photo.'));
      img.onload = () => {
        try {
          const maxInputW = 800;
          const maxInputH = 400;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) {
            reject(new Error('Invalid image dimensions.'));
            return;
          }
          const scale = Math.min(1, maxInputW / w, maxInputH / h);
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));

          const work = document.createElement('canvas');
          work.width = w;
          work.height = h;
          const ctx = work.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas is unavailable in this browser.'));
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);

          const imageData = ctx.getImageData(0, 0, w, h);
          const data = imageData.data;

          // Detect if the uploaded image already has meaningful transparency
          let transparentPixels = 0;
          const step = Math.max(1, Math.floor((w * h) / 4000));
          let sampled = 0;
          for (let i = 0; i < w * h; i += step) {
            sampled += 1;
            if (data[i * 4 + 3] < 200) transparentPixels += 1;
          }
          const alreadyTransparent = sampled > 0 && transparentPixels / sampled > 0.08;

          let minX = w;
          let minY = h;
          let maxX = 0;
          let maxY = 0;
          let foundInk = false;

          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = (y * w + x) * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const a = data[idx + 3];

              if (!alreadyTransparent) {
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                const sat = Math.max(r, g, b) - Math.min(r, g, b);
                if (lum > 218 && sat < 32) {
                  data[idx + 3] = 0;
                } else if (lum > 175 && sat < 38) {
                  const alphaFactor = Math.max(0, Math.min(1, (218 - lum) / 43));
                  data[idx + 3] = Math.round(a * alphaFactor);
                }
              }

              if (data[idx + 3] > 24) {
                foundInk = true;
                if (x < minX) minX = x;
                if (y < minY) minY = y;
                if (x > maxX) maxX = x;
                if (y > maxY) maxY = y;
              }
            }
          }

          ctx.putImageData(imageData, 0, 0);

          const exportCompact = (canvas: HTMLCanvasElement, sx = 0, sy = 0, sw = canvas.width, sh = canvas.height): string => {
            const maxOutW = 460;
            const maxOutH = 170;
            const outScale = Math.min(1, maxOutW / sw, maxOutH / sh);
            const outW = Math.max(1, Math.round(sw * outScale));
            const outH = Math.max(1, Math.round(sh * outScale));

            const out = document.createElement('canvas');
            out.width = outW;
            out.height = outH;
            const outCtx = out.getContext('2d');
            if (!outCtx) return canvas.toDataURL('image/png');
            outCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, outW, outH);
            return out.toDataURL('image/png');
          };

          if (!foundInk) {
            resolve(exportCompact(work));
            return;
          }

          const padX = Math.round((maxX - minX + 1) * 0.05) + 4;
          const padY = Math.round((maxY - minY + 1) * 0.08) + 4;
          const sx = Math.max(0, minX - padX);
          const sy = Math.max(0, minY - padY);
          const sw = Math.min(w - sx, maxX - minX + 1 + padX * 2);
          const sh = Math.min(h - sy, maxY - minY + 1 + padY * 2);

          resolve(exportCompact(work, sx, sy, sw, sh));
        } catch {
          reject(new Error('Failed to process signature image.'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
