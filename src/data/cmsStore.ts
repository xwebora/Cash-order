import { CmsState, SiteCopy } from '../types/catalog';
import { BRANDS, PRODUCTS } from './catalog';
import { GOVERNORATES, MEDLAND_HQ, SALES_REPS } from './salesReps';

const STORAGE_KEY = 'medland_cms_state_v1';

export const DEFAULT_SITE_COPY: SiteCopy = {
  siteName: 'ميدلاند للوكالات',
  companyLogo: '',
  heroBackground: '',
  heroBackgroundColor: '#F3EDE2',
  heroBackgroundFit: 'cover',
  heroBackgroundPosX: 50,
  heroBackgroundPosY: 50,
  heroBackgroundZoom: 1,
  heroKicker: MEDLAND_HQ.companyNameAr,
  heroTitle: 'بوابة الوكالات الجلدية المعتمدة في العراق لعام 2026',
  heroSubtitle:
    'تصفح الكتالوجات الرسمية والأسعار النقدية المحدّثة بالدينار العراقي لعلامات Eau Thermale Avène و Primaderm و BIODERMA.',
  heroCtaPrimary: 'استكشف الوكالات الثلاث',
  heroCtaSecondary: 'صمّم روتيناً علاجياً',
  searchLabel: 'بحث سريع في جميع الوكالات',
  searchPlaceholder: 'ابحث بالاسم (Cicalfate، Retinal، Photoderm...)',
  metrics: [
    { label: 'المنتجات المعتمدة', value: '110 مستحضر' },
    { label: 'الوكالات الحصرية', value: '3 مختبرات أوروبية' },
    { label: 'شبكة التوزيع', value: '14 محافظة وفرعاً' },
    { label: 'التسعير الرسمي', value: 'طلبية نقدية 2026' },
  ],
  agenciesKicker: 'دخول كل براند على حدة',
  agenciesTitle: 'الوكالات الطبية الحصرية لدى شركة ميدلاند',
  agenciesSubtitle:
    'اختر أي علامة تجارية للدخول إلى صفحتها المستقلة وتصفح مجموعاتها العلاجية بالكامل.',
  routineKicker: 'دليل البروتوكول الصيدلاني الذكي',
  routineTitle: 'صمّم روتيناً علاجياً متكاملاً حسب حالة البشرة',
  routineSubtitle:
    'اختر الاحتياج الجلدي وحدد الوكالة المفضلة ليقترح النظام بروتوكولاً من ثلاث خطوات متناسقة بالأسعار الرسمية لعام 2026.',
  salesKicker: 'التغطية الميدانية المعتمدة في العراق',
  salesTitle: 'للتواصل مع قسم المبيعات ومندوبي المحافظات',
  salesSubtitle:
    'اختر محافظتك للوصول المباشر إلى ممثل شركة ميدلاند المعتمد لتثبيت الطلبيات النقدية وتجهيز الصيدليات والعيادات.',
  footerCopyright:
    '© 2026 شركة ميدلاند العراق (MEDLAND Company). جميع الأسعار الرسمية بالدينار العراقي.',
};

export function deepClone<T>(value: T): T {
  try {
    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }
  } catch {
    // Fallback for older mobile browsers/WebViews
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

export function getDefaultCmsState(): CmsState {
  return {
    brands: deepClone(BRANDS),
    products: deepClone(PRODUCTS),
    salesReps: deepClone(SALES_REPS),
    governorates: [...GOVERNORATES],
    hq: deepClone(MEDLAND_HQ),
    siteCopy: deepClone(DEFAULT_SITE_COPY),
  };
}

export function loadCmsState(): CmsState {
  const defaults = getDefaultCmsState();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defaults;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<CmsState>;
    if (!parsed || typeof parsed !== 'object') return defaults;

    const validBrands = Array.isArray(parsed.brands)
      ? parsed.brands.filter((b) => b && typeof b === 'object' && b.id && b.name)
      : [];
    const validProducts = Array.isArray(parsed.products)
      ? parsed.products.filter((p) => p && typeof p === 'object' && p.id && p.name)
      : defaults.products;
    const validReps = Array.isArray(parsed.salesReps)
      ? parsed.salesReps
          .filter((r) => r && typeof r === 'object' && r.id && r.name)
          .map((r) => ({ ...r, phones: Array.isArray(r.phones) ? r.phones : [] }))
      : defaults.salesReps;
    const validGovs = Array.isArray(parsed.governorates)
      ? parsed.governorates.filter((g) => typeof g === 'string' && g.trim().length > 0)
      : [];

    return {
      brands: validBrands.length > 0 ? validBrands : defaults.brands,
      products: validProducts,
      salesReps: validReps,
      governorates: validGovs.length > 0 ? validGovs : defaults.governorates,
      hq:
        parsed.hq && typeof parsed.hq === 'object'
          ? {
              ...defaults.hq,
              ...parsed.hq,
              phones: Array.isArray(parsed.hq.phones) ? parsed.hq.phones : defaults.hq.phones,
            }
          : defaults.hq,
      siteCopy:
        parsed.siteCopy && typeof parsed.siteCopy === 'object'
          ? {
              ...defaults.siteCopy,
              ...parsed.siteCopy,
              metrics:
                Array.isArray(parsed.siteCopy.metrics) && parsed.siteCopy.metrics.length > 0
                  ? parsed.siteCopy.metrics
                  : defaults.siteCopy.metrics,
            }
          : defaults.siteCopy,
    };
  } catch {
    return defaults;
  }
}

