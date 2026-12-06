import React, { useState } from 'react';
import { Plus, Minus, Eye } from 'lucide-react';
import { Product } from '../types/catalog';
import { formatIQD } from '../data/catalog';
import { assetUrl } from '../utils/assetUrl';

interface ProductCardProps {
  product: Product;
  accentHex: string;
  brandName?: string;
  quantityInCart: number;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onSelect: (product: Product) => void;
  showBrandLabel?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  accentHex,
  brandName,
  quantityInCart,
  onAdd,
  onUpdateQty,
  onSelect,
  showBrandLabel = false,
}) => {
  const [imgError, setImgError] = useState(false);

  const brandLabel =
    brandName ||
    (product.brand === 'avene'
      ? 'Avène'
      : product.brand === 'primaderm'
        ? 'Primaderm'
        : product.brand === 'bioderma'
          ? 'BIODERMA'
          : product.brand);

  return (
    <article className="group flex flex-col bg-white border border-neutral-200/90 rounded-2xl sm:rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-12px_rgba(20,23,26,0.12)]">
      {/* Studio Image Area */}
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative w-full aspect-square bg-white p-2.5 sm:p-3.5 flex items-center justify-center border-b border-neutral-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-900"
        aria-label={`عرض تفاصيل ${product.name}`}
      >
        {!imgError ? (
          <img
            src={assetUrl(product.image)}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-neutral-50 rounded-lg text-neutral-400 p-4 text-center">
            <span className="font-display text-lg sm:text-xl font-semibold text-neutral-600">
              {brandLabel}
            </span>
            <span className="text-xs mt-1 text-neutral-500">{product.volume}</span>
          </div>
        )}

        {product.isNew && (
          <span className="absolute top-2 right-2 sm:top-3 sm:right-3 text-[10px] sm:text-[11px] font-semibold tracking-wide px-1.5 sm:px-2 py-0.5 rounded bg-neutral-900 text-white">
            جديد 2026
          </span>
        )}

        <span className="hidden sm:inline-flex absolute bottom-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity duration-150 items-center gap-1.5 text-xs font-medium text-neutral-700 bg-white/95 border border-neutral-200 px-2.5 py-1.5 rounded-md shadow-xs">
          <Eye className="w-3.5 h-3.5" />
          <span>التفاصيل</span>
        </span>
      </button>

      {/* Clean Metadata & Purchase Action */}
      <div className="flex flex-col flex-1 p-3 sm:p-5 gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-neutral-500 truncate">
          {showBrandLabel && (
            <>
              <span className="font-semibold text-neutral-800 shrink-0">{brandLabel}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="truncate">{product.categoryAr}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular shrink-0">{product.volume}</span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-right focus-visible:outline-none focus-visible:underline"
        >
          <h3
            dir="ltr"
            className="text-[13px] sm:text-[15px] font-semibold text-neutral-900 leading-snug line-clamp-2 text-right group-hover:text-neutral-700 transition-colors"
          >
            {product.name}
          </h3>
        </button>

        <p className="hidden sm:line-clamp-2 text-[13px] leading-relaxed text-neutral-600 flex-1">
          {product.descriptionAr}
        </p>

        <div className="pt-2.5 sm:pt-3 mt-auto border-t border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-baseline justify-between sm:flex-col sm:items-start">
            <span className="text-[10px] sm:text-[11px] text-neutral-400">الطلبية النقدية</span>
            <span className="text-[14px] sm:text-[16px] font-semibold text-neutral-900 tabular-nums">
              {formatIQD(product.price)}
            </span>
          </div>

          {quantityInCart === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(product)}
              style={{ backgroundColor: accentHex }}
              className="w-full sm:w-auto min-h-[40px] sm:min-h-[40px] px-3 sm:px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-neutral-900"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>أضف للطلبية</span>
            </button>
          ) : (
            <div className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-center border border-neutral-300 rounded-lg bg-neutral-50 overflow-hidden h-[40px] shrink-0">
              <button
                type="button"
                onClick={() => onUpdateQty(product.id, 1)}
                className="w-10 sm:w-9 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-200/70 transition-colors cursor-pointer"
                aria-label="زيادة الكمية"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <span className="w-8 text-center text-xs font-semibold text-neutral-900 tabular-nums">
                {quantityInCart}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(product.id, -1)}
                className="w-10 sm:w-9 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-200/70 transition-colors cursor-pointer"
                aria-label="إنقاص الكمية"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
