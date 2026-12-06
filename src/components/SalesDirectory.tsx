import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Phone,
  Copy,
  Check,
  MapPin,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  X,
  Users,
} from 'lucide-react';
import { CompanyHQ, SalesRep, SiteCopy } from '../types/catalog';
import {
  IRAQ_EUPHRATES_PATH,
  IRAQ_PROVINCE_PATHS,
  IRAQ_TIGRIS_PATH,
  PROVINCE_TO_GOVS,
  findPinForGovernorate,
} from '../data/iraqMapPaths';

interface SalesDirectoryProps {
  salesReps: SalesRep[];
  governorates: string[];
  siteCopy: SiteCopy;
  hq?: CompanyHQ;
}

type RegionFilter = 'all' | 'kurdistan' | 'north' | 'baghdad' | 'south';

const REGION_META: Record<
  SalesRep['regionGroup'],
  { label: string; colorHex: string; softBg: string }
> = {
  kurdistan: { label: 'إقليم كردستان', colorHex: '#0B4EA2', softBg: '#EFF6FF' },
  north: { label: 'الشمال والوسط', colorHex: '#0F766E', softBg: '#F0FDFA' },
  baghdad: { label: 'بغداد', colorHex: '#B45309', softBg: '#FFFBEB' },
  south: { label: 'الفرات الأوسط والجنوب', colorHex: '#7C2D12', softBg: '#FFF7ED' },
};

// Label anchor offsets on the 600x608 viewBox so neighboring governorate names never collide
const PIN_LABEL_OFFSETS: Record<
  string,
  { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }
> = {
  دهوك: { dx: 0, dy: -16, anchor: 'middle' },
  الموصل: { dx: -16, dy: 4, anchor: 'end' },
  نينوى: { dx: -16, dy: 4, anchor: 'end' },
  أربيل: { dx: 15, dy: -8, anchor: 'start' },
  كركوك: { dx: 16, dy: 4, anchor: 'start' },
  السليمانية: { dx: 16, dy: -6, anchor: 'start' },
  حلبجة: { dx: 15, dy: 8, anchor: 'start' },
  'صلاح الدين': { dx: -15, dy: 4, anchor: 'end' },
  الأنبار: { dx: 0, dy: 24, anchor: 'middle' },
  بغداد: { dx: -15, dy: 3, anchor: 'end' },
  'بغداد - الكرخ': { dx: -15, dy: 3, anchor: 'end' },
  'بغداد - الرصافة': { dx: 15, dy: -3, anchor: 'start' },
  كربلاء: { dx: -15, dy: 3, anchor: 'end' },
  الحلة: { dx: 15, dy: 4, anchor: 'start' },
  بابل: { dx: 15, dy: 4, anchor: 'start' },
  النجف: { dx: -14, dy: 14, anchor: 'end' },
  الكوت: { dx: 16, dy: 4, anchor: 'start' },
  واسط: { dx: 16, dy: 4, anchor: 'start' },
  'الديوانية - السماوة': { dx: 15, dy: 14, anchor: 'start' },
  القادسية: { dx: 15, dy: 4, anchor: 'start' },
  المثنى: { dx: 15, dy: 12, anchor: 'start' },
  ديالى: { dx: 15, dy: 3, anchor: 'start' },
  'ذي قار': { dx: 15, dy: 4, anchor: 'start' },
  ميسان: { dx: 15, dy: 4, anchor: 'start' },
  البصرة: { dx: 0, dy: 24, anchor: 'middle' },
};

