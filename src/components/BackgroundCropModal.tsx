import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, Maximize2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

type CropAspectPreset = 'banner' | '16:9' | '4:3' | 'original';

interface BackgroundCropModalProps {
  imageSrc: string;
  onClose: () => void;
  onApplyCrop: (croppedDataUrl: string) => void;
  onUseFullFit?: (rawImageUrl: string) => void;
}

const ASPECT_OPTIONS: { id: CropAspectPreset; label: string; ratio: number | null }[] = [
  { id: 'banner', label: 'بنر السلايدات (16:7)', ratio: 16 / 7 },
  { id: '16:9', label: 'عريض (16:9)', ratio: 16 / 9 },
  { id: '4:3', label: 'تابلت / هاتف (4:3)', ratio: 4 / 3 },
  { id: 'original', label: 'الأبعاد الأصلية', ratio: null },
];

export const BackgroundCropModal: React.FC<BackgroundCropModalProps> = ({
  imageSrc,
  onClose,
  onApplyCrop,
  onUseFullFit,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    basePanX: number;
    basePanY: number;
  } | null>(null);

  const [imgSize, setImgSize] = useState<{ w: number; h: number }>({ w: 1600, h: 900 });
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 640, h: 280 });
  const [aspectPreset, setAspectPreset] = useState<CropAspectPreset>('banner');
  const [zoom, setZoom] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0); // normalized -1..1
  const [panY, setPanY] = useState<number>(0); // normalized -1..1
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const imgAspect = imgSize.w / Math.max(1, imgSize.h);
  const selectedPreset = ASPECT_OPTIONS.find((o) => o.id === aspectPreset);
  const targetAspect = selectedPreset?.ratio ?? imgAspect;

  // Measure viewport box responsively
  useEffect(() => {
    const updateSize = () => {
      if (!viewportRef.current) return;
      const rect = viewportRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: rect.width, h: rect.height });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [aspectPreset, imgSize]);

  // Compute rendered image geometry inside the crop viewport
  const computeLayout = (vw: number, vh: number) => {
    let fitWidth: number;
    let fitHeight: number;
    if (imgAspect >= targetAspect) {
      fitHeight = vh * zoom;
      fitWidth = fitHeight * imgAspect;
    } else {
      fitWidth = vw * zoom;
      fitHeight = fitWidth / imgAspect;
    }
    const maxOffsetX = Math.max(0, (fitWidth - vw) / 2);
    const maxOffsetY = Math.max(0, (fitHeight - vh) / 2);
    const drawX = (vw - fitWidth) / 2 + panX * maxOffsetX;
    const drawY = (vh - fitHeight) / 2 + panY * maxOffsetY;
    return { fitWidth, fitHeight, maxOffsetX, maxOffsetY, drawX, drawY };
  };

  const layout = computeLayout(viewportSize.w, viewportSize.h);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      basePanX: panX,
      basePanY: panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (layout.maxOffsetX > 0) {
      const nextX = dragRef.current.basePanX + dx / layout.maxOffsetX;
      setPanX(Math.max(-1, Math.min(1, nextX)));
    }
    if (layout.maxOffsetY > 0) {
      const nextY = dragRef.current.basePanY + dy / layout.maxOffsetY;
      setPanY(Math.max(-1, Math.min(1, nextY)));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      dragRef.current = null;
    }
  };

  const handleApplyCrop = () => {
    const imgEl = imgRef.current;
    if (!imgEl) return;
    setErrorMsg(null);
    setIsExporting(true);

    try {
      const outW = 1280;
      const outH = Math.max(320, Math.round(outW / targetAspect));
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setErrorMsg('تعذر تجهيز أداة القص في المتصفح');
        setIsExporting(false);
        return;
      }

      const outLayout = computeLayout(outW, outH);
      ctx.fillStyle = '#F3EDE2';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(
        imgEl,
        outLayout.drawX,
        outLayout.drawY,
        outLayout.fitWidth,
        outLayout.fitHeight
      );

      const result = canvas.toDataURL('image/jpeg', 0.85);
      onApplyCrop(result);
    } catch {
      setErrorMsg(
        'تعذر قص هذه الصورة بسبب قيود المصدر الخارجي (CORS). يمكنك استخدام خيار «اعتماد كامل الصورة» أو رفع الصورة من جهازك لقصها بحرية.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="قص وتعديل خلفية السلايدات"
    >
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto border border-neutral-200 p-4 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-neutral-950 text-white flex items-center justify-center">
              <Crop className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-neutral-950">
                قص وملاءمة صورة الخلفية
              </h3>
              <p className="text-[11px] text-neutral-500">
                اسحب الصورة لتحديد الجزء الظاهر خلف السلايدات أو اختر نسبة القص المناسبة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-lg bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Aspect Ratio Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {ASPECT_OPTIONS.map((opt) => {
            const active = aspectPreset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setAspectPreset(opt.id);
                  setPanX(0);
                  setPanY(0);
                }}
                className={`h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-neutral-950 border-neutral-950 text-white'
                    : 'bg-[#FAF9F7] border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Interactive Crop Canvas Viewport */}
        <div className="bg-[#EFEAE2] rounded-xl p-2 sm:p-3 border border-neutral-200 flex items-center justify-center">
          <div
            ref={viewportRef}
            dir="ltr"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ aspectRatio: String(targetAspect) }}
            className="relative w-full max-h-[340px] overflow-hidden rounded-lg border-2 border-neutral-950/80 bg-neutral-900 select-none touch-none cursor-grab active:cursor-grabbing"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="معاينة القص"
              crossOrigin={imageSrc.startsWith('data:') ? undefined : 'anonymous'}
              draggable={false}
              onLoad={(e) => {
                const target = e.currentTarget;
                if (target.naturalWidth && target.naturalHeight) {
                  setImgSize({ w: target.naturalWidth, h: target.naturalHeight });
                }
              }}
              style={{
                width: `${layout.fitWidth}px`,
                height: `${layout.fitHeight}px`,
                transform: `translate(${layout.drawX}px, ${layout.drawY}px)`,
                maxWidth: 'none',
                maxHeight: 'none',
              }}
              className="pointer-events-none absolute top-0 left-0 select-none"
            />

            {/* Subtle Rule-of-Thirds & Magazine Stage Safe Guide */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 border border-white/35"
            >
              <div className="absolute inset-x-0 top-1/3 h-px bg-white/20" />
              <div className="absolute inset-x-0 top-2/3 h-px bg-white/20" />
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/20" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/20" />
            </div>

            <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-neutral-950/70 text-white text-[10px] font-medium whitespace-nowrap">
              اسحب الصورة لضبط الكادر
            </div>
          </div>
        </div>

        {/* Zoom & Reset Controls */}
        <div className="flex flex-wrap items-center gap-3 bg-[#FAF9F7] border border-neutral-200 rounded-xl px-3.5 py-2.5">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <ZoomOut className="w-4 h-4 text-neutral-500 shrink-0" />
            <input
              type="range"
              min={1}
              max={2.5}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="تكبير الصورة"
              className="flex-1 accent-neutral-950 cursor-pointer"
            />
            <ZoomIn className="w-4 h-4 text-neutral-500 shrink-0" />
            <span dir="ltr" className="text-xs font-mono text-neutral-700 w-11 text-left">
              {zoom.toFixed(1)}x
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPanX(0);
              setPanY(0);
            }}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-neutral-200 bg-white text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>توسيط</span>
          </button>
        </div>

        {errorMsg && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {errorMsg}
          </p>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100">
          {onUseFullFit ? (
            <button
              type="button"
              onClick={() => {
                const imgEl = imgRef.current;
                if (imageSrc.startsWith('data:') && imgEl && imgEl.naturalWidth > 0) {
                  try {
                    const maxW = 1280;
                    const scale = Math.min(1, maxW / imgEl.naturalWidth);
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(imgEl.naturalWidth * scale));
                    canvas.height = Math.max(1, Math.round(imgEl.naturalHeight * scale));
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                      ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
                      onUseFullFit(canvas.toDataURL('image/jpeg', 0.85));
                      return;
                    }
                  } catch {
                    // fall back to original src
                  }
                }
                onUseFullFit(imageSrc);
              }}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-neutral-800 hover:bg-neutral-50 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>ملاءمة كاملة بدون قص</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleApplyCrop}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{isExporting ? 'جارٍ القص...' : 'قص واعتماد الخلفية'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
