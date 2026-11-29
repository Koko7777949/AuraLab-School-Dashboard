// ============================================================
// AuraLab — Image utilities (client)
// ------------------------------------------------------------
// Resizes + compresses a user-selected image file into a small
// data URL suitable for storing in SQLite / localStorage.
// Shared by the admin-profile avatar, student form and teacher
// form photo pickers so every upload behaves consistently.
// ============================================================

export interface ResizeOptions {
  max?: number;        // max width/height in px (default 256)
  quality?: number;    // JPEG quality 0..1 (default 0.82)
  background?: string; // fill color for transparent PNGs (default '#1A1A24')
}

export interface ResizeResult {
  ok: boolean;
  dataUrl?: string;
  compressed?: boolean;
  message?: string;
}

/**
 * Read an image File, downscale it to fit `max` px on its longest
 * side and re-encode as JPEG. Resolves with a compact data URL.
 */
export function fileToCompactDataUrl(file: File, options: ResizeOptions = {}): Promise<ResizeResult> {
  const { max = 256, quality = 0.82, background = '#1A1A24' } = options;

  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) {
      resolve({ ok: false, message: 'invalid-type' });
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({ ok: false, message: 'canvas-unavailable' });
          return;
        }

        // Flatten transparency onto a dark base so JPEG keeps edges
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(objectUrl);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({
          ok: true,
          dataUrl,
          compressed: file.size > 150 * 1024,
        });
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({ ok: false, message: 'processing-failed' });
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ ok: false, message: 'decode-failed' });
    };

    img.src = objectUrl;
  });
}