export const SalesDirectory: React.FC<SalesDirectoryProps> = ({
  salesReps,
  governorates,
  siteCopy,
}) => {
  const [selectedGov, setSelectedGov] = useState<string>('الكل');
  const [hoveredGov, setHoveredGov] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [viewBoxState, setViewBoxState] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0,
    y: 0,
    w: 600,
    h: 608,
  });
  const mapStageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const viewBoxRef = useRef(viewBoxState);
  viewBoxRef.current = viewBoxState;

  const panDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    baseBox: { x: number; y: number; w: number; h: number };
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const touchGestureRef = useRef<{
    mode: 'pinch' | 'pan';
    startDist?: number;
    lastMidX?: number;
    lastMidY?: number;
    startX?: number;
    startY?: number;
    baseBox: { x: number; y: number; w: number; h: number };
    moved: boolean;
  } | null>(null);

  const zoomLevel = Number((600 / viewBoxState.w).toFixed(2));

  // Build normalized markers from active governorates & reps
  const markers = useMemo(() => {
    const allGovNames = Array.from(
      new Set([...governorates, ...salesReps.map((r) => r.governorate)])
    );

    return allGovNames
      .map((gov) => {
        const coords = findPinForGovernorate(gov);
        if (!coords) return null;
        const govReps = salesReps.filter((r) => r.governorate === gov);
        const primaryRegion: SalesRep['regionGroup'] =
          govReps[0]?.regionGroup ||
          (gov.includes('بغداد')
            ? 'baghdad'
            : ['أربيل', 'دهوك', 'السليمانية', 'حلبجة'].some((k) => gov.includes(k))
              ? 'kurdistan'
              : ['الموصل', 'نينوى', 'كركوك', 'الأنبار', 'صلاح الدين', 'ديالى'].some((k) =>
                    gov.includes(k)
                  )
                ? 'north'
                : 'south');

        return {
          gov,
          x: coords.x,
          y: coords.y,
          reps: govReps,
          repCount: govReps.length,
          regionGroup: primaryRegion,
          isHQ: gov === 'أربيل',
        };
      })
      .filter((m): m is NonNullable<typeof m> => m !== null);
  }, [governorates, salesReps]);

  // Visible markers respecting regionFilter
  const visibleMarkers = useMemo(() => {
    if (regionFilter === 'all') return markers;
    return markers.filter((m) => m.regionGroup === regionFilter);
  }, [markers, regionFilter]);

  // Filtered reps for the details panel
  const filteredReps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return salesReps.filter((rep) => {
      if (regionFilter !== 'all' && rep.regionGroup !== regionFilter) return false;
      if (selectedGov !== 'الكل' && rep.governorate !== selectedGov) return false;
      if (!q) return true;
      const hay = `${rep.name} ${rep.governorate} ${rep.phones.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [salesReps, regionFilter, selectedGov, searchQuery]);

  const clampViewBox = useCallback((x: number, y: number, w: number) => {
    const clampedW = Math.max(150, Math.min(600, w));
    const clampedH = clampedW * (608 / 600);
    const clampedX = Math.max(0, Math.min(600 - clampedW, x));
    const clampedY = Math.max(0, Math.min(608 - clampedH, y));
    return { x: clampedX, y: clampedY, w: clampedW, h: clampedH };
  }, []);

  const zoomAtPoint = useCallback(
    (scaleFactor: number, relX = 0.5, relY = 0.5) => {
      setViewBoxState((prev) => {
        const nextW = Math.max(150, Math.min(600, prev.w * scaleFactor));
        const nextH = nextW * (608 / 600);
        const worldX = prev.x + relX * prev.w;
        const worldY = prev.y + relY * prev.h;
        return clampViewBox(worldX - relX * nextW, worldY - relY * nextH, nextW);
      });
    },
    [clampViewBox]
  );

  const handleButtonZoom = (direction: 'in' | 'out') => {
    const curr = viewBoxRef.current;
    const factor = direction === 'in' ? 0.72 : 1.38;
    const nextW = Math.max(150, Math.min(600, curr.w * factor));
    const nextH = nextW * (608 / 600);

    // If zooming in from 1x and a governorate is selected, center on that governorate
    const selectedPin =
      selectedGov !== 'الكل' ? markers.find((m) => m.gov === selectedGov) : undefined;
    if (direction === 'in' && curr.w >= 598 && selectedPin) {
      setViewBoxState(clampViewBox(selectedPin.x - nextW / 2, selectedPin.y - nextH / 2, nextW));
      return;
    }
    zoomAtPoint(factor, 0.5, 0.5);
  };

  // Desktop mouse-wheel zoom + Mobile 2-finger pinch & 1-finger pan
  useEffect(() => {
    const stageEl = mapStageRef.current;
    if (!stageEl) return;

    const getRelCoords = (clientX: number, clientY: number) => {
      const rect = (svgRef.current || stageEl).getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { relX: 0.5, relY: 0.5, rect };
      const relX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const relY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      return { relX, relY, rect };
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { relX, relY } = getRelCoords(e.clientX, e.clientY);
      const factor = Math.max(0.75, Math.min(1.3, Math.exp(e.deltaY * 0.002)));
      zoomAtPoint(factor, relX, relY);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        touchGestureRef.current = {
          mode: 'pinch',
          startDist: Math.max(10, dist),
          lastMidX: midX,
          lastMidY: midY,
          baseBox: viewBoxRef.current,
          moved: true,
        };
      } else if (e.touches.length === 1 && viewBoxRef.current.w < 598) {
        touchGestureRef.current = {
          mode: 'pan',
          startX: e.touches[0].clientX,
          startY: e.touches[0].clientY,
          baseBox: viewBoxRef.current,
          moved: false,
        };
      } else {
        touchGestureRef.current = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const gesture = touchGestureRef.current;
      if (!gesture) return;

      if (e.touches.length === 2 && gesture.mode === 'pinch' && gesture.startDist) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        const { relX, relY } = getRelCoords(midX, midY);

        const scale = gesture.startDist / Math.max(10, dist);
        const nextW = Math.max(150, Math.min(600, gesture.baseBox.w * scale));
        const nextH = nextW * (608 / 600);

        const prevMidRel = getRelCoords(gesture.lastMidX ?? midX, gesture.lastMidY ?? midY);
        const worldAnchorX = gesture.baseBox.x + prevMidRel.relX * gesture.baseBox.w;
        const worldAnchorY = gesture.baseBox.y + prevMidRel.relY * gesture.baseBox.h;

        setViewBoxState(
          clampViewBox(
            worldAnchorX - relX * nextW,
            worldAnchorY - relY * nextH,
            nextW
          )
        );
      } else if (e.touches.length === 1 && gesture.mode === 'pan') {
        const t = e.touches[0];
        const dx = t.clientX - (gesture.startX ?? t.clientX);
        const dy = t.clientY - (gesture.startY ?? t.clientY);
        if (Math.hypot(dx, dy) > 4) {
          gesture.moved = true;
          suppressClickRef.current = true;
          e.preventDefault();
          const rect = (svgRef.current || stageEl).getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const svgDx = dx * (gesture.baseBox.w / rect.width);
            const svgDy = dy * (gesture.baseBox.h / rect.height);
            setViewBoxState(
              clampViewBox(gesture.baseBox.x - svgDx, gesture.baseBox.y - svgDy, gesture.baseBox.w)
            );
          }
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        if (touchGestureRef.current?.moved) {
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 80);
        }
        touchGestureRef.current = null;
      } else if (e.touches.length === 1 && viewBoxRef.current.w < 598) {
        touchGestureRef.current = {
          mode: 'pan',
          startX: e.touches[0].clientX,
          startY: e.touches[0].clientY,
          baseBox: viewBoxRef.current,
          moved: false,
        };
      }
    };

    stageEl.addEventListener('wheel', onWheel, { passive: false });
    stageEl.addEventListener('touchstart', onTouchStart, { passive: true });
    stageEl.addEventListener('touchmove', onTouchMove, { passive: false });
    stageEl.addEventListener('touchend', onTouchEnd);
    stageEl.addEventListener('touchcancel', onTouchEnd);

    return () => {
      stageEl.removeEventListener('wheel', onWheel);
      stageEl.removeEventListener('touchstart', onTouchStart);
      stageEl.removeEventListener('touchmove', onTouchMove);
      stageEl.removeEventListener('touchend', onTouchEnd);
      stageEl.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [clampViewBox, zoomAtPoint]);

  const activeViewBox = `${viewBoxState.x.toFixed(1)} ${viewBoxState.y.toFixed(1)} ${viewBoxState.w.toFixed(1)} ${viewBoxState.h.toFixed(1)}`;

  const handleSelectGovernorate = (gov: string) => {
    if (suppressClickRef.current) return;
    setSelectedGov((prev) => (prev === gov ? 'الكل' : gov));
  };

  const handleProvinceClick = (provId: string) => {
    if (suppressClickRef.current) return;
    const aliases = PROVINCE_TO_GOVS[provId] || [];
    const matchingMarker = markers.find((m) =>
      aliases.some((a) => m.gov === a || m.gov.includes(a) || a.includes(m.gov))
    );
    if (!matchingMarker) return;
    // If clicking Baghdad and one Baghdad section is already selected, cycle to the other
    if (provId === 'Baghdad') {
      const baghdadMarkers = markers.filter((m) => m.gov.includes('بغداد'));
      if (baghdadMarkers.length > 1) {
        if (selectedGov === baghdadMarkers[0].gov) {
          setSelectedGov(baghdadMarkers[1].gov);
          return;
        }
        if (selectedGov === baghdadMarkers[1].gov) {
          setSelectedGov('الكل');
          return;
        }
      }
    }
    handleSelectGovernorate(matchingMarker.gov);
  };

  const handleRegionChange = (region: RegionFilter) => {
    setRegionFilter(region);
    setSelectedGov('الكل');
  };

  const handleCopy = (phone: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(phone);
      setCopiedPhone(phone);
      setTimeout(() => setCopiedPhone(null), 1500);
    }
  };

  const activeMarkerInfo = useMemo(() => {
    const targetGov = hoveredGov || (selectedGov !== 'الكل' ? selectedGov : null);
    if (!targetGov) return null;
    return markers.find((m) => m.gov === targetGov) || null;
  }, [hoveredGov, selectedGov, markers]);

  const isProvinceCovered = (provId: string) => {
    const aliases = PROVINCE_TO_GOVS[provId] || [];
    return markers.some((m) =>
      aliases.some((a) => m.gov === a || m.gov.includes(a) || a.includes(m.gov))
    );
  };

  const isProvinceSelected = (provId: string) => {
    if (selectedGov === 'الكل') return false;
    const aliases = PROVINCE_TO_GOVS[provId] || [];
    return aliases.some(
      (a) => selectedGov === a || selectedGov.includes(a) || a.includes(selectedGov)
    );
  };

  const isProvinceHovered = (provId: string) => {
    if (!hoveredGov) return false;
    const aliases = PROVINCE_TO_GOVS[provId] || [];
    return aliases.some(
      (a) => hoveredGov === a || hoveredGov.includes(a) || a.includes(hoveredGov)
    );
  };

  return (
    <section id="sales-directory" className="w-full overflow-x-hidden py-6 pb-12 sm:py-16 border-t border-neutral-200/80 bg-[#FAF9F7]">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 min-w-0">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-7">
          <div>
            <p className="text-xs font-semibold text-[#0B4EA2] mb-1.5 sm:mb-2">
              {siteCopy.salesKicker}
            </p>
            <h2 className="text-xl sm:text-3xl font-semibold text-neutral-950 headline-balance">
              {siteCopy.salesTitle}
            </h2>
            <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-neutral-600 max-w-2xl">
              {siteCopy.salesSubtitle}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-200 rounded-xl px-3.5 py-2 tabular-nums shrink-0 w-fit">
            <MapPin className="w-3.5 h-3.5 text-[#0B4EA2]" />
            <span>{markers.length} نقطة تغطية</span>
            <span aria-hidden="true" className="text-neutral-300">|</span>
            <span>{salesReps.length} مندوب مبيعات</span>
          </div>
        </div>

        {/* Quick Region Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 sm:mb-5">
          {(
            [
              { id: 'all', label: 'كل العراق' },
              { id: 'kurdistan', label: 'إقليم كردستان' },
              { id: 'north', label: 'الشمال والأنبار' },
              { id: 'baghdad', label: 'بغداد' },
              { id: 'south', label: 'الفرات الأوسط والجنوب' },
            ] as { id: RegionFilter; label: string }[]
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => handleRegionChange(r.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                regionFilter === r.id
                  ? 'bg-[#0B4EA2] text-white shadow-xs'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-400'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Main Interactive Map + Rep Details Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start min-w-0">
          {/* Interactive Map of Iraq */}
          <div className="w-full min-w-0 lg:col-span-7 bg-white border border-neutral-200/90 rounded-2xl overflow-hidden shadow-xs">
            {/* Map Top Toolbar */}
            <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0B4EA2] shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-neutral-900 truncate">
                  خريطة العراق التفاعلية — اضغط على أي إشارة لعرض المندوبين
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0" dir="ltr">
                <button
                  type="button"
                  onClick={() => handleButtonZoom('in')}
                  aria-label="تكبير الخريطة"
                  className="w-8 h-8 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 flex items-center justify-center text-neutral-700 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono-tabular text-neutral-600 px-1 min-w-[34px] text-center">
                  {zoomLevel.toFixed(1)}x
                </span>
                <button
                  type="button"
                  onClick={() => handleButtonZoom('out')}
                  aria-label="تصغير الخريطة"
                  className="w-8 h-8 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 flex items-center justify-center text-neutral-700 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                {(zoomLevel > 1.02 || selectedGov !== 'الكل' || regionFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewBoxState({ x: 0, y: 0, w: 600, h: 608 });
                      setSelectedGov('الكل');
                      setRegionFilter('all');
                    }}
                    aria-label="إعادة ضبط الخريطة"
                    title="إعادة ضبط العرض"
                    className="h-8 px-2.5 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 flex items-center gap-1 text-[11px] font-medium text-neutral-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span className="hidden sm:inline">الكل</span>
                  </button>
                )}
              </div>
            </div>

            {/* Interactive SVG Map Canvas (Wheel Zoom + Mobile Pinch-to-Zoom + Pan) */}
            <div
              ref={mapStageRef}
              onPointerDown={(e) => {
                if (e.pointerType !== 'mouse' || e.button !== 0 || viewBoxRef.current.w >= 598) {
                  return;
                }
                panDragRef.current = {
                  pointerId: e.pointerId,
                  startX: e.clientX,
                  startY: e.clientY,
                  baseBox: viewBoxRef.current,
                  moved: false,
                };
              }}
              onPointerMove={(e) => {
                const drag = panDragRef.current;
                if (!drag || drag.pointerId !== e.pointerId) return;
                const dx = e.clientX - drag.startX;
                const dy = e.clientY - drag.startY;
                if (Math.hypot(dx, dy) > 4) {
                  drag.moved = true;
                  suppressClickRef.current = true;
                }
                if (!drag.moved) return;
                const rect = (svgRef.current || mapStageRef.current)?.getBoundingClientRect();
                if (!rect || rect.width <= 0 || rect.height <= 0) return;
                const svgDx = dx * (drag.baseBox.w / rect.width);
                const svgDy = dy * (drag.baseBox.h / rect.height);
                setViewBoxState(clampViewBox(drag.baseBox.x - svgDx, drag.baseBox.y - svgDy, drag.baseBox.w));
              }}
              onPointerUp={(e) => {
                if (panDragRef.current && panDragRef.current.pointerId === e.pointerId) {
                  if (panDragRef.current.moved) {
                    window.setTimeout(() => {
                      suppressClickRef.current = false;
                    }, 80);
                  }
                  panDragRef.current = null;
                }
              }}
              onPointerCancel={() => {
                panDragRef.current = null;
              }}
              className={`relative bg-gradient-to-br from-[#F4F8FD] via-[#EEF4FB] to-[#E6EFF9] p-2 sm:p-4 select-none ${
                zoomLevel > 1.02 ? 'touch-none cursor-grab active:cursor-grabbing' : 'touch-pan-y'
              }`}
            >
              {/* Floating Interactive Preview Banner on Map */}
              {activeMarkerInfo && (
                <div className="absolute top-3 right-3 z-20 max-w-[235px] sm:max-w-[260px] bg-white/95 backdrop-blur-sm border border-blue-200/90 rounded-xl p-2.5 sm:p-3 shadow-md pointer-events-none">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[#0B4EA2] truncate">
                      {activeMarkerInfo.gov}
                    </span>
                    <span className="text-[10px] font-semibold bg-blue-50 text-[#0B4EA2] px-2 py-0.5 rounded-md tabular-nums shrink-0">
                      {activeMarkerInfo.repCount} مندوب
                    </span>
                  </div>
                  {activeMarkerInfo.reps.length > 0 && (
                    <div className="mt-1.5 space-y-0.5">
                      {activeMarkerInfo.reps.slice(0, 2).map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-2 text-[11px] text-neutral-700"
                        >
                          <span className="truncate font-medium">{r.name}</span>
                          <span dir="ltr" className="font-mono-tabular text-neutral-500 shrink-0">
                            {r.phones[0]}
                          </span>
                        </div>
                      ))}
                      {activeMarkerInfo.reps.length > 2 && (
                        <p className="text-[10px] text-[#0B4EA2] font-medium pt-0.5">
                          + {activeMarkerInfo.reps.length - 2} آخرون في القائمة
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <svg
                ref={svgRef}
                viewBox={activeViewBox}
                className="w-full h-auto max-h-[430px] sm:max-h-[520px] select-none"
                role="img"
                aria-label="خريطة العراق التفاعلية لتوزيع مندوبي المبيعات"
              >
                <defs>
                  <pattern id="iraq-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="#DCE7F5"
                      strokeWidth="0.6"
                      strokeDasharray="2 3"
                    />
                  </pattern>
                  <filter id="pin-shadow" x="-40%" y="-40%" width="180%" height="180%">
                    <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.22" />
                  </filter>
                </defs>

                {/* Cartographic Grid */}
                <rect x="0" y="0" width="600" height="608" fill="url(#iraq-grid)" />

                {/* Iraqi Governorate Polygons */}
                <g>
                  {IRAQ_PROVINCE_PATHS.map((prov) => {
                    const covered = isProvinceCovered(prov.id);
                    const selected = isProvinceSelected(prov.id);
                    const hovered = isProvinceHovered(prov.id);

                    const fill = selected
                      ? '#BFDBFE'
                      : hovered && covered
                        ? '#DBEAFE'
                        : covered
                          ? '#FFFFFF'
                          : '#E8EEF5';

                    const stroke = selected
                      ? '#0B4EA2'
                      : hovered && covered
                        ? '#3B82F6'
                        : covered
                          ? '#94A3B8'
                          : '#CBD5E1';

                    return (
                      <path
                        key={prov.id}
                        d={prov.d}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={selected ? 2 : covered ? 1.1 : 0.8}
                        strokeLinejoin="round"
                        onClick={() => covered && handleProvinceClick(prov.id)}
                        className={covered ? 'cursor-pointer transition-colors duration-200' : ''}
                      >
                        <title>{prov.nameAr}</title>
                      </path>
                    );
                  })}
                </g>

                {/* Tigris & Euphrates Rivers */}
                <g pointerEvents="none" opacity="0.75">
                  <path
                    d={IRAQ_TIGRIS_PATH}
                    fill="none"
                    stroke="#7DD3FC"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={IRAQ_EUPHRATES_PATH}
                    fill="none"
                    stroke="#7DD3FC"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Interactive Governorate Markers / Pins */}
                <g>
                  {visibleMarkers.map((m) => {
                    const isSelected = selectedGov === m.gov;
                    const isHovered = hoveredGov === m.gov;
                    const active = isSelected || isHovered;
                    const regionColor = REGION_META[m.regionGroup].colorHex;
                    const pinColor = isSelected ? '#0B4EA2' : active ? '#1D4ED8' : regionColor;
                    const labelCfg = PIN_LABEL_OFFSETS[m.gov] || {
                      dx: 0,
                      dy: 21,
                      anchor: 'middle' as const,
                    };

                    return (
                      <g
                        key={m.gov}
                        transform={`translate(${m.x}, ${m.y})`}
                        onClick={() => handleSelectGovernorate(m.gov)}
                        onMouseEnter={() => setHoveredGov(m.gov)}
                        onMouseLeave={() => setHoveredGov(null)}
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`${m.gov} (${m.repCount} مندوب)`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectGovernorate(m.gov);
                          }
                        }}
                      >
                        {/* Transparent hit area for easy mobile touch */}
                        <circle r="18" fill="transparent" />

                        {/* Pulse ring for active / selected pin */}
                        {(isSelected || (selectedGov === 'الكل' && m.isHQ)) && (
                          <circle
                            r="16"
                            fill="none"
                            stroke={pinColor}
                            strokeWidth="2"
                            opacity="0.35"
                          >
                            <animate
                              attributeName="r"
                              values="11;20;11"
                              dur="2.2s"
                              repeatCount="indefinite"
                            />
                            <animate
                              attributeName="opacity"
                              values="0.5;0;0.5"
                              dur="2.2s"
                              repeatCount="indefinite"
                            />
                          </circle>
                        )}

                        {/* Pin Circle Badge */}
                        <g filter="url(#pin-shadow)">
                          <circle
                            r={isSelected ? 12.5 : isHovered ? 11.5 : 10}
                            fill={pinColor}
                            stroke="#FFFFFF"
                            strokeWidth="2.5"
                          />
                          <text
                            x="0"
                            y="0.5"
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#FFFFFF"
                            fontSize={isSelected ? '10' : '9'}
                            fontWeight="700"
                            style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
                          >
                            {m.repCount}
                          </text>
                        </g>

                        {/* HQ Star Indicator */}
                        {m.isHQ && (
                          <circle
                            cx="8.5"
                            cy="-8.5"
                            r="4"
                            fill="#F59E0B"
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                          />
                        )}

                        {/* Clean Governorate Name Label */}
                        <text
                          x={labelCfg.dx}
                          y={labelCfg.dy}
                          textAnchor={labelCfg.anchor}
                          fontSize={isSelected ? '11.5' : '9.5'}
                          fontWeight={isSelected ? '800' : '600'}
                          fill={isSelected ? '#0B4EA2' : '#1E293B'}
                          stroke="#F4F8FD"
                          strokeWidth="3"
                          paintOrder="stroke"
                        >
                          {m.gov}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>

              {/* Map Legend Footer */}
              <div className="mt-2 pt-2.5 border-t border-blue-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600 px-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0B4EA2]" />
                    إقليم كردستان
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />
                    الشمال والأنبار
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" />
                    بغداد
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#7C2D12]" />
                    الجنوب والفرات
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                    المقر الرئيسي (أربيل)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Rep Info & Phone Numbers Panel */}
          <div className="w-full min-w-0 lg:col-span-5 flex flex-col gap-3.5">
            {/* Active Selection & Search Card */}
            <div className="w-full min-w-0 bg-white border border-neutral-200/90 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0B4EA2] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-neutral-950 truncate">
                      {selectedGov === 'الكل' ? 'جميع مندوبي العراق' : `مندوبي ${selectedGov}`}
                    </h3>
                    <p className="text-[11px] text-neutral-500 tabular-nums">
                      {filteredReps.length} {filteredReps.length === 1 ? 'مندوب متاح' : 'مندوبين متاحين'}
                    </p>
                  </div>
                </div>

                {selectedGov !== 'الكل' && (
                  <button
                    type="button"
                    onClick={() => setSelectedGov('الكل')}
                    className="text-xs font-medium text-[#0B4EA2] bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    عرض الكل
                  </button>
                )}
              </div>

              {/* Quick Governorate Selector Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedGov('الكل')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedGov === 'الكل'
                      ? 'bg-neutral-950 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  الكل
                </button>
                {visibleMarkers.map((m) => (
                  <button
                    key={m.gov}
                    type="button"
                    onClick={() => handleSelectGovernorate(m.gov)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedGov === m.gov
                        ? 'bg-[#0B4EA2] text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {m.gov} ({m.repCount})
                  </button>
                ))}
              </div>

              {/* Search by name, gov, or phone */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم المندوب أو رقم الهاتف..."
                  className="w-full h-9 pr-8 pl-8 rounded-lg border border-neutral-200 bg-neutral-50 text-xs text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:border-[#0B4EA2]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="مسح البحث"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-800 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Filtered Sales Reps List */}
            <div className="space-y-3 lg:max-h-[455px] lg:overflow-y-auto lg:pl-1">
              {filteredReps.length > 0 ? (
                filteredReps.map((rep) => {
                  const regMeta = REGION_META[rep.regionGroup];
                  return (
                    <div
                      key={rep.id}
                      className="bg-white border border-neutral-200/90 rounded-xl p-4 flex flex-col gap-3 hover:border-blue-200 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <button
                              type="button"
                              onClick={() => setSelectedGov(rep.governorate)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md cursor-pointer transition-opacity hover:opacity-85"
                              style={{
                                backgroundColor: regMeta.softBg,
                                color: regMeta.colorHex,
                              }}
                            >
                              <MapPin className="w-3 h-3" />
                              <span>{rep.governorate}</span>
                            </button>
                            <span className="text-[10px] text-neutral-500">
                              {regMeta.label}
                            </span>
                          </div>
                          <h4 className="text-sm sm:text-base font-bold text-neutral-950">
                            {rep.name}
                          </h4>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2.5 border-t border-neutral-100">
                        {rep.phones.map((phone) => (
                          <div
                            key={phone}
                            className="flex items-center justify-between gap-2 bg-[#FAF9F7] rounded-lg px-3 py-2"
                          >
                            <a
                              href={`tel:${phone}`}
                              dir="ltr"
                              className="inline-flex items-center gap-2 text-xs font-mono-tabular font-semibold text-neutral-900 hover:text-[#0B4EA2]"
                            >
                              <Phone className="w-3.5 h-3.5 text-[#0B4EA2] shrink-0" />
                              <span>{phone}</span>
                            </a>

                            <div className="flex items-center gap-1 shrink-0">
                              <a
                                href={`tel:${phone}`}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-white bg-[#0B4EA2] hover:bg-[#093E82] px-2.5 py-1 rounded-md transition-colors"
                              >
                                اتصال
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopy(phone)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 hover:text-neutral-950 px-2 py-1 rounded-md hover:bg-neutral-200/70 transition-colors cursor-pointer whitespace-nowrap"
                                aria-label={`نسخ رقم ${rep.name}`}
                              >
                                {copiedPhone === phone ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-700" />
                                    <span className="text-emerald-700">تم</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>نسخ</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="bg-white border border-neutral-200 rounded-xl p-6 text-center text-xs sm:text-sm text-neutral-500">
                  لا يوجد مندوب مطابق للبحث أو التصفية الحالية.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