export function saveCmsState(state: CmsState): { ok: boolean; error?: string } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: true };
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'QuotaExceededError'
          ? 'تم تجاوز مساحة التخزين المحلية للمتصفح. يُرجى استخدام روابط صور أصغر أو تقليل عدد الصور المرفوعة.'
          : 'تعذر حفظ التعديلات في ذاكرة المتصفح.',
    };
  }
}

export function resetCmsState(): CmsState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return getDefaultCmsState();
}

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function formatLogoAutomatically(img: HTMLImageElement): string {
  const maxWorkDim = 900;
  const workScale = Math.min(1, maxWorkDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * workScale));
  const h = Math.max(1, Math.round(img.height * workScale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) return '';

  workCtx.clearRect(0, 0, w, h);
  workCtx.imageSmoothingEnabled = true;
  workCtx.imageSmoothingQuality = 'high';
  workCtx.drawImage(img, 0, 0, w, h);

  const imageData = workCtx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const getPixel = (idx: number) => {
    const p = idx * 4;
    return [data[p], data[p + 1], data[p + 2], data[p + 3]];
  };

  // Check outer corners
  const cornerIndices = [0, w - 1, (h - 1) * w, (h - 1) * w + (w - 1)];
  const corners = cornerIndices.map(getPixel);
  const hasTransparentCorners = corners.some((c) => c[3] < 24);

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  if (hasTransparentCorners) {
    // Already transparent: find tight bounding box of visible pixels
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const a = data[(y * w + x) * 4 + 3];
        if (a > 12) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  } else {
    // Opaque image: check if corners share a uniform background color
    const avgR = Math.round(corners.reduce((s, c) => s + c[0], 0) / corners.length);
    const avgG = Math.round(corners.reduce((s, c) => s + c[1], 0) / corners.length);
    const avgB = Math.round(corners.reduce((s, c) => s + c[2], 0) / corners.length);
    const uniformCorners = corners.every(
      (c) => colorDistance(c[0], c[1], c[2], avgR, avgG, avgB) <= 30
    );

    if (uniformCorners) {
      const isWhiteBg = avgR >= 226 && avgG >= 226 && avgB >= 226;

      // If light/white background, flood-fill from edges to remove only exterior background
      if (isWhiteBg) {
        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const enqueueIfBg = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          const p = idx * 4;
          if (colorDistance(data[p], data[p + 1], data[p + 2], avgR, avgG, avgB) <= 34) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          enqueueIfBg(x, 0);
          enqueueIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueueIfBg(0, y);
          enqueueIfBg(w - 1, y);
        }

        while (head < tail) {
          const curr = queue[head++];
          const cx = curr % w;
          const cy = (curr - cx) / w;
          if (cx > 0) enqueueIfBg(cx - 1, cy);
          if (cx < w - 1) enqueueIfBg(cx + 1, cy);
          if (cy > 0) enqueueIfBg(cx, cy - 1);
          if (cy < h - 1) enqueueIfBg(cx, cy + 1);
        }

        // Only apply transparency if background doesn't swallow almost everything
        if (tail < total * 0.992) {
          for (let i = 0; i < total; i++) {
            if (visited[i]) {
              data[i * 4 + 3] = 0;
            }
          }
          // Soft anti-alias fringe on pixels adjacent to removed exterior background
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const idx = y * w + x;
              if (visited[idx]) continue;
              const touchesBg =
                visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
              if (touchesBg) {
                const p = idx * 4;
                const d = colorDistance(data[p], data[p + 1], data[p + 2], avgR, avgG, avgB);
                if (d < 60) {
                  data[p + 3] = Math.round((d / 60) * data[p + 3]);
                }
              }
            }
          }
          workCtx.putImageData(imageData, 0, 0);
        }
      }

      // Compute tight bounding box of foreground pixels
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = (y * w + x) * 4;
          const a = data[p + 3];
          if (a <= 12) continue;
          const dist = colorDistance(data[p], data[p + 1], data[p + 2], avgR, avgG, avgB);
          if (isWhiteBg || dist > 26) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const rawCropW = maxX - minX + 1;
  const rawCropH = maxY - minY + 1;
  const pad = Math.max(2, Math.round(Math.min(rawCropW, rawCropH) * 0.025));
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(w - sx, rawCropW + pad * 2);
  const sh = Math.min(h - sy, rawCropH + pad * 2);

  // Scale tightly cropped logo to crisp retina-ready bounds
  const maxW = 420;
  const maxH = 160;
  const scale = Math.min(maxW / sw, maxH / sh, 2);
  const outW = Math.max(1, Math.round(sw * scale));
  const outH = Math.max(1, Math.round(sh * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return workCanvas.toDataURL('image/png');

  outCtx.clearRect(0, 0, outW, outH);
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(workCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
  return outCanvas.toDataURL('image/png');
}

export async function processImageFile(
  file: File,
  mode: 'logo' | 'product' | 'cover'
): Promise<string> {
  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('تعذر قراءة ملف SVG'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (mode === 'logo') {
          const formatted = formatLogoAutomatically(img);
          resolve(formatted || String(reader.result || ''));
          return;
        }

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }

        if (mode === 'product') {
          const size = 540;
          canvas.width = size;
          canvas.height = size;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, size, size);
          const pad = 24;
          const maxDim = size - pad * 2;
          const scale = Math.min(maxDim / img.width, maxDim / img.height);
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } else {
          const maxW = 960;
          const scale = Math.min(1, maxW / img.width);
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        }
      };
      img.onerror = () => reject(new Error('ملف الصورة غير صالح'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    reader.readAsDataURL(file);
  });
}
