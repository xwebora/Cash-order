import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Search,
  ShoppingBag,
  Phone,
  Mail,
  Globe,
  MapPin,
  X,
  LayoutGrid,
  Settings2,
} from 'lucide-react';
import { BrandId, CartItem, CmsState, Product } from './types/catalog';
import { loadCmsState, resetCmsState, saveCmsState } from './data/cmsStore';
import { BrandStorefront } from './components/BrandStorefront';
import { SalesDirectory } from './components/SalesDirectory';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { AdminPanel } from './components/AdminPanel';
import { assetUrl } from './utils/assetUrl';

type MobileTab = 'agencies' | 'sales' | 'admin';
const MOBILE_TAB_ORDER: Record<MobileTab, number> = {
  agencies: 0,
  sales: 1,
  admin: 2,
};

export default function App() {
  const prefersReducedMotion = useReducedMotion();
  const [cmsState, setCmsState] = useState<CmsState>(() => loadCmsState());
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const [activeBrand, setActiveBrand] = useState<BrandId | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('agencies');
  const [tabTransition, setTabTransition] = useState<'none' | 'next' | 'prev' | 'up'>('none');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [activeDeckIndex, setActiveDeckIndex] = useState(0);
  const [isDeckPaused, setIsDeckPaused] = useState(false);
  const [dragDeltaX, setDragDeltaX] = useState(0);
  const [isDraggingDeck, setIsDraggingDeck] = useState(false);
  const pointerStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    pointerId: number;
  } | null>(null);
  const didSwipeDeckRef = useRef(false);

  useEffect(() => {
    const res = saveCmsState(cmsState);
    setStorageWarning(res.ok ? null : res.error || null);
  }, [cmsState]);

  const { brands, products, salesReps, governorates, hq, siteCopy } = cmsState;

  const cartMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.product.id] = item.quantity;
    }
    return map;
  }, [cart]);

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleAddToCart = (product: Product, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [...prev, { product, quantity: qty }];
    });
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleEnterBrand = (brandId: BrandId) => {
    setTabTransition('up');
    setIsAdminOpen(false);
    setActiveBrand(brandId);
    setGlobalSearch('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdmin = () => {
    setTabTransition('next');
    setActiveBrand(null);
    setIsAdminOpen(true);
    setMobileTab('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitAdmin = () => {
    setTabTransition('prev');
    setIsAdminOpen(false);
    setMobileTab('agencies');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavToSection = (sectionId: string) => {
    if (isAdminOpen || activeBrand !== null) {
      setIsAdminOpen(false);
      setActiveBrand(null);
      setMobileTab('agencies');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleMobileTabChange = (tab: MobileTab) => {
    if (tab === mobileTab && activeBrand === null && !isCartOpen) return;
    if (activeBrand !== null) {
      setTabTransition('up');
    } else {
      const prevIdx = MOBILE_TAB_ORDER[mobileTab];
      const nextIdx = MOBILE_TAB_ORDER[tab];
      setTabTransition(nextIdx >= prevIdx ? 'next' : 'prev');
    }
    setIsCartOpen(false);
    setActiveBrand(null);
    setMobileTab(tab);
    setIsAdminOpen(tab === 'admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const mobileAnimClass =
    tabTransition === 'next'
      ? 'mobile-tab-next'
      : tabTransition === 'prev'
        ? 'mobile-tab-prev'
        : tabTransition === 'up'
          ? 'mobile-tab-up'
          : '';

  const globalResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    return products.filter((p) => {
      const hay = `${p.name} ${p.descriptionAr} ${p.categoryAr} ${p.brand} ${p.volume}`.toLowerCase();
      return hay.includes(q);
    }).slice(0, 9);
  }, [globalSearch, products]);

  const activeBrandMeta = activeBrand
    ? brands.find((b) => b.id === activeBrand)
    : undefined;

  const selectedProductBrand = selectedProduct
    ? brands.find((b) => b.id === selectedProduct.brand) || brands[0]
    : undefined;

  const safeDeckIndex = brands.length > 0 ? activeDeckIndex % brands.length : 0;

  useEffect(() => {
    if (prefersReducedMotion || isDeckPaused || brands.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveDeckIndex((prev) => (prev + 1) % brands.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isDeckPaused, brands.length]);

  const handleDeckPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (brands.length <= 1) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      pointerId: e.pointerId,
    };
    didSwipeDeckRef.current = false;
    setIsDraggingDeck(true);
    setIsDeckPaused(true);
  };

  const handleDeckPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 5 && Math.abs(dx) >= Math.abs(dy) * 0.85) {
      if (!didSwipeDeckRef.current) {
        didSwipeDeckRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture is unavailable
        }
      }
      setDragDeltaX(Math.max(-220, Math.min(220, dx)));
    }
  };

  const finishDeckPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const start = pointerStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const elapsed = Math.max(16, performance.now() - start.time);
    const velocityX = dx / elapsed; // px per ms
    pointerStartRef.current = null;
    setIsDraggingDeck(false);
    setDragDeltaX(0);
    setIsDeckPaused(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore if capture was already released
    }

    const isHorizontalGesture = Math.abs(dx) >= Math.abs(dy) * 0.85;
    const passedDistance = Math.abs(dx) > 28;
    const passedFlick = Math.abs(dx) > 14 && Math.abs(velocityX) > 0.28;

    if (!cancelled && brands.length > 1 && isHorizontalGesture && (passedDistance || passedFlick)) {
      didSwipeDeckRef.current = true;
      if (dx < 0) {
        setActiveDeckIndex((prev) => (prev + 1) % brands.length);
      } else {
        setActiveDeckIndex((prev) => (prev - 1 + brands.length) % brands.length);
      }
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#FAF9F7] text-[#14171A] pb-16 md:pb-0">
      {/* Top Bar: Sticky Mobile 2-Row App Header + 3-Zone Header on Desktop */}
      <header className="sticky top-0 left-0 right-0 w-full max-w-full z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200/90 shadow-[0_1px_12px_rgba(20,23,26,0.04)] no-print">
        <div
          className={`max-w-[1200px] mx-auto px-3.5 sm:px-6 lg:px-8 ${
            activeBrandMeta && !isAdminOpen
              ? 'h-14 md:h-16 flex items-center justify-between gap-2.5'
              : 'py-2 md:py-0 md:h-16 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4 xl:gap-6'
          }`}
        >
          {/* Zone 1 (Right in RTL, Row 2 on Mobile): Mobile Brand Back + Global Instant Search */}
          <div
            className={`flex items-center gap-2 sm:gap-3 min-w-0 order-2 md:order-1 ${
              activeBrandMeta && !isAdminOpen ? 'shrink-0' : 'w-full md:w-auto md:flex-initial'
            }`}
          >
            {activeBrandMeta && !isAdminOpen && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveBrand(null)}
                  className="md:hidden w-9 h-9 -mr-1 rounded-lg flex items-center justify-center text-neutral-700 hover:bg-neutral-100 cursor-pointer shrink-0"
                  aria-label="العودة إلى الوكالات"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdminOpen(false);
                    setActiveBrand(null);
                    setMobileTab('agencies');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="md:hidden inline-flex items-center gap-2 text-base font-bold tracking-tight text-neutral-950 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{activeBrandMeta.name}</span>
                </button>
              </>
            )}

            <div
              className={`relative min-w-0 ${
                activeBrandMeta && !isAdminOpen
                  ? 'hidden md:block md:w-[145px] lg:w-[175px] xl:w-[215px]'
                  : 'w-full md:w-[145px] lg:w-[175px] xl:w-[215px]'
              }`}
            >
              <label htmlFor="global-catalog-search" className="sr-only">
                {siteCopy.searchLabel} ({products.length} مستحضر)
              </label>
              <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="global-catalog-search"
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="ابحث في الوكالات والمنتجات..."
                className="w-full h-10 pr-9 pl-8 rounded-xl border border-neutral-200/90 bg-neutral-50 text-xs sm:text-sm text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:border-neutral-950 transition-colors"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-800 hover:bg-neutral-200/60 cursor-pointer"
                  aria-label="مسح البحث"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Zone 2: Single-line Navigation Links (Desktop) */}
          <nav
            className="hidden md:flex md:order-2 items-center gap-2.5 lg:gap-4 xl:gap-6 text-[11px] lg:text-xs xl:text-sm font-medium text-neutral-600"
            aria-label="التنقل الرئيسي"
          >
            <button
              type="button"
              onClick={() => handleNavToSection('agencies')}
              className="hover:text-neutral-950 hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              الوكالات الحصرية
            </button>
            <button
              type="button"
              onClick={() => handleNavToSection('sales-directory')}
              className="hover:text-neutral-950 hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              مندوبو المبيعات
            </button>
            <button
              type="button"
              onClick={() => handleNavToSection('contact')}
              className="hover:text-neutral-950 hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              التواصل
            </button>
            <button
              type="button"
              onClick={handleOpenAdmin}
              className={`hover:text-neutral-950 hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isAdminOpen ? 'text-neutral-950 font-semibold underline' : ''
              }`}
            >
              لوحة التحكم
            </button>
          </nav>

          {/* Zone 3 (Left in RTL, Row 1 on Mobile): Cart CTA (Desktop) + Official MED LAND Lockup */}
          <div
            className={`items-center justify-center md:justify-end gap-2.5 lg:gap-3.5 shrink-0 order-1 md:order-3 ${
              activeBrandMeta && !isAdminOpen ? 'hidden md:flex' : 'flex w-full md:w-auto'
            }`}
          >
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="hidden md:inline-flex h-9 lg:h-10 px-2.5 lg:px-3.5 xl:px-4 rounded-lg bg-neutral-950 text-white text-[11px] lg:text-xs font-semibold hover:bg-neutral-800 transition-colors items-center gap-1.5 lg:gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>سلة الطلبية</span>
              {totalCartItems > 0 && (
                <span className="font-mono-tabular bg-white text-neutral-950 px-1.5 py-0.5 rounded text-[11px] leading-none">
                  {totalCartItems}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsAdminOpen(false);
                setActiveBrand(null);
                setMobileTab('agencies');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label={hq.companyNameAr || siteCopy.siteName}
              className="inline-flex items-center justify-center max-w-full shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4A8B] rounded-lg py-0.5"
            >
              <div dir="ltr" className="flex items-center justify-center gap-2.5 h-8 lg:h-9 max-w-full">
                {siteCopy.companyLogo ? (
                  <img
                    src={assetUrl(siteCopy.companyLogo)}
                    alt={hq.companyNameAr || siteCopy.siteName}
                    referrerPolicy="no-referrer"
                    className="block h-8 lg:h-9 w-auto max-w-[136px] lg:max-w-[148px] object-contain object-center shrink-0"
                  />
                ) : (
                  <div className="w-[112px] h-8 lg:w-[130px] lg:h-9 overflow-hidden shrink-0">
                    <img
                      src={assetUrl('/assets/aistudio/22Artboard_2-8_b5bf2952.png')}
                      alt={hq.companyNameAr || 'MED LAND company'}
                      referrerPolicy="no-referrer"
                      className="block w-full h-full object-cover object-center"
                    />
                  </div>
                )}

                <span
                  aria-hidden="true"
                  className="block w-px h-8 lg:h-9 bg-[#C8D4E3] shrink-0"
                />

                <div className="h-8 lg:h-9 flex flex-col justify-between items-start text-left py-[1px] shrink-0">
                  <span
                    dir="rtl"
                    className="text-[11.5px] sm:text-[12px] lg:text-[13px] font-bold text-[#0B4A8B] leading-[1.15] tracking-tight whitespace-nowrap"
                  >
                    الموزع الرسمي في العراق
                  </span>
                  <span
                    dir="ltr"
                    className="text-[8.5px] sm:text-[9px] lg:text-[10px] font-medium text-[#5A6C80] leading-[1.1] tracking-tight whitespace-nowrap"
                  >
                    Official Distributor in Iraq
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Live Global Search Dropdown Panel */}
        {globalSearch.trim().length >= 2 && (
          <>
            <div
              className={`fixed inset-0 ${
                activeBrandMeta && !isAdminOpen ? 'top-14' : 'top-[96px]'
              } md:top-16 bg-black/25 backdrop-blur-[1px] z-30`}
              onClick={() => setGlobalSearch('')}
              aria-hidden="true"
            />
            <div className="absolute top-full inset-x-0 z-40 px-4 sm:px-6 lg:px-8 pt-2">
              <div className="max-w-[1200px] mx-auto bg-white border border-neutral-200 rounded-2xl shadow-xl p-4 sm:p-6 max-h-[75vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4 sm:mb-5">
                  <h2 className="text-sm font-semibold text-neutral-900">
                    نتائج البحث عن "{globalSearch}" ({globalResults.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setGlobalSearch('')}
                    className="text-xs font-medium text-neutral-500 hover:text-neutral-900 cursor-pointer"
                  >
                    إغلاق
                  </button>
                </div>
                {globalResults.length > 0 ? (
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                    {globalResults.map((p) => {
                      const bMeta = brands.find((b) => b.id === p.brand) || brands[0];
                      return (
                        <ProductCard
                          key={p.id}
                          product={p}
                          brandName={bMeta?.name}
                          accentHex={bMeta?.accentHex || '#14171A'}
                          quantityInCart={cartMap[p.id] || 0}
                          onAdd={(item) => handleAddToCart(item, 1)}
                          onUpdateQty={handleUpdateQty}
                          onSelect={(prod) => {
                            setGlobalSearch('');
                            setSelectedProduct(prod);
                          }}
                          showBrandLabel
                        />
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-neutral-500 py-4 text-center">
                    لا توجد نتائج مطابقة لعبارة البحث.
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full min-w-0">
        {isAdminOpen ? (
          <div key="mobile-admin-view" className={mobileAnimClass}>
            <AdminPanel
              cmsState={cmsState}
              storageWarning={storageWarning}
              onUpdateState={(updater) => setCmsState(updater)}
              onResetDefaults={() => setCmsState(resetCmsState())}
              onExitAdmin={handleExitAdmin}
            />
          </div>
        ) : activeBrandMeta ? (
          <div key={`brand-view-${activeBrandMeta.id}`} className="mobile-tab-up">
            <BrandStorefront
              brand={activeBrandMeta}
              brands={brands}
              products={products}
              cartMap={cartMap}
              onBackHome={() => {
                setTabTransition('up');
                setActiveBrand(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSwitchBrand={handleEnterBrand}
              onAdd={(p) => handleAddToCart(p, 1)}
              onUpdateQty={handleUpdateQty}
              onSelectProduct={setSelectedProduct}
            />
          </div>
        ) : (
          <>
            {/* Agencies Tab View */}
            <div className={mobileTab === 'agencies' ? `block ${mobileAnimClass}` : 'hidden md:block'}>
              {/* Editorial Storefront Hero */}
              <section>
                <h1 className="sr-only">{siteCopy.heroTitle}</h1>

                {/* Full-Width Hero Interactive Stacked 3D Agency Deck (All Screens & Dynamic Brands) */}
                {brands.length > 0 && (
                  <div
                    dir="ltr"
                    onMouseEnter={() => setIsDeckPaused(true)}
                    onMouseLeave={() => setIsDeckPaused(false)}
                    onFocus={() => setIsDeckPaused(true)}
                    onBlur={() => setIsDeckPaused(false)}
                    onPointerDown={handleDeckPointerDown}
                    onPointerMove={handleDeckPointerMove}
                    onPointerUp={(e) => finishDeckPointer(e, false)}
                    onPointerCancel={(e) => finishDeckPointer(e, true)}
                    onDragStart={(e) => e.preventDefault()}
                    style={{ backgroundColor: siteCopy.heroBackgroundColor || '#F3EDE2' }}
                    className="relative w-full overflow-hidden border-b border-neutral-200/80 px-2 sm:px-6 py-5 sm:py-8 lg:py-10 flex flex-col items-center justify-center min-h-[350px] sm:min-h-[455px] md:min-h-[520px] lg:min-h-[620px] xl:min-h-[670px] select-none touch-pan-y cursor-grab active:cursor-grabbing"
                  >
                    {/* Configurable Backdrop Image (Only shown when a background image is chosen in Control Panel) */}
                    {siteCopy.heroBackground && siteCopy.heroBackground !== 'none' && (
                      <>
                        <img
                          src={assetUrl(siteCopy.heroBackground)}
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          referrerPolicy="no-referrer"
                          style={{
                            objectFit: siteCopy.heroBackgroundFit === 'contain' ? 'contain' : 'cover',
                            objectPosition: `${siteCopy.heroBackgroundPosX ?? 50}% ${siteCopy.heroBackgroundPosY ?? 50}%`,
                            transform: `scale(${siteCopy.heroBackgroundZoom ?? (siteCopy.heroBackgroundFit === 'contain' ? 1 : 1.02)})`,
                            transformOrigin: `${siteCopy.heroBackgroundPosX ?? 50}% ${siteCopy.heroBackgroundPosY ?? 50}%`,
                          }}
                          className="pointer-events-none absolute inset-0 w-full h-full"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-white/10 to-[#FAF9F7]/50"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.22)_0%,rgba(20,23,26,0.08)_100%)]"
                        />
                      </>
                    )}

                    {/* Stacked Depth Stage (Exact A4 210:297 Proportions on Mobile, Tablet & Desktop) */}
                    <div className="relative w-full max-w-[390px] sm:max-w-[520px] md:max-w-[600px] lg:max-w-[710px] xl:max-w-[770px] h-[310px] sm:h-[405px] md:h-[465px] lg:h-[555px] xl:h-[600px] mx-auto">
                      {brands.map((b, idx) => {
                        const total = brands.length;
                        const offset = (idx - safeDeckIndex + total) % total;
                        const p = total > 1 ? Math.max(-1, Math.min(1, dragDeltaX / 200)) : 0;

                        let xNum = 98;
                        let scaleTarget = 0.62;
                        let opacityTarget = 0;
                        let rotateTarget = 0;
                        let zTarget = 1;

                        if (total === 1) {
                          xNum = -50;
                          scaleTarget = 1;
                          opacityTarget = 1;
                          zTarget = 30;
                        } else if (total === 2) {
                          if (offset === 0) {
                            xNum = p < 0 ? p * 22 : p * 54;
                            scaleTarget = p < 0 ? 1 + p * 0.1 : 1 - p * 0.15;
                            rotateTarget = p * 2.5;
                            opacityTarget = 1;
                            zTarget = p > 0.45 ? 20 : 30;
                          } else {
                            xNum = 54 - Math.abs(p) * 54;
                            scaleTarget = 0.85 + Math.abs(p) * 0.15;
                            rotateTarget = 0;
                            opacityTarget = 1;
                            zTarget = Math.abs(p) > 0.45 ? 32 : 20;
                          }
                        } else if (offset === 0) {
                          xNum = p < 0 ? p * 28 : p * 54;
                          scaleTarget = p < 0 ? 1 + p * 0.12 : 1 - p * 0.15;
                          rotateTarget = p < 0 ? p * 3.5 : p * 1.5;
                          opacityTarget = 1;
                          zTarget = p > 0.35 ? 20 : 30;
                        } else if (offset === 1) {
                          xNum = p < 0 ? 54 + p * 54 : 54 + p * 42;
                          scaleTarget = p < 0 ? 0.85 - p * 0.15 : 0.85 - p * 0.15;
                          opacityTarget = 1;
                          zTarget = p < -0.45 ? 32 : 20;
                        } else if (total === 3 && offset === 2) {
                          xNum = p < 0 ? 96 + p * 42 : 96 - p * 96;
                          scaleTarget = p < 0 ? 0.7 - p * 0.15 : 0.7 + p * 0.3;
                          opacityTarget = 1;
                          zTarget = p > 0.25 ? 34 : 10;
                        } else if (offset === 2) {
                          xNum = p < 0 ? 96 + p * 42 : 96 + p * 6;
                          scaleTarget = p < 0 ? 0.7 - p * 0.15 : 0.7 - p * 0.1;
                          opacityTarget = p > 0 ? Math.max(0, 1 - p * 1.4) : 1;
                          zTarget = 10;
                        } else if (offset === total - 1) {
                          xNum = p > 0 ? 98 - p * 98 : 98;
                          scaleTarget = p > 0 ? 0.62 + p * 0.38 : 0.62;
                          opacityTarget = p > 0 ? Math.min(1, p * 1.6) : 0;
                          zTarget = p > 0.25 ? 34 : 5;
                        } else if (offset === 3) {
                          xNum = p < 0 ? 98 + p * 2 : 98;
                          scaleTarget = p < 0 ? 0.62 - p * 0.08 : 0.62;
                          opacityTarget = p < 0 ? Math.min(1, -p * 1.6) : 0;
                          zTarget = 8;
                        }

                        const isVisible =
                          total === 1 ||
                          offset <= 2 ||
                          (p > 0.02 && offset === total - 1) ||
                          (p < -0.02 && offset === 3);

                        return (
                          <motion.button
                            key={b.id}
                            type="button"
                            dir="rtl"
                            aria-label={`${b.name} — ${b.nameAr}`}
                            onClick={() => {
                              if (didSwipeDeckRef.current) {
                                didSwipeDeckRef.current = false;
                                return;
                              }
                              handleEnterBrand(b.id);
                            }}
                            initial={false}
                            animate={{
                              x: `${xNum}%`,
                              y: '-50%',
                              scale: scaleTarget,
                              rotate: rotateTarget,
                              opacity: opacityTarget,
                            }}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : isDraggingDeck && didSwipeDeckRef.current
                                  ? { duration: 0 }
                                  : {
                                      type: 'spring',
                                      stiffness: 220,
                                      damping: 26,
                                      mass: 0.85,
                                    }
                            }
                            style={{
                              left: total === 1 ? '50%' : '2%',
                              top: '50%',
                              zIndex: zTarget,
                              willChange: 'transform, opacity',
                              pointerEvents: isVisible ? 'auto' : 'none',
                            }}
                            className="group absolute w-[210px] h-[297px] sm:w-[273px] sm:h-[386px] md:w-[315px] md:h-[446px] lg:w-[378px] lg:h-[535px] xl:w-[410px] xl:h-[580px] aspect-[210/297] rounded-[3px] sm:rounded-[5px] bg-[#F7F4EE] border border-neutral-300/75 shadow-[14px_6px_20px_-2px_rgba(15,23,42,0.22),4px_2px_6px_-1px_rgba(15,23,42,0.12)] text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4EA2]"
                          >
                            {/* Underlying Inner Magazine Page (Revealed Under the Curled Top-Right Corner) */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-[3px] sm:rounded-[5px] bg-gradient-to-bl from-[#FFFFFF] via-[#F6F2EA] to-[#ECE6DB] overflow-hidden border border-white/95"
                            >
                              {/* Subtle inner page editorial lines visible in top-right corner */}
                              <div className="absolute top-2.5 right-2.5 flex flex-col items-end gap-1 opacity-55">
                                <span
                                  className="block w-5 sm:w-7 h-[2px] rounded-full"
                                  style={{ backgroundColor: b.accentHex }}
                                />
                                <span className="block w-7 sm:w-9 h-[1.5px] bg-neutral-400/70 rounded-full" />
                                <span className="block w-4 sm:w-6 h-[1.5px] bg-neutral-400/50 rounded-full" />
                              </div>
                            </div>

                            {/* Clipped Front Glossy Cover Layer */}
                            <div
                              style={{
                                clipPath:
                                  'polygon(0% 0%, 84% 0%, 100% 11.31%, 100% 100%, 0% 100%)',
                              }}
                              className="absolute inset-0 rounded-[3px] sm:rounded-[5px] overflow-hidden border border-white/90 bg-neutral-100"
                            >
                              {/* Cover Photography */}
                              {b.heroImage ? (
                                <img
                                  src={assetUrl(b.heroImage)}
                                  alt={b.name}
                                  draggable={false}
                                  referrerPolicy="no-referrer"
                                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                />
                              ) : (
                                <div
                                  className="absolute inset-0 w-full h-full flex items-center justify-center p-4"
                                  style={{ backgroundColor: b.darkSurfaceHex || b.accentHex }}
                                />
                              )}

                              {/* Subtle Glossy Paper Specular Sheen & Crisp Left Spine Highlight */}
                              <div
                                aria-hidden="true"
                                style={{
                                  background:
                                    'linear-gradient(125deg, rgba(255,255,255,0.18) 0%, transparent 36%, rgba(255,255,255,0.05) 62%, transparent 100%)',
                                }}
                                className="pointer-events-none absolute inset-0"
                              />
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-y-0 left-0 w-[2px] bg-white/40"
                              />
                            </div>

                            {/* Curled Top-Right Magazine Page Corner Flap (Localized Curl Shadow) */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute top-0 right-0 z-20 w-[16.5%] aspect-square transition-transform duration-300 origin-bottom-left group-hover:scale-[1.06]"
                            >
                              <svg
                                viewBox="0 0 100 100"
                                className="w-full h-full overflow-visible drop-shadow-[-2px_3px_4px_rgba(15,23,42,0.28)]"
                              >
                                <defs>
                                  <linearGradient
                                    id={`mag-curl-${b.id}`}
                                    x1="15%"
                                    y1="85%"
                                    x2="75%"
                                    y2="25%"
                                  >
                                    <stop offset="0%" stopColor="#E6E1D8" />
                                    <stop offset="35%" stopColor="#FFFFFF" />
                                    <stop offset="72%" stopColor="#F5F1E9" />
                                    <stop offset="100%" stopColor="#DDD7CC" />
                                  </linearGradient>
                                </defs>
                                {/* Subtle crease shadow beneath the curled corner */}
                                <path
                                  d="M 0,0 L 100,100 L 82,100 L 0,18 Z"
                                  fill="rgba(15,23,42,0.10)"
                                />
                                {/* Curved 3D rolled magazine corner */}
                                <path
                                  d="M 0,0 C 4,40 6,74 14,88 C 28,95 62,96 100,100 C 56,52 46,42 0,0 Z"
                                  fill={`url(#mag-curl-${b.id})`}
                                  stroke="rgba(203,213,225,0.85)"
                                  strokeWidth="1"
                                />
                              </svg>
                            </div>
                          </motion.button>
                      );
                    })}
                    </div>

                    {/* Pagination Dots */}
                    {brands.length > 1 && (
                      <div
                        onPointerDown={(e) => e.stopPropagation()}
                        className="relative z-10 mt-4 sm:mt-6 inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-white/75 backdrop-blur-md border border-white/80 shadow-xs"
                        aria-label="التنقل بين الوكالات"
                      >
                        {brands.map((b, idx) => {
                          const isActive = idx === safeDeckIndex;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => setActiveDeckIndex(idx)}
                              aria-label={`عرض وكالة ${b.name}`}
                              aria-current={isActive ? 'true' : undefined}
                              className={`rounded-full transition-all duration-300 cursor-pointer ${
                                isActive
                                  ? 'w-2.5 h-2.5 bg-[#0B4EA2] scale-110'
                                  : 'w-2 h-2 bg-neutral-300 hover:bg-neutral-400'
                              }`}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Section 1: Dedicated Brand Portals */}
              <section id="agencies" className="w-full overflow-x-hidden py-7 sm:py-16 border-t border-neutral-200/80 bg-white">
                <div className="max-w-[1200px] mx-auto px-3 sm:px-6 lg:px-8">
                  <div className="mb-5 sm:mb-10">
                    <p className="text-xs font-semibold text-neutral-500 mb-1.5 sm:mb-2">
                      {siteCopy.agenciesKicker}
                    </p>
                    <h2 className="text-xl sm:text-3xl font-semibold text-neutral-950 headline-balance">
                      {siteCopy.agenciesTitle}
                    </h2>
                    <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-neutral-600 max-w-2xl">
                      {siteCopy.agenciesSubtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-7">
                    {brands.map((brand) => (
                        <article
                          key={brand.id}
                          className="group flex flex-col bg-[#FAF9F7] border border-neutral-200/90 rounded-xl sm:rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-16px_rgba(20,23,26,0.12)]"
                        >
                          <button
                            type="button"
                            onClick={() => handleEnterBrand(brand.id)}
                            className="block shrink-0 relative aspect-[210/297] w-full overflow-hidden bg-neutral-200 cursor-pointer"
                          >
                            {brand.heroImage ? (
                              <img
                                src={assetUrl(brand.heroImage)}
                                alt={brand.name}
                                referrerPolicy="no-referrer"
                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div
                                className="absolute inset-0 w-full h-full flex items-center justify-center"
                                style={{ backgroundColor: brand.darkSurfaceHex || brand.accentHex }}
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                            <div className="absolute bottom-2.5 right-2.5 left-2.5 sm:bottom-4 sm:right-4 sm:left-4 flex flex-col items-center justify-center text-center text-white gap-1.5 sm:gap-2">
                              {brand.logoImage && (
                                <img
                                  src={assetUrl(brand.logoImage)}
                                  alt={brand.name}
                                  referrerPolicy="no-referrer"
                                  className="h-6 sm:h-9 w-auto max-w-[80px] sm:max-w-[100px] object-contain bg-white/95 rounded-md sm:rounded-lg px-2 py-0.5 sm:px-2.5 sm:py-1 shrink-0"
                                />
                              )}
                              <div className="w-full text-center">
                                <span className="block text-[10px] sm:text-[11px] text-white/85 text-center leading-tight">
                                  {brand.origin}
                                </span>
                                <h3
                                  dir="ltr"
                                  className={`text-base sm:text-2xl md:text-3xl text-center leading-tight ${
                                    brand.id === 'avene'
                                      ? 'font-brand-avene'
                                      : brand.id === 'primaderm'
                                        ? 'font-brand-primaderm'
                                        : brand.id === 'bioderma'
                                          ? 'font-brand-bioderma'
                                          : 'font-brand-default'
                                  }`}
                                >
                                  {brand.name}
                                </h3>
                              </div>
                            </div>
                          </button>

                          <div className="p-2.5 sm:p-5 mt-auto">
                            <button
                              type="button"
                              onClick={() => handleEnterBrand(brand.id)}
                              style={{ backgroundColor: brand.accentHex }}
                              className="w-full min-h-[38px] sm:h-11 px-2 sm:px-4 py-1.5 sm:py-0 rounded-lg text-[11px] sm:text-xs font-semibold text-white hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-1 sm:gap-2 text-center leading-snug cursor-pointer"
                            >
                              <span>الدخول إلى وكالة {brand.id === 'avene' ? 'Avène' : brand.name}</span>
                              <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                            </button>
                          </div>
                        </article>
                      ))}
                  </div>
                </div>
              </section>
            </div>

            {/* Section 2: Sales Directory (Visible in Agencies & Sales tabs on mobile, and always on desktop) */}
            <div
              className={
                mobileTab === 'agencies' || mobileTab === 'sales'
                  ? `block ${mobileAnimClass}`
                  : 'hidden md:block'
              }
            >
              <SalesDirectory
                salesReps={salesReps}
                governorates={governorates}
                siteCopy={siteCopy}
                hq={hq}
              />
            </div>
          </>
        )}
      </main>

      {/* Institutional Footer */}
      <footer
        id="contact"
        className={`w-full overflow-x-hidden bg-[#14171A] text-neutral-300 border-t border-neutral-800 no-print ${
          isAdminOpen || activeBrandMeta || mobileTab !== 'agencies' ? 'hidden md:block' : 'block'
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 sm:pb-10 border-b border-neutral-800">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-3">
                {siteCopy.companyLogo && (
                  <div className="h-9 sm:h-10 max-w-[120px] bg-white/95 rounded-lg px-2.5 py-1 flex items-center justify-center shrink-0">
                    <img
                      src={assetUrl(siteCopy.companyLogo)}
                      alt={hq.companyNameAr}
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full w-auto h-auto object-contain object-center"
                    />
                  </div>
                )}
                <h2 className="text-base sm:text-lg font-semibold text-white">
                  {hq.companyNameAr}
                </h2>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed flex items-start gap-2">
                <MapPin className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />
                <span>{hq.address}</span>
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-xs">
                <a
                  href={`mailto:${hq.email}`}
                  className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-white"
                >
                  <Mail className="w-3.5 h-3.5 text-neutral-500" />
                  <span>{hq.email}</span>
                </a>
                <a
                  href={hq.website.startsWith('http') ? hq.website : `https://${hq.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-white"
                >
                  <Globe className="w-3.5 h-3.5 text-neutral-500" />
                  <span>{hq.website}</span>
                </a>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-xs font-semibold text-white">الدخول السريع للوكالات</h3>
              <ul className="space-y-2 text-xs">
                {brands.map((b) => (
                  <li key={b.id}>
                    <button
                      type="button"
                      onClick={() => handleEnterBrand(b.id)}
                      className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {b.name} — {b.nameAr}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-white">أرقام الإدارة الرئيسية</h3>
              <div className="flex flex-col gap-1.5">
                {hq.phones.map((ph, idx) => (
                  <a
                    key={`${ph}-${idx}`}
                    href={`tel:${ph}`}
                    dir="ltr"
                    className="inline-flex items-center gap-2 text-xs font-mono-tabular text-neutral-300 hover:text-white w-fit"
                  >
                    <Phone className="w-3.5 h-3.5 text-neutral-500" />
                    <span>{ph}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-500">
            <span>{siteCopy.footerCopyright}</span>
            <span>{brands.map((b) => b.name).join(' · ')}</span>
          </div>
        </div>
      </footer>

      {/* Mobile App Fixed Bottom Tab Bar (4 Tabs: Agencies, Reps, Cart, Admin) */}
      <nav
        aria-label="التنقل السفلي للتطبيق"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200/90 shadow-[0_-4px_20px_rgba(20,23,26,0.06)] no-print"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-4 items-center h-[60px]">
          <button
            type="button"
            onClick={() => handleMobileTabChange('agencies')}
            className={`relative h-full flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-95 cursor-pointer ${
              !isCartOpen && !isAdminOpen && (mobileTab === 'agencies' || activeBrand !== null)
                ? 'text-neutral-950'
                : 'text-neutral-400 hover:text-neutral-700'
            }`}
          >
            {!isCartOpen && !isAdminOpen && (mobileTab === 'agencies' || activeBrand !== null) && (
              <motion.span
                layoutId={prefersReducedMotion ? undefined : 'mobile-bottom-tab-indicator'}
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full"
                style={{ backgroundColor: activeBrandMeta?.accentHex || '#14171A' }}
              />
            )}
            <LayoutGrid
              className={`w-5 h-5 transition-transform duration-150 ${
                !isCartOpen && !isAdminOpen && (mobileTab === 'agencies' || activeBrand !== null)
                  ? 'scale-105'
                  : 'scale-100'
              }`}
            />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              الوكالات
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleMobileTabChange('sales')}
            className={`relative h-full flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-95 cursor-pointer ${
              !isCartOpen && !isAdminOpen && activeBrand === null && mobileTab === 'sales'
                ? 'text-neutral-950'
                : 'text-neutral-400 hover:text-neutral-700'
            }`}
          >
            {!isCartOpen && !isAdminOpen && activeBrand === null && mobileTab === 'sales' && (
              <motion.span
                layoutId={prefersReducedMotion ? undefined : 'mobile-bottom-tab-indicator'}
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full bg-neutral-950"
              />
            )}
            <MapPin
              className={`w-5 h-5 transition-transform duration-150 ${
                !isCartOpen && !isAdminOpen && activeBrand === null && mobileTab === 'sales'
                  ? 'scale-105'
                  : 'scale-100'
              }`}
            />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              المندوبون
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className={`relative h-full flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-95 cursor-pointer ${
              isCartOpen ? 'text-neutral-950' : 'text-neutral-400 hover:text-neutral-700'
            }`}
          >
            {isCartOpen && (
              <motion.span
                layoutId={prefersReducedMotion ? undefined : 'mobile-bottom-tab-indicator'}
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full bg-neutral-950"
              />
            )}
            <div
              className={`relative transition-transform duration-150 ${
                isCartOpen ? 'scale-105' : 'scale-100'
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              {totalCartItems > 0 && (
                <span className="absolute -top-1.5 -left-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-neutral-950 text-white font-mono-tabular text-[10px] font-semibold flex items-center justify-center leading-none">
                  {totalCartItems}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              السلة
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleMobileTabChange('admin')}
            className={`relative h-full flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-95 cursor-pointer ${
              !isCartOpen && isAdminOpen
                ? 'text-neutral-950'
                : 'text-neutral-400 hover:text-neutral-700'
            }`}
          >
            {!isCartOpen && isAdminOpen && (
              <motion.span
                layoutId={prefersReducedMotion ? undefined : 'mobile-bottom-tab-indicator'}
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full bg-neutral-950"
              />
            )}
            <Settings2
              className={`w-5 h-5 transition-transform duration-150 ${
                !isCartOpen && isAdminOpen ? 'scale-105' : 'scale-100'
              }`}
            />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              الإدارة
            </span>
          </button>
        </div>
      </nav>

      {/* Product Detail Quick-View Modal */}
      <ProductModal
        product={selectedProduct}
        brand={selectedProductBrand}
        allProducts={products}
        quantityInCart={selectedProduct ? cartMap[selectedProduct.id] || 0 : 0}
        onClose={() => setSelectedProduct(null)}
        onAdd={(p, q) => handleAddToCart(p, q)}
        onUpdateQty={handleUpdateQty}
        onSelectProduct={setSelectedProduct}
      />

      {/* Cash Order Cart & Invoice Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        brands={brands}
        salesReps={salesReps}
        governorates={governorates}
        companyNameAr={hq.companyNameAr}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveItem}
        onClear={() => setCart([])}
      />
    </div>
  );
}
