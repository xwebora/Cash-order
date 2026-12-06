import React, { useMemo, useState } from 'react';
import { X, Plus, Minus, Trash2, Copy, Check, Printer, Phone } from 'lucide-react';
import { BrandMeta, CartItem, SalesRep } from '../types/catalog';
import { formatIQD } from '../data/catalog';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  brands: BrandMeta[];
  salesReps: SalesRep[];
  governorates: string[];
  companyNameAr: string;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  brands,
  salesReps,
  governorates,
  companyNameAr,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}) => {
  const [governorate, setGovernorate] = useState<string>(governorates[0] || 'بغداد - الكرخ');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderSubmitted, setOrderSubmitted] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const totalItems = items.reduce((s, it) => s + it.quantity, 0);
  const totalAmount = items.reduce((s, it) => s + it.product.price * it.quantity, 0);

  const brandTotals = useMemo(() => {
    return brands.map((b) => {
      const brandItems = items.filter((i) => i.product.brand === b.id);
      const sum = brandItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
      const count = brandItems.reduce((s, i) => s + i.quantity, 0);
      return { brand: b, count, sum };
    }).filter((g) => g.count > 0);
  }, [items, brands]);

  const regionalReps = useMemo(
    () => salesReps.filter((r) => r.governorate === governorate),
    [salesReps, governorate]
  );

  if (!isOpen) return null;

  const buildOrderText = (orderRef: string) => {
    const lines = [
      `طلبية نقدية 2026 — ${companyNameAr}`,
      `رقم المرجع: ${orderRef}`,
      `الصيدلية / العميل: ${customerName || 'غير محدد'}`,
      `رقم الهاتف: ${customerPhone || 'غير محدد'}`,
      `المحافظة: ${governorate}`,
      `----------------------------`,
      ...items.map(
        (it, idx) =>
          `${idx + 1}. [${it.product.brand.toUpperCase()}] ${it.product.name} (${it.product.volume}) × ${it.quantity} = ${formatIQD(it.product.price * it.quantity)}`
      ),
      `----------------------------`,
      `إجمالي القطع: ${totalItems}`,
      `المجموع الكلي: ${formatIQD(totalAmount)}`,
    ];
    return lines.join('\n');
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    const code = `ML-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setOrderSubmitted(code);
  };

  const handleCopySummary = () => {
    const ref = orderSubmitted || 'ML-2026-DRAFT';
    const text = buildOrderText(ref);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="سلة الطلبية النقدية"
    >
      <div
        className="w-full sm:max-w-lg bg-white h-[92vh] sm:h-full rounded-t-3xl sm:rounded-none flex flex-col shadow-2xl border-t sm:border-t-0 sm:border-r border-neutral-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center bg-white">
          <div className="w-10 h-1.5 rounded-full bg-neutral-300" />
        </div>

        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-950">
              سلة الطلبية النقدية 2026
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
              {totalItems} قطعة · المجموع: {formatIQD(totalAmount)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            aria-label="إغلاق السلة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-base font-medium text-neutral-800">
                سلة الطلبية فارغة حالياً
              </p>
              <p className="text-sm text-neutral-500 max-w-xs mx-auto">
                أضف منتجات من Avène أو Primaderm أو Bioderma لتجهيز قائمة الطلبية النقدية وحساب الفاتورة.
              </p>
            </div>
          ) : (
            <>
              {/* Brand Breakdown Strip */}
              {brandTotals.length > 0 && (
                <div className="bg-[#FAF9F7] border border-neutral-200/80 rounded-xl p-4 space-y-2">
                  <span className="text-[11px] font-semibold text-neutral-500 block">
                    توزيع الطلبية حسب الوكالة
                  </span>
                  {brandTotals.map(({ brand, count, sum }) => (
                    <div
                      key={brand.id}
                      className="flex items-center justify-between text-xs text-neutral-700"
                    >
                      <span className="font-medium">
                        {brand.name} ({count})
                      </span>
                      <span className="font-semibold text-neutral-900 tabular-nums">
                        {formatIQD(sum)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Items List */}
              <div className="divide-y divide-neutral-100">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="py-4 flex items-start gap-3.5">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-16 h-16 object-contain bg-white border border-neutral-100 rounded-lg p-1 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-neutral-400">
                          {product.brand.toUpperCase()} · {product.volume}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          className="text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                          aria-label={`حذف ${product.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h3 dir="ltr" className="text-xs font-semibold text-neutral-900 text-right mt-0.5 truncate">
                        {product.name}
                      </h3>
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center border border-neutral-200 rounded-md h-8">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, 1)}
                            className="w-7 h-full flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                            aria-label="زيادة"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, -1)}
                            className="w-7 h-full flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                            aria-label="إنقاص"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-xs font-semibold text-neutral-900 tabular-nums">
                          {formatIQD(product.price * quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Customer & Governorate Assignment Form */}
              <form
                id="cash-order-form"
                onSubmit={handleConfirmOrder}
                className="pt-4 border-t border-neutral-200 space-y-3"
              >
                <h3 className="text-xs font-semibold text-neutral-800">
                  بيانات الصيدلية / العيادة وتحديد المندوب
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      اسم الصيدلية أو العميل
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="مثال: صيدلية النور"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-xs focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">
                      رقم الهاتف للتنسيق
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="0770XXXXXXX"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-xs text-right font-mono-tabular focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-neutral-500 mb-1">
                    المحافظة / الفرع
                  </label>
                  <select
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-xs bg-white focus:outline-none focus:border-neutral-900 cursor-pointer"
                  >
                    {governorates.map((gov) => (
                      <option key={gov} value={gov}>
                        {gov}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Assigned Reps Preview */}
                {regionalReps.length > 0 && (
                  <div className="bg-[#FAF9F7] border border-neutral-200 rounded-lg p-3 space-y-1.5">
                    <span className="text-[11px] text-neutral-500 block">
                      مندوبو ميدلاند المعتمدون في {governorate}:
                    </span>
                    <div className="space-y-1">
                      {regionalReps.map((rep) => (
                        <div
                          key={rep.id}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-neutral-800">{rep.name}</span>
                          <a
                            href={`tel:${rep.phones[0]}`}
                            dir="ltr"
                            className="inline-flex items-center gap-1 font-mono-tabular text-neutral-700 hover:underline"
                          >
                            <Phone className="w-3 h-3" />
                            {rep.phones[0]}
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {orderSubmitted && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                    <p className="text-xs font-semibold text-emerald-900">
                      تم تجهيز ملخص الطلبية #{orderSubmitted} بنجاح
                    </p>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      يمكنك الآن نسخ ملخص الطلبية وإرساله مباشرة إلى مندوب محافظتك أو طباعة الفاتورة.
                    </p>
                  </div>
                )}
              </form>
            </>
          )}
        </div>

        {/* Footer Actions */}
        {items.length > 0 && (
          <div className="px-6 py-4 border-t border-neutral-200 bg-[#FAF9F7] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-neutral-600">الإجمالي النقدي</span>
              <span className="text-xl font-bold text-neutral-950 tabular-nums">
                {formatIQD(totalAmount)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                form="cash-order-form"
                className="flex-1 h-11 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                {orderSubmitted ? 'تحديث مرجع الطلبية' : 'تثبيت وتجهيز الطلبية'}
              </button>

              <button
                type="button"
                onClick={handleCopySummary}
                className="h-11 px-3.5 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ القائمة</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="h-11 w-11 rounded-lg border border-neutral-300 bg-white flex items-center justify-center text-neutral-700 hover:bg-neutral-50 cursor-pointer shrink-0"
                aria-label="طباعة الطلبية"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClear();
                setOrderSubmitted(null);
              }}
              className="w-full text-center text-[11px] text-neutral-500 hover:text-neutral-800 cursor-pointer pt-1"
            >
              إفراغ السلة
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
