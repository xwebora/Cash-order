import React, { useMemo, useState, useEffect } from 'react';
import { ArrowRight, Search, FileText, SlidersHorizontal } from 'lucide-react';
import { BrandId, BrandMeta, Product } from '../types/catalog';
import { ProductCard } from './ProductCard';
import { assetUrl } from '../utils/assetUrl';

interface BrandStorefrontProps {
  brand: BrandMeta;
  brands: BrandMeta[];
  products: Product[];
  cartMap: Record<string, number>;
  onBackHome: () => void;
  onSwitchBrand: (brandId: BrandId) => void;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onSelectProduct: (product: Product) => void;
}

export const BrandStorefront: React.FC<BrandStorefrontProps> = ({
  brand,
  brands,
  products,
  cartMap,
  onBackHome,
  onSwitchBrand,
  onAdd,
  onUpdateQty,
  onSelectProduct,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyNew, setOnlyNew] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>('default');

  useEffect(() => {
    setActiveCategory('all');
    setSearchQuery('');
    setOnlyNew(false);
    setSortBy('default');
  }, [brand.id]);

  const brandProducts = useMemo(
    () => products.filter((p) => p.brand === brand.id),
    [products, brand.id]
  );

  const newCount = useMemo(
    () => brandProducts.filter((p) => p.isNew).length,
    [brandProducts]
  );

  const categoryOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    brand.categories.forEach((cat, idx) => {
      if (cat.id !== 'all') {
        map.set(cat.id, idx);
      }
    });
    return map;
  }, [brand.categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = brandProducts.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (onlyNew && !p.isNew) return false;
      if (q) {
        const hay = `${p.name} ${p.descriptionAr} ${p.categoryAr} ${p.volume}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else {
      list = [...list].sort((a, b) => {
        const orderA = categoryOrderMap.get(a.category) ?? Number.MAX_SAFE_INTEGER;
        const orderB = categoryOrderMap.get(b.category) ?? Number.MAX_SAFE_INTEGER;
        return orderA - orderB;
      });
    }
    return list;
  }, [brandProducts, activeCategory, onlyNew, searchQuery, sortBy, categoryOrderMap]);

  const groupedSections = useMemo(() => {
    if (activeCategory !== 'all' || sortBy !== 'default') return null;

    const groups: { id: string; labelAr: string; items: Product[] }[] = [];
    const byCat = new Map<string, Product[]>();

    for (const p of filteredProducts) {
      const existing = byCat.get(p.category);
      if (existing) {
        existing.push(p);
      } else {
        byCat.set(p.category, [p]);
      }
    }

    for (const cat of brand.categories) {
      if (cat.id === 'all') continue;
      const items = byCat.get(cat.id);
      if (items && items.length > 0) {
        groups.push({ id: cat.id, labelAr: cat.labelAr, items });
        byCat.delete(cat.id);
      }
    }

    for (const [catId, items] of byCat.entries()) {
      if (items.length > 0) {
        groups.push({
          id: catId,
          labelAr: items[0].categoryAr || catId,
          items,
        });
      }
    }

    return groups;
  }, [activeCategory, sortBy, filteredProducts, brand.categories]);

  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      {/* Workspace Brand Navigation Strip (keeps Top Bar clean) */}
      <div className="bg-white border-b border-neutral-200/80">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-neutral-950 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[36px]"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى بوابة الوكالات</span>
          </button>

          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5" role="tablist" aria-label="التبديل بين الوكالات">
            {brands.map((b) => {
              const isActive = b.id === brand.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSwitchBrand(b.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-white shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                  }`}
                  style={isActive ? { backgroundColor: b.accentHex } : undefined}
                >
                  {b.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dedicated Brand Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-6 sm:pb-10">
        <div
          className="rounded-2xl overflow-hidden border border-neutral-200/90 bg-white grid grid-cols-1 lg:grid-cols-12 items-stretch"
        >
          {/* Text Column */}
          <div className="lg:col-span-7 p-5 sm:p-10 lg:p-12 flex flex-col justify-between order-2 lg:order-1">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 mb-3 sm:mb-4">
                <span className="font-semibold" style={{ color: brand.accentTextHex }}>
                  {brand.labName}
                </span>
                <span aria-hidden="true">·</span>
                <span>{brand.origin}</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">{brand.catalogEdition}</span>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {brand.logoImage && (
                  <img
                    src={assetUrl(brand.logoImage)}
                    alt={`${brand.name} logo`}
                    referrerPolicy="no-referrer"
                    className="h-10 sm:h-12 w-auto max-w-[140px] object-contain bg-white border border-neutral-100 rounded-lg px-2 py-1"
                  />
                )}
                <h1
                  dir="ltr"
                  className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-neutral-950 text-right headline-balance"
                >
                  {brand.name}
                </h1>
              </div>

              <p className="mt-2 sm:mt-3 text-base sm:text-lg font-medium text-neutral-800 headline-balance">
                {brand.taglineAr}
              </p>

              <p className="mt-2 sm:mt-3 text-sm sm:text-[15px] leading-relaxed text-neutral-600 max-w-2xl">
                {brand.descriptionAr}
              </p>
            </div>

            <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-4 sm:gap-6">
              <div className="flex flex-wrap items-center gap-5 sm:gap-6">
                {brand.highlights.map((h) => (
                  <div key={h.label}>
                    <span className="block text-[11px] text-neutral-400">{h.label}</span>
                    <span className="text-xs sm:text-sm font-semibold text-neutral-900 tabular-nums">
                      {h.value}
                    </span>
                  </div>
                ))}
              </div>

              {brand.pdfPath && (
                <a
                  href={assetUrl(brand.pdfPath)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-300 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <FileText className="w-4 h-4" style={{ color: brand.accentHex }} />
                  <span>الكتالوج الرسمي PDF</span>
                </a>
              )}
            </div>
          </div>

          {/* Brand Artwork Column */}
          <div className="lg:col-span-5 relative h-48 sm:min-h-[280px] lg:min-h-[380px] bg-neutral-100 order-1 lg:order-2">
            {brand.heroImage ? (
              <img
                src={assetUrl(brand.heroImage)}
                alt={brand.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div
                className="w-full h-full flex flex-col items-center justify-center p-6 text-white"
                style={{ backgroundColor: brand.darkSurfaceHex || brand.accentHex }}
              >
                {brand.logoImage && (
                  <img
                    src={assetUrl(brand.logoImage)}
                    alt={brand.name}
                    className="h-16 w-auto object-contain mb-3 bg-white/95 rounded-xl p-2"
                  />
                )}
                <span dir="ltr" className="font-display text-2xl font-semibold">
                  {brand.name}
                </span>
              </div>
            )}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(20,23,26,0.35) 0%, rgba(20,23,26,0.0) 45%)',
              }}
            />
          </div>
        </div>
      </section>

      {/* Catalog Controls & Category Tabs */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-24 md:pb-20">
        <div className="w-full min-w-0 bg-white border border-neutral-200/90 rounded-2xl sm:rounded-xl p-3.5 sm:p-5 mb-6 sm:mb-8 space-y-3.5 sm:space-y-4">
          {/* Category Segmented Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {brand.categories.map((cat) => {
              const isSelected = activeCategory === cat.id;
              const count =
                cat.id === 'all'
                  ? brandProducts.length
                  : brandProducts.filter((p) => p.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl sm:rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200/70'
                  }`}
                  style={isSelected ? { backgroundColor: brand.accentHex } : undefined}
                >
                  <span>{cat.labelAr}</span>
                  <span
                    className={`font-mono-tabular text-[11px] ${
                      isSelected ? 'text-white/80' : 'text-neutral-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Refine Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-neutral-100">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-neutral-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`ابحث في منتجات ${brand.name}...`}
                className="w-full h-11 sm:h-10 pr-10 pl-3 rounded-xl sm:rounded-lg border border-neutral-200 bg-[#FAF9F7] text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {newCount > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyNew((v) => !v)}
                  className={`h-10 px-3.5 rounded-xl sm:rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    onlyNew
                      ? 'bg-neutral-900 text-white border-neutral-900'
                      : 'bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  جديد 2026 ({newCount})
                </button>
              )}

              <div className="inline-flex items-center gap-2 border border-neutral-200 rounded-xl sm:rounded-lg px-3 h-10 bg-white flex-1 sm:flex-initial">
                <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'default' | 'price-asc' | 'price-desc')
                  }
                  aria-label="ترتيب المنتجات"
                  className="text-xs font-medium text-neutral-700 bg-transparent focus:outline-none cursor-pointer w-full"
                >
                  <option value="default">الترتيب حسب الكتالوج</option>
                  <option value="price-asc">السعر: من الأقل للأعلى</option>
                  <option value="price-desc">السعر: من الأعلى للأقل</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between mb-4 sm:mb-5 text-xs text-neutral-500">
          <span>
            عرض <strong className="text-neutral-900 tabular-nums">{filteredProducts.length}</strong>{' '}
            من أصل <strong className="text-neutral-900 tabular-nums">{brandProducts.length}</strong>{' '}
            مستحضر طبي
          </span>
          {(activeCategory !== 'all' || searchQuery || onlyNew) && (
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
                setOnlyNew(false);
              }}
              className="text-neutral-700 underline underline-offset-4 hover:text-neutral-950 cursor-pointer"
            >
              إعادة ضبط الفلاتر
            </button>
          )}
        </div>

        {/* 2-Column Mobile App Grid -> 3-Column Desktop Grid (Grouped by Category on 'All') */}
        {filteredProducts.length > 0 ? (
          groupedSections ? (
            <div className="space-y-8 sm:space-y-10">
              {groupedSections.map((group) => (
                <div key={group.id} className="space-y-3.5 sm:space-y-4">
                  <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-neutral-200/80">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: brand.accentHex }}
                      />
                      <h2 className="text-sm sm:text-base font-bold text-neutral-950 truncate">
                        {group.labelAr}
                      </h2>
                      <span className="text-[11px] font-mono-tabular font-medium text-neutral-500 bg-white border border-neutral-200 px-2 py-0.5 rounded-md shrink-0">
                        {group.items.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveCategory(group.id)}
                      className="text-[11px] sm:text-xs font-medium text-neutral-600 hover:text-neutral-950 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      عرض القسم فقط
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                    {group.items.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        brandName={brand.name}
                        accentHex={brand.accentHex}
                        quantityInCart={cartMap[product.id] || 0}
                        onAdd={onAdd}
                        onUpdateQty={onUpdateQty}
                        onSelect={onSelectProduct}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  brandName={brand.name}
                  accentHex={brand.accentHex}
                  quantityInCart={cartMap[product.id] || 0}
                  onAdd={onAdd}
                  onUpdateQty={onUpdateQty}
                  onSelect={onSelectProduct}
                />
              ))}
            </div>
          )
        ) : (
          <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
            <p className="text-base font-medium text-neutral-800">
              لم يتم العثور على مستحضرات مطابقة لبحثك
            </p>
            <p className="text-sm text-neutral-500 mt-1">
              جرّب تغيير كلمة البحث أو اختيار مجموعة علاجية أخرى.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
                setOnlyNew(false);
              }}
              className="mt-5 px-4 py-2 rounded-lg bg-neutral-900 text-white text-xs font-semibold cursor-pointer"
            >
              عرض كافة منتجات {brand.name}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
