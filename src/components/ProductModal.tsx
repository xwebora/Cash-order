import React, { useEffect, useState } from 'react';
import { X, Plus, Minus, Check, ArrowLeft } from 'lucide-react';
import { Product, BrandMeta } from '../types/catalog';
import { formatIQD } from '../data/catalog';
import { assetUrl } from '../utils/assetUrl';

interface ProductModalProps {
  product: Product | null;
  brand: BrandMeta | undefined;
  allProducts: Product[];
  quantityInCart: number;
  onClose: () => void;
  onAdd: (product: Product, qty?: number) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onSelectProduct: (product: Product) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  brand,
  allProducts,
  quantityInCart,
  onClose,
  onAdd,
  onUpdateQty,
  onSelectProduct,
}) => {
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product || !brand) return null;

  const related = allProducts.filter(
    (p) =>
      p.brand === product.brand &&
      p.id !== product.id &&
      (p.category === product.category || p.concerns.some((c) => product.concerns.includes(c)))
  ).slice(0, 3);

  const stepLabel =
    product.routineStep === 'cleanse'
      ? 'الخطوة 01: التنظيف والتحضير'
      : product.routineStep === 'treat'
        ? 'الخطوة 02: العلاج المركز'
        : 'الخطوة 03: الحماية والترطيب';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-t-3xl sm:rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden max-h-[92vh] sm:max-h-[90vh] overflow-y-auto sm:my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom-sheet grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center sticky top-0 bg-white z-20">
          <div className="w-10 h-1.5 rounded-full bg-neutral-300" />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 left-4 z-20 w-10 h-10 rounded-full bg-white/95 border border-neutral-200 flex items-center justify-center text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
          aria-label="إغلاق نافذة المنتج"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 items-stretch">
          {/* Product Visual */}
          <div className="bg-white p-6 sm:p-8 md:p-10 flex items-center justify-center border-b md:border-b-0 md:border-l border-neutral-100 min-h-[220px] sm:min-h-[320px]">
            <img
              src={assetUrl(product.image)}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full max-w-[230px] sm:max-w-[340px] aspect-square object-contain"
            />
          </div>

          {/* Contiguous Purchase & Clinical Module */}
          <div className="p-5 sm:p-8 flex flex-col justify-between bg-[#FAF9F7]">
            <div className="space-y-3 sm:space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                <span className="font-semibold text-neutral-900">{brand.name}</span>
                <span aria-hidden="true">·</span>
                <span>{product.categoryAr}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{product.volume}</span>
                {product.isNew && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold" style={{ color: brand.accentTextHex }}>
                      إصدار 2026 جديد
                    </span>
                  </>
                )}
              </div>

              <h2
                id="pdp-title"
                dir="ltr"
                className="text-xl sm:text-2xl font-semibold text-neutral-900 text-right leading-tight"
              >
                {product.name}
              </h2>

              <p className="text-sm sm:text-[15px] leading-relaxed text-neutral-700">
                {product.descriptionAr}
              </p>

              <div className="pt-3 border-t border-neutral-200/80 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-neutral-400 block mb-1">الدور العلاجي</span>
                  <span className="font-medium text-neutral-800">{stepLabel}</span>
                </div>
                <div>
                  <span className="text-neutral-400 block mb-1">التوزيع الرسمي</span>
                  <span className="font-medium text-neutral-800">ميدلاند العراق الحصري</span>
                </div>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 pt-5 border-t border-neutral-200 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-neutral-500">سعر الطلبية النقدية</span>
                <span className="text-2xl font-bold text-neutral-900 tabular-nums">
                  {formatIQD(product.price)}
                </span>
              </div>

              {quantityInCart === 0 ? (
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-neutral-300 bg-white rounded-xl h-12">
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      className="w-11 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                      aria-label="زيادة الكمية"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <span className="w-9 text-center text-sm font-semibold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-11 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                      aria-label="إنقاص الكمية"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAdd(product, qty)}
                    style={{ backgroundColor: brand.accentHex }}
                    className="flex-1 h-12 px-5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    إضافة للطلبية ({formatIQD(product.price * qty)})
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 bg-white border border-neutral-200 rounded-xl p-3">
                  <div className="inline-flex items-center gap-2 text-sm font-medium text-neutral-800">
                    <Check className="w-4 h-4 text-emerald-700" />
                    <span>في الطلبية حالياً: {quantityInCart} قطعة</span>
                  </div>
                  <div className="inline-flex items-center border border-neutral-300 rounded-lg h-10">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(product.id, 1)}
                      className="w-10 h-full flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                      aria-label="زيادة الكمية"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-semibold tabular-nums">
                      {quantityInCart}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(product.id, -1)}
                      className="w-10 h-full flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                      aria-label="إنقاص الكمية"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Complementary Products from Same Brand */}
        {related.length > 0 && (
          <div className="border-t border-neutral-200 bg-white px-5 sm:px-8 py-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-neutral-500">
                مستحضرات مكملة من {brand.name}
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {related.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  className="flex items-center gap-3 p-2.5 rounded-xl border border-neutral-200/80 hover:border-neutral-400 text-right transition-colors cursor-pointer bg-[#FAF9F7]/50"
                >
                  <img
                    src={assetUrl(item.image)}
                    alt={item.name}
                    className="w-12 h-12 object-contain bg-white rounded p-1 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p dir="ltr" className="text-xs font-semibold text-neutral-900 truncate text-right">
                      {item.name}
                    </p>
                    <p className="text-xs text-neutral-500 tabular-nums mt-0.5">
                      {formatIQD(item.price)} · {item.volume}
                    </p>
                  </div>
                  <ArrowLeft className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
