import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Package,
  Type,
  Phone,
  Users,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Check,
  X,
  Search,
  Crop,
  Layers,
  ChevronUp,
  ChevronDown,
  Percent,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import {
  BrandCategory,
  BrandMeta,
  CmsState,
  CompanyHQ,
  Product,
  SalesRep,
  SiteCopy,
} from '../types/catalog';
import { formatIQD } from '../data/catalog';
import { deepClone } from '../data/cmsStore';
import { IRAQ_19_GOVERNORATES } from '../data/iraqMapPaths';
import { ImageUploader } from './ImageUploader';
import { BackgroundCropModal } from './BackgroundCropModal';
import { assetUrl } from '../utils/assetUrl';
import heroBackdropImg from '../assets/images/dermocosmetic_hero_backdrop_1796282223430.jpg';

type AdminSection = 'overview' | 'brands' | 'products' | 'texts' | 'hq' | 'reps';

interface CategoryDraftItem {
  key: string;
  origId: string | null;
  id: string;
  labelAr: string;
  labelEn: string;
}

interface PendingCategoryDelete {
  origCategoryId: string;
  mode: 'delete-products' | 'move-products';
  targetKey?: string;
}

interface AdminPanelProps {
  cmsState: CmsState;
  storageWarning: string | null;
  onUpdateState: (updater: (prev: CmsState) => CmsState) => void;
  onResetDefaults: () => void;
  onExitAdmin: () => void;
}

const ACCENT_PRESETS = [
  { label: 'أفين البرتقالي', hex: '#D95D24', soft: '#FDF2EC', text: '#B84714', dark: '#231712' },
  { label: 'بريماديرم العنابي', hex: '#7A1C4B', soft: '#F9EFF4', text: '#63143C', dark: '#211019' },
  { label: 'بيوديرما الأزرق', hex: '#0066B3', soft: '#EEF6FC', text: '#00518F', dark: '#0E1C2A' },
  { label: 'زمردي طبي', hex: '#0F766E', soft: '#EEFBF9', text: '#115E59', dark: '#0D2422' },
  { label: 'فحمي كلاسيكي', hex: '#1E293B', soft: '#F1F5F9', text: '#0F172A', dark: '#0F172A' },
  { label: 'ذهبي دافئ', hex: '#B45309', soft: '#FEF7EE', text: '#92400E', dark: '#241709' },
];

const REGION_LABELS: { id: SalesRep['regionGroup']; label: string }[] = [
  { id: 'kurdistan', label: 'إقليم كردستان' },
  { id: 'baghdad', label: 'بغداد' },
  { id: 'north', label: 'المحافظات الشمالية والغربية' },
  { id: 'south', label: 'الفرات الأوسط والجنوب' },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  cmsState,
  storageWarning,
  onUpdateState,
  onResetDefaults,
  onExitAdmin,
}) => {
  const [section, setSection] = useState<AdminSection>('overview');
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [cropModalSrc, setCropModalSrc] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  // Brand Editor & Sections Manager State
  const [editingBrand, setEditingBrand] = useState<BrandMeta | null>(null);
  const [isNewBrand, setIsNewBrand] = useState(false);
  const [brandDeleteConfirm, setBrandDeleteConfirm] = useState<string | null>(null);
  const [sectionsBrandId, setSectionsBrandId] = useState<string | null>(null);
  const [catDrafts, setCatDrafts] = useState<CategoryDraftItem[]>([]);
  const [catDeletes, setCatDeletes] = useState<PendingCategoryDelete[]>([]);
  const [catDeleteConfirmKey, setCatDeleteConfirmKey] = useState<string | null>(null);
  const [catMoveTargetKey, setCatMoveTargetKey] = useState<string>('');
  const [newCatLabelAr, setNewCatLabelAr] = useState('');
  const [newCatLabelEn, setNewCatLabelEn] = useState('');

  // Product Filter & Editor State
  const [prodSearch, setProdSearch] = useState('');
  const [prodBrandFilter, setProdBrandFilter] = useState<string>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [prodDeleteConfirm, setProdDeleteConfirm] = useState<string | null>(null);

  // Bulk Price Adjustment State
  const [isBulkPriceOpen, setIsBulkPriceOpen] = useState(false);
  const [bulkBrandId, setBulkBrandId] = useState<string>('all');
  const [bulkCategoryId, setBulkCategoryId] = useState<string>('all');
  const [bulkDirection, setBulkDirection] = useState<'increase' | 'decrease'>('increase');
  const [bulkPercent, setBulkPercent] = useState<string>('10');
  const [bulkRounding, setBulkRounding] = useState<'none' | '100' | '250' | '500' | '1000'>('100');
  const [bulkExcludedIds, setBulkExcludedIds] = useState<Set<string>>(() => new Set());
  const [lastBulkPriceSnapshot, setLastBulkPriceSnapshot] = useState<{
    count: number;
    label: string;
    previousPrices: Record<string, number>;
  } | null>(null);

  // Reps Filter & Editor State
  const [repGovFilter, setRepGovFilter] = useState<string>('الكل');
  const [repSearch, setRepSearch] = useState('');
  const [newGovName, setNewGovName] = useState('');
  const [editingRep, setEditingRep] = useState<SalesRep | null>(null);
  const [isNewRep, setIsNewRep] = useState(false);
  const [repDeleteConfirm, setRepDeleteConfirm] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const navItems: { id: AdminSection; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'نظرة عامة والنسخ', icon: <Settings className="w-4 h-4" /> },
    { id: 'brands', label: 'الوكالات والشعارات', icon: <Building2 className="w-4 h-4" /> },
    { id: 'products', label: 'المنتجات والصور', icon: <Package className="w-4 h-4" /> },
    { id: 'texts', label: 'الشعار والخلفية والنصوص', icon: <Type className="w-4 h-4" /> },
    { id: 'hq', label: 'أرقام الإدارة والاتصال', icon: <Phone className="w-4 h-4" /> },
    { id: 'reps', label: 'المندوبين والمحافظات', icon: <Users className="w-4 h-4" /> },
  ];

  // Filtered products for table
  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return cmsState.products.filter((p) => {
      if (prodBrandFilter !== 'all' && p.brand !== prodBrandFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.categoryAr} ${p.volume} ${p.descriptionAr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cmsState.products, prodSearch, prodBrandFilter]);

  // Bulk price scope products
  const bulkSelectedBrand = useMemo(
    () => (bulkBrandId === 'all' ? undefined : cmsState.brands.find((b) => b.id === bulkBrandId)),
    [cmsState.brands, bulkBrandId]
  );

  const bulkScopeProducts = useMemo(() => {
    return cmsState.products.filter((p) => {
      if (bulkBrandId !== 'all' && p.brand !== bulkBrandId) return false;
      if (bulkBrandId !== 'all' && bulkCategoryId !== 'all' && p.category !== bulkCategoryId) {
        return false;
      }
      return true;
    });
  }, [cmsState.products, bulkBrandId, bulkCategoryId]);

  const parsedBulkPercent = useMemo(() => {
    const n = Number(bulkPercent);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return bulkDirection === 'decrease' ? Math.min(n, 99.9) : Math.min(n, 999);
  }, [bulkPercent, bulkDirection]);

  const computeBulkAdjustedPrice = (basePrice: number): number => {
    if (parsedBulkPercent <= 0) return basePrice;
    const factor =
      bulkDirection === 'increase'
        ? 1 + parsedBulkPercent / 100
        : 1 - parsedBulkPercent / 100;
    const raw = Math.max(0, basePrice * factor);
    if (bulkRounding === 'none') return Math.round(raw);
    const step = Number(bulkRounding);
    return Math.max(0, Math.round(raw / step) * step);
  };

  const bulkTargetProducts = useMemo(
    () => bulkScopeProducts.filter((p) => !bulkExcludedIds.has(p.id)),
    [bulkScopeProducts, bulkExcludedIds]
  );

  const openBulkPriceModal = () => {
    setBulkBrandId(prodBrandFilter);
    setBulkCategoryId('all');
    setBulkExcludedIds(new Set());
    setIsBulkPriceOpen(true);
  };

  const handleApplyBulkPrice = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedBulkPercent <= 0 || bulkTargetProducts.length === 0) return;

    const targetIdSet = new Set(bulkTargetProducts.map((p) => p.id));
    const previousPrices: Record<string, number> = {};
    for (const p of bulkTargetProducts) {
      previousPrices[p.id] = p.price;
    }

    onUpdateState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        targetIdSet.has(p.id) ? { ...p, price: computeBulkAdjustedPrice(p.price) } : p
      ),
    }));

    const dirLabel = bulkDirection === 'increase' ? `زيادة +${parsedBulkPercent}%` : `تخفيض -${parsedBulkPercent}%`;
    setLastBulkPriceSnapshot({
      count: bulkTargetProducts.length,
      label: dirLabel,
      previousPrices,
    });
    setIsBulkPriceOpen(false);
    showToast(`تم تعديل أسعار ${bulkTargetProducts.length} منتج (${dirLabel})`);
  };

  const handleUndoLastBulkPrice = () => {
    if (!lastBulkPriceSnapshot) return;
    const prevMap = lastBulkPriceSnapshot.previousPrices;
    onUpdateState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        Object.prototype.hasOwnProperty.call(prevMap, p.id)
          ? { ...p, price: prevMap[p.id] }
          : p
      ),
    }));
    const restoredCount = lastBulkPriceSnapshot.count;
    setLastBulkPriceSnapshot(null);
    showToast(`تمت استعادة الأسعار السابقة لـ ${restoredCount} منتج`);
  };

  // Filtered reps
  const filteredReps = useMemo(() => {
    const q = repSearch.trim().toLowerCase();
    return cmsState.salesReps.filter((r) => {
      if (repGovFilter !== 'الكل' && r.governorate !== repGovFilter) return false;
      if (q) {
        const hay = `${r.name} ${r.governorate} ${r.phones.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cmsState.salesReps, repGovFilter, repSearch]);

  // Export / Import JSON
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(cmsState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medland-catalog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تحميل النسخة الاحتياطية بنجاح');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as Partial<CmsState>;
        if (!Array.isArray(parsed.brands) || !Array.isArray(parsed.products)) {
          showToast('صيغة الملف غير مطابقة لنسخة النظام');
          return;
        }
        onUpdateState((prev) => ({
          brands: parsed.brands && parsed.brands.length > 0 ? parsed.brands : prev.brands,
          products: Array.isArray(parsed.products) ? parsed.products : prev.products,
          salesReps: Array.isArray(parsed.salesReps) ? parsed.salesReps : prev.salesReps,
          governorates: Array.isArray(parsed.governorates) ? parsed.governorates : prev.governorates,
          hq: parsed.hq ? { ...prev.hq, ...parsed.hq } : prev.hq,
          siteCopy: parsed.siteCopy ? { ...prev.siteCopy, ...parsed.siteCopy } : prev.siteCopy,
        }));
        showToast('تم استيراد البيانات وتطبيقها على المتجر');
      } catch {
        showToast('تعذر قراءة ملف النسخة الاحتياطية');
      } finally {
        if (importInputRef.current) importInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  // --- Category Draft Helpers (shared by Sections Manager & Brand Editor) ---
  const initCategoryDrafts = (categories: BrandCategory[]) => {
    setCatDrafts(
      categories.map((c, idx) => ({
        key: c.id === 'all' ? 'all' : `${c.id}__${idx}`,
        origId: c.id,
        id: c.id,
        labelAr: c.labelAr,
        labelEn: c.labelEn || c.id,
      }))
    );
    setCatDeletes([]);
    setCatDeleteConfirmKey(null);
    setCatMoveTargetKey('');
    setNewCatLabelAr('');
    setNewCatLabelEn('');
  };

  const getDraftProductCount = (brandId: string, itemKey: string): number => {
    let count = 0;
    for (const p of cmsState.products) {
      if (p.brand !== brandId) continue;
      const pendingDel = catDeletes.find((d) => d.origCategoryId === p.category);
      if (pendingDel) {
        if (pendingDel.mode === 'move-products' && pendingDel.targetKey === itemKey) {
          count += 1;
        }
        continue;
      }
      const matched = catDrafts.find((d) => d.origId === p.category);
      if (matched && matched.key === itemKey) {
        count += 1;
      }
    }
    return count;
  };

  const handleAddDraftCategory = () => {
    const labelAr = newCatLabelAr.trim();
    if (!labelAr) return;
    const labelEn = newCatLabelEn.trim();
    const baseId = labelEn || `cat-${Date.now().toString(36)}`;
    let uniqueId = baseId;
    let suffix = 2;
    while (catDrafts.some((c) => c.id.toLowerCase() === uniqueId.toLowerCase())) {
      uniqueId = `${baseId}-${suffix++}`;
    }
    setCatDrafts((prev) => [
      ...prev,
      {
        key: `new-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        origId: null,
        id: uniqueId,
        labelAr,
        labelEn: labelEn || labelAr,
      },
    ]);
    setNewCatLabelAr('');
    setNewCatLabelEn('');
  };

  const handleMoveDraftCategory = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= catDrafts.length) return;
    if (catDrafts[idx].id === 'all' || catDrafts[targetIdx].id === 'all') return;
    setCatDrafts((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
  };

  const handleConfirmDeleteDraftCategory = (
    item: CategoryDraftItem,
    mode: 'delete-products' | 'move-products',
    targetKey?: string
  ) => {
    setCatDeletes((prev) => {
      const updated = prev.map((entry) => {
        if (entry.mode === 'move-products' && entry.targetKey === item.key) {
          return mode === 'move-products' && targetKey
            ? { ...entry, targetKey }
            : { ...entry, mode: 'delete-products' as const, targetKey: undefined };
        }
        return entry;
      });
      if (item.origId) {
        updated.push({
          origCategoryId: item.origId,
          mode,
          targetKey: mode === 'move-products' ? targetKey : undefined,
        });
      }
      return updated;
    });
    setCatDrafts((prev) => prev.filter((c) => c.key !== item.key));
    setCatDeleteConfirmKey(null);
    setCatMoveTargetKey('');
  };

  const buildCleanedCategoriesAndCascadeProducts = (
    brandId: string,
    drafts: CategoryDraftItem[],
    deletes: PendingCategoryDelete[],
    prevProducts: Product[]
  ): { categories: BrandCategory[]; products: Product[] } => {
    const usedIds = new Set<string>();
    const normalizedItems: Array<CategoryDraftItem & { finalCat: BrandCategory }> = [];

    for (const item of drafts) {
      const labelAr = item.labelAr.trim();
      if (!labelAr) continue;
      let cleanId = item.id.trim() || `cat-${Date.now().toString(36)}`;
      if (item.origId === 'all') cleanId = 'all';
      while (usedIds.has(cleanId)) {
        cleanId = `${cleanId}-${usedIds.size + 1}`;
      }
      usedIds.add(cleanId);
      const finalCat: BrandCategory = {
        id: cleanId,
        labelAr,
        labelEn: item.labelEn.trim() || cleanId,
      };
      normalizedItems.push({ ...item, finalCat });
    }

    if (!normalizedItems.some((n) => n.finalCat.id === 'all')) {
      normalizedItems.unshift({
        key: 'all',
        origId: 'all',
        id: 'all',
        labelAr: 'كافة المنتجات',
        labelEn: 'All',
        finalCat: { id: 'all', labelAr: 'كافة المنتجات', labelEn: 'All' },
      });
    } else {
      const allIdx = normalizedItems.findIndex((n) => n.finalCat.id === 'all');
      if (allIdx > 0) {
        const [allItem] = normalizedItems.splice(allIdx, 1);
        normalizedItems.unshift(allItem);
      }
    }

    const byOrigId = new Map<string, BrandCategory>();
    const byKey = new Map<string, BrandCategory>();
    for (const n of normalizedItems) {
      if (n.origId) byOrigId.set(n.origId, n.finalCat);
      byKey.set(n.key, n.finalCat);
    }

    const nextProducts: Product[] = [];
    for (const p of prevProducts) {
      if (p.brand !== brandId) {
        nextProducts.push(p);
        continue;
      }
      const delAction = deletes.find((d) => d.origCategoryId === p.category);
      if (delAction) {
        if (delAction.mode === 'delete-products') {
          continue;
        }
        const targetCat = delAction.targetKey ? byKey.get(delAction.targetKey) : undefined;
        if (targetCat) {
          nextProducts.push({
            ...p,
            category: targetCat.id,
            categoryAr: targetCat.labelAr,
          });
          continue;
        }
      }
      const renamedCat = byOrigId.get(p.category);
      if (renamedCat) {
        nextProducts.push({
          ...p,
          category: renamedCat.id,
          categoryAr: renamedCat.labelAr,
        });
      } else {
        nextProducts.push(p);
      }
    }

    return {
      categories: normalizedItems.map((n) => n.finalCat),
      products: nextProducts,
    };
  };

  // --- Brand Handlers ---
  const startCreateBrand = () => {
    const slug = `brand-${Date.now().toString(36)}`;
    const initialCats: BrandCategory[] = [
      { id: 'all', labelAr: 'كافة المنتجات', labelEn: 'All' },
      { id: 'General', labelAr: 'العناية العامة', labelEn: 'General' },
    ];
    setIsNewBrand(true);
    setSectionsBrandId(null);
    initCategoryDrafts(initialCats);
    setEditingBrand({
      id: slug,
      name: '',
      nameAr: '',
      labName: '',
      origin: '',
      catalogEdition: 'طلبية نقدية 2026',
      pdfPath: '',
      logoImage: '',
      heroImage: '',
      taglineAr: '',
      descriptionAr: '',
      accentHex: '#0F766E',
      accentSoftHex: '#EEFBF9',
      accentTextHex: '#115E59',
      darkSurfaceHex: '#0D2422',
      highlights: [
        { label: 'عدد المنتجات', value: '0 منتج' },
        { label: 'خطوط العلاج', value: 'مجموعة متخصصة' },
        { label: 'التسعير', value: 'طلبية نقدية 2026' },
      ],
      categories: initialCats,
    });
  };

  const handleSaveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBrand || !editingBrand.name.trim()) return;
    onUpdateState((prev) => {
      const { categories: cleanedCats, products: nextProducts } =
        buildCleanedCategoriesAndCascadeProducts(
          editingBrand.id,
          catDrafts,
          catDeletes,
          prev.products
        );
      const finalBrand: BrandMeta = {
        ...editingBrand,
        name: editingBrand.name.trim(),
        nameAr: editingBrand.nameAr.trim() || editingBrand.name.trim(),
        categories: cleanedCats,
      };
      const exists = prev.brands.some((b) => b.id === finalBrand.id);
      return {
        ...prev,
        brands: exists
          ? prev.brands.map((b) => (b.id === finalBrand.id ? finalBrand : b))
          : [...prev.brands, finalBrand],
        products: nextProducts,
      };
    });
    setEditingBrand(null);
    showToast(isNewBrand ? 'تمت إضافة الوكالة الجديدة بنجاح' : 'تم حفظ تعديلات الوكالة وأقسامها');
  };

  const handleSaveBrandSections = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionsBrandId) return;
    onUpdateState((prev) => {
      const { categories: cleanedCats, products: nextProducts } =
        buildCleanedCategoriesAndCascadeProducts(
          sectionsBrandId,
          catDrafts,
          catDeletes,
          prev.products
        );
      return {
        ...prev,
        brands: prev.brands.map((b) =>
          b.id === sectionsBrandId ? { ...b, categories: cleanedCats } : b
        ),
        products: nextProducts,
      };
    });
    setSectionsBrandId(null);
    showToast('تم حفظ تعديلات أقسام الوكالة بنجاح');
  };

  const handleDeleteBrand = (brandId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      brands: prev.brands.filter((b) => b.id !== brandId),
      products: prev.products.filter((p) => p.brand !== brandId),
    }));
    setBrandDeleteConfirm(null);
    showToast('تم حذف الوكالة ومنتجاتها');
  };

  // --- Product Handlers ---
  const startCreateProduct = () => {
    const defaultBrand = cmsState.brands[0];
    const firstCat = defaultBrand?.categories.find((c) => c.id !== 'all');
    setIsNewProduct(true);
    setEditingProduct({
      id: `prod-${Date.now().toString(36)}`,
      brand: defaultBrand?.id || 'avene',
      category: firstCat?.id || 'General',
      categoryAr: firstCat?.labelAr || 'العناية الطبية',
      name: '',
      volume: '50ml',
      price: 25000,
      descriptionAr: '',
      isNew: true,
      concerns: ['hydration'],
      routineStep: 'treat',
      image: '',
    });
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim()) return;
    const finalProd: Product = {
      ...editingProduct,
      name: editingProduct.name.trim(),
      price: Math.max(0, Number(editingProduct.price) || 0),
    };
    onUpdateState((prev) => {
      const exists = prev.products.some((p) => p.id === finalProd.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === finalProd.id ? finalProd : p))
          : [finalProd, ...prev.products],
      };
    });
    setEditingProduct(null);
    showToast(isNewProduct ? 'تمت إضافة المنتج الجديد بنجاح' : 'تم حفظ بيانات المنتج');
  };

  const handleDeleteProduct = (prodId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== prodId),
    }));
    setProdDeleteConfirm(null);
    showToast('تم حذف المنتج');
  };

  // --- Rep Handlers ---
  const startCreateRep = () => {
    setIsNewRep(true);
    setEditingRep({
      id: `rep-${Date.now().toString(36)}`,
      name: '',
      governorate: cmsState.governorates[0] || 'بغداد - الكرخ',
      regionGroup: 'baghdad',
      phones: [''],
    });
  };

  const handleSaveRep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRep || !editingRep.name.trim()) return;
    const cleanPhones = editingRep.phones.map((ph) => ph.trim()).filter(Boolean);
    const finalRep: SalesRep = {
      ...editingRep,
      name: editingRep.name.trim(),
      phones: cleanPhones.length > 0 ? cleanPhones : ['07700000000'],
    };
    onUpdateState((prev) => {
      const exists = prev.salesReps.some((r) => r.id === finalRep.id);
      return {
        ...prev,
        salesReps: exists
          ? prev.salesReps.map((r) => (r.id === finalRep.id ? finalRep : r))
          : [finalRep, ...prev.salesReps],
      };
    });
    setEditingRep(null);
    showToast(isNewRep ? 'تمت إضافة المندوب بنجاح' : 'تم حفظ بيانات المندوب');
  };

  const handleDeleteRep = (repId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      salesReps: prev.salesReps.filter((r) => r.id !== repId),
    }));
    setRepDeleteConfirm(null);
    showToast('تم حذف المندوب');
  };

  // Site Copy updater helper
  const updateCopy = (patch: Partial<SiteCopy>) => {
    onUpdateState((prev) => ({
      ...prev,
      siteCopy: { ...prev.siteCopy, ...patch },
    }));
  };

  const updateHQ = (patch: Partial<CompanyHQ>) => {
    onUpdateState((prev) => ({
      ...prev,
      hq: { ...prev.hq, ...patch },
    }));
  };

  const editingProductBrand = editingProduct
    ? cmsState.brands.find((b) => b.id === editingProduct.brand)
    : undefined;

  return (
    <div className="min-h-screen bg-[#FAF9F7] pb-24 md:pb-16">
      {/* Workspace Header Strip */}
      <div className="bg-white border-b border-neutral-200/90">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 hover:text-neutral-950 px-3 py-2 rounded-lg border border-neutral-200 bg-[#FAF9F7] hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة للواجهة</span>
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-neutral-950">
                لوحة التحكم وإدارة المحتوى
              </h1>
              <p className="text-[11px] text-neutral-500">
                تعديل الوكالات، المنتجات، الشعارات، الصور، النصوص، أرقام الإدارة، والمندوبين
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {notice && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                <Check className="w-3.5 h-3.5" />
                {notice}
              </span>
            )}
          </div>
        </div>

        {/* Mobile Horizontal Section Switcher */}
        <div className="lg:hidden border-t border-neutral-100 px-4 py-2.5 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-neutral-950 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200/70'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Storage Quota Warning Banner */}
      {storageWarning && (
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900">
            {storageWarning}
          </div>
        </div>
      )}

      {/* Workspace Body: Sidebar + Content Pane */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Desktop Workspace Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0 bg-white border border-neutral-200/90 rounded-2xl p-2.5 sticky top-20">
            <nav className="space-y-1" aria-label="أقسام لوحة التحكم">
              {navItems.map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer text-right ${
                      active
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Admin Viewport */}
          <div className="flex-1 min-w-0 w-full space-y-6">
            {/* ==================== SECTION 1: OVERVIEW & BACKUP ==================== */}
            {section === 'overview' && (
              <div className="space-y-6">
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 sm:p-6">
                  <h2 className="text-base font-bold text-neutral-950 mb-1">
                    ملخص المحتوى الحالي
                  </h2>
                  <p className="text-xs text-neutral-500 mb-5">
                    تُحفظ جميع التغييرات تلقائياً في متصفحك وتنعكس مباشرة على واجهة المتجر وتطبيق الهاتف.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-4 border-t border-neutral-100">
                    <div>
                      <span className="block text-[11px] text-neutral-500">الوكالات المسجلة</span>
                      <span className="mt-1 block text-2xl font-bold text-neutral-950 tabular-nums">
                        {cmsState.brands.length}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-neutral-500">إجمالي المنتجات</span>
                      <span className="mt-1 block text-2xl font-bold text-neutral-950 tabular-nums">
                        {cmsState.products.length}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-neutral-500">مندوبو المبيعات</span>
                      <span className="mt-1 block text-2xl font-bold text-neutral-950 tabular-nums">
                        {cmsState.salesReps.length}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-neutral-500">المحافظات</span>
                      <span className="mt-1 block text-2xl font-bold text-neutral-950 tabular-nums">
                        {cmsState.governorates.length}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-neutral-500">أرقام الإدارة</span>
                      <span className="mt-1 block text-2xl font-bold text-neutral-950 tabular-nums">
                        {cmsState.hq.phones.length}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Jump Actions */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 sm:p-6">
                  <h3 className="text-sm font-bold text-neutral-950 mb-4">إجراءات سريعة</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSection('brands');
                        startCreateBrand();
                      }}
                      className="p-4 rounded-xl border border-neutral-200 hover:border-neutral-900 bg-[#FAF9F7] text-right transition-colors cursor-pointer"
                    >
                      <span className="block text-xs font-bold text-neutral-950">+ إضافة وكالة جديدة</span>
                      <span className="block text-[11px] text-neutral-500 mt-1">
                        إدخال اسم البراند والشعار والألوان والفئات
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSection('products');
                        startCreateProduct();
                      }}
                      className="p-4 rounded-xl border border-neutral-200 hover:border-neutral-900 bg-[#FAF9F7] text-right transition-colors cursor-pointer"
                    >
                      <span className="block text-xs font-bold text-neutral-950">+ إضافة منتج جديد</span>
                      <span className="block text-[11px] text-neutral-500 mt-1">
                        رفع صورة المنتج وتحديد السعر والوصف الطبي
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSection('reps');
                        startCreateRep();
                      }}
                      className="p-4 rounded-xl border border-neutral-200 hover:border-neutral-900 bg-[#FAF9F7] text-right transition-colors cursor-pointer"
                    >
                      <span className="block text-xs font-bold text-neutral-950">+ إضافة مندوب مبيعات</span>
                      <span className="block text-[11px] text-neutral-500 mt-1">
                        إدراج الاسم والمحافظة وأرقام الهاتف المباشرة
                      </span>
                    </button>
                  </div>
                </div>

                {/* Backup, Import & Reset */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-950">النسخ الاحتياطي ونقل البيانات</h3>
                    <p className="text-xs text-neutral-500 mt-1">
                      يمكنك تصدير جميع تعديلاتك (بما فيها الصور والشعارات والأسعار) في ملف واحد واستيراده على أي جهاز آخر.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="h-10 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>تصدير نسخة احتياطية JSON</span>
                    </button>

                    <input
                      ref={importInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="h-10 px-4 rounded-lg border border-neutral-300 bg-white text-neutral-800 text-xs font-semibold hover:bg-neutral-50 inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>استيراد نسخة احتياطية</span>
                    </button>

                    {!confirmReset ? (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="h-10 px-4 rounded-lg border border-red-200 text-red-700 bg-red-50/60 text-xs font-semibold hover:bg-red-100/70 inline-flex items-center gap-2 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>استعادة البيانات الأصلية</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                        <span className="text-xs text-red-900 font-medium">تأكيد مسح التعديلات؟</span>
                        <button
                          type="button"
                          onClick={() => {
                            onResetDefaults();
                            setConfirmReset(false);
                            showToast('تمت استعادة البيانات الرسمية الأصلية');
                          }}
                          className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          نعم، استعادة
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="px-2.5 py-1 rounded bg-white border border-neutral-200 text-neutral-700 text-xs cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== SECTION 2: BRANDS / AGENCIES ==================== */}
            {section === 'brands' && (
              <div className="space-y-5">
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-neutral-950">إدارة الوكالات والشعارات</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      عدّل أي وكالة أو أضف وكالة جديدة مع الشعار وصورة الغلاف واللون والمجموعات العلاجية.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startCreateBrand}
                    className="h-10 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة وكالة جديدة</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cmsState.brands.map((b) => {
                    const count = cmsState.products.filter((p) => p.brand === b.id).length;
                    return (
                      <div
                        key={b.id}
                        className="bg-white border border-neutral-200/90 rounded-2xl overflow-hidden flex flex-col justify-between"
                      >
                        <div className="p-5 space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="w-14 h-14 rounded-xl border border-neutral-200 bg-[#FAF9F7] flex items-center justify-center overflow-hidden shrink-0"
                              >
                                {b.logoImage ? (
                                  <img
                                    src={assetUrl(b.logoImage)}
                                    alt={b.name}
                                    className="w-full h-full object-contain p-1.5"
                                  />
                                ) : b.heroImage ? (
                                  <img
                                    src={assetUrl(b.heroImage)}
                                    alt={b.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span
                                    className="w-6 h-6 rounded-full"
                                    style={{ backgroundColor: b.accentHex }}
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h3 dir="ltr" className="text-sm font-bold text-neutral-950 truncate text-right">
                                  {b.name}
                                </h3>
                                <p className="text-xs text-neutral-500 truncate">{b.nameAr}</p>
                                <div className="mt-1 flex items-center gap-2 text-[11px] text-neutral-500">
                                  <span
                                    className="inline-block w-2.5 h-2.5 rounded-full"
                                    style={{ backgroundColor: b.accentHex }}
                                  />
                                  <span className="tabular-nums">{count} منتج</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {b.categories.filter((c) => c.id !== 'all').length} مجموعات
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                            {b.taglineAr}
                          </p>

                          {/* Agency Sections Preview */}
                          <div className="pt-2 border-t border-neutral-100 space-y-1.5">
                            <span className="block text-[11px] font-semibold text-neutral-500">
                              أقسام الوكالة ({b.categories.filter((c) => c.id !== 'all').length})
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {b.categories
                                .filter((c) => c.id !== 'all')
                                .map((cat) => {
                                  const catCount = cmsState.products.filter(
                                    (p) => p.brand === b.id && p.category === cat.id
                                  ).length;
                                  return (
                                    <span
                                      key={cat.id}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF9F7] border border-neutral-200/80 text-[11px] text-neutral-700"
                                    >
                                      <span>{cat.labelAr}</span>
                                      <span className="text-[10px] text-neutral-400 tabular-nums">
                                        ({catCount})
                                      </span>
                                    </span>
                                  );
                                })}
                            </div>
                          </div>
                        </div>

                        <div className="px-5 py-3.5 bg-[#FAF9F7] border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBrand(null);
                                initCategoryDrafts(b.categories);
                                setSectionsBrandId(b.id);
                              }}
                              className="h-9 px-3 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              <span>إدارة الأقسام</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSectionsBrandId(null);
                                setIsNewBrand(false);
                                initCategoryDrafts(b.categories);
                                setEditingBrand(deepClone(b));
                              }}
                              className="h-9 px-3 rounded-lg bg-white border border-neutral-300 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>تعديل الوكالة</span>
                            </button>
                          </div>

                          {cmsState.brands.length > 1 && (
                            brandDeleteConfirm === b.id ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBrand(b.id)}
                                  className="h-8 px-2.5 rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  تأكيد الحذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setBrandDeleteConfirm(null)}
                                  className="h-8 px-2 rounded bg-white border border-neutral-200 text-[11px] cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setBrandDeleteConfirm(b.id)}
                                className="h-9 px-3 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف</span>
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== SECTION 3: PRODUCTS & IMAGES ==================== */}
            {section === 'products' && (
              <div className="space-y-4">
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-neutral-950">إدارة المنتجات والأسعار والصور</h2>
                      <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                        عرض {filteredProducts.length} من أصل {cmsState.products.length} منتج
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={openBulkPriceModal}
                        className="h-10 px-3.5 rounded-lg border border-neutral-300 bg-white text-neutral-800 text-xs font-semibold hover:bg-neutral-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Percent className="w-4 h-4" />
                        <span>تعديل جماعي للأسعار %</span>
                      </button>
                      <button
                        type="button"
                        onClick={startCreateProduct}
                        className="h-10 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>إضافة منتج جديد</span>
                      </button>
                    </div>
                  </div>

                  {lastBulkPriceSnapshot && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      <span>
                        تم تطبيق <strong>{lastBulkPriceSnapshot.label}</strong> على{' '}
                        <strong className="tabular-nums">{lastBulkPriceSnapshot.count}</strong> منتج.
                      </span>
                      <button
                        type="button"
                        onClick={handleUndoLastBulkPrice}
                        className="h-7 px-3 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-semibold hover:bg-emerald-100/70 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>تراجع عن التعديل</span>
                      </button>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-neutral-100">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={prodSearch}
                        onChange={(e) => setProdSearch(e.target.value)}
                        placeholder="ابحث باسم المنتج أو الفئة..."
                        className="w-full h-10 pr-9 pl-3 rounded-lg border border-neutral-200 bg-[#FAF9F7] text-xs focus:outline-none focus:border-neutral-900"
                      />
                    </div>
                    <select
                      value={prodBrandFilter}
                      onChange={(e) => setProdBrandFilter(e.target.value)}
                      className="h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-medium cursor-pointer"
                    >
                      <option value="all">جميع الوكالات ({cmsState.products.length})</option>
                      {cmsState.brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Products List */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl overflow-hidden">
                  {filteredProducts.length === 0 ? (
                    <div className="p-10 text-center space-y-2">
                      <p className="text-sm font-medium text-neutral-800">لا توجد منتجات مطابقة</p>
                      <button
                        type="button"
                        onClick={startCreateProduct}
                        className="mt-2 h-9 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold cursor-pointer"
                      >
                        إضافة منتج جديد
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-100">
                      {filteredProducts.map((p) => {
                        const bMeta = cmsState.brands.find((b) => b.id === p.brand);
                        return (
                          <div
                            key={p.id}
                            className="p-3.5 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF9F7]/70 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="w-12 h-12 rounded-lg border border-neutral-200 bg-white p-1 flex items-center justify-center shrink-0">
                                {p.image ? (
                                  <img
                                    src={assetUrl(p.image)}
                                    alt={p.name}
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <Package className="w-5 h-5 text-neutral-300" />
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 dir="ltr" className="text-xs sm:text-sm font-semibold text-neutral-950 truncate">
                                    {p.name}
                                  </h3>
                                  {p.isNew && (
                                    <span className="text-[10px] font-semibold text-neutral-800">
                                      · جديد 2026
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 mt-0.5 flex-wrap">
                                  <span style={{ color: bMeta?.accentTextHex }} className="font-medium">
                                    {bMeta?.name || p.brand}
                                  </span>
                                  <span>·</span>
                                  <span>{p.categoryAr}</span>
                                  <span>·</span>
                                  <span className="font-mono-tabular">{p.volume}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                              <span className="text-xs sm:text-sm font-bold text-neutral-900 tabular-nums">
                                {formatIQD(p.price)}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsNewProduct(false);
                                  setEditingProduct(deepClone(p));
                                }}
                                className="h-8 px-2.5 rounded-lg border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-100 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">تعديل</span>
                              </button>
                              {prodDeleteConfirm === p.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(p.id)}
                                    className="h-8 px-2 rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    حذف
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setProdDeleteConfirm(null)}
                                    className="h-8 px-2 rounded border border-neutral-200 bg-white text-[11px] cursor-pointer"
                                  >
                                    إلغاء
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setProdDeleteConfirm(p.id)}
                                  className="h-8 w-8 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                                  aria-label={`حذف ${p.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== SECTION 4: SITE TEXTS & MAIN LOGO ==================== */}
            {section === 'texts' && (
              <div className="space-y-6">
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 sm:p-6 space-y-5">
                  <div>
                    <h2 className="text-base font-bold text-neutral-950">الشعار الرئيسي واسم المنصة</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      يظهر الشعار والاسم في الشريط العلوي وتذييل الصفحة الرئيسية.
                    </p>
                  </div>

                  <ImageUploader
                    label="شعار الشركة الرئيسي (Logo)"
                    value={cmsState.siteCopy.companyLogo || ''}
                    mode="logo"
                    onChange={(val) => updateCopy({ companyLogo: val })}
                    helperText="يتم قص الحواف الفارغة وإزالة الخلفية البيضاء وتنسيق أبعاد الشعار تلقائياً عند الرفع"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                        اسم المنصة في الشريط العلوي
                      </label>
                      <input
                        type="text"
                        value={cmsState.siteCopy.siteName}
                        onChange={(e) => updateCopy({ siteName: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                        السطر التعريفي العلوي (Hero Kicker)
                      </label>
                      <input
                        type="text"
                        value={cmsState.siteCopy.heroKicker}
                        onChange={(e) => updateCopy({ heroKicker: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-neutral-900"
                      />
                    </div>
                  </div>
                </div>

                {/* Hero Slides Background */}
                {(() => {
                  const hasHeroImage = Boolean(
                    cmsState.siteCopy.heroBackground &&
                      cmsState.siteCopy.heroBackground !== 'none'
                  );
                  const activeBgColor = cmsState.siteCopy.heroBackgroundColor || '#F3EDE2';
                  const isDefaultLightSand =
                    !hasHeroImage && activeBgColor.toLowerCase() === '#f3ede2';

                  return (
                    <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-bold text-neutral-950">خلفية السلايدات الرئيسية</h3>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            الافتراضي هو اللون الرملي الفاتح، ويمكنك تغييره أو رفع وقص صورة خلفية مخصصة.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {hasHeroImage ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setCropModalSrc(cmsState.siteCopy.heroBackground || '')}
                                className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-neutral-950 text-white text-[11px] font-semibold hover:bg-neutral-800 cursor-pointer"
                              >
                                <Crop className="w-3 h-3" />
                                <span>قص الصورة الحالية</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => updateCopy({ heroBackground: '' })}
                                className="h-8 px-3 rounded-lg border border-neutral-200 bg-[#FAF9F7] text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                              >
                                إزالة الصورة (لون فقط)
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                updateCopy({
                                  heroBackground: heroBackdropImg,
                                  heroBackgroundFit: 'cover',
                                  heroBackgroundPosX: 50,
                                  heroBackgroundPosY: 50,
                                  heroBackgroundZoom: 1,
                                })
                              }
                              className="h-8 px-3 rounded-lg border border-neutral-200 bg-[#FAF9F7] text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                            >
                              استخدام الخلفية المصوّرة الجاهزة
                            </button>
                          )}
                          {!isDefaultLightSand && (
                            <button
                              type="button"
                              onClick={() =>
                                updateCopy({
                                  heroBackground: '',
                                  heroBackgroundColor: '#F3EDE2',
                                  heroBackgroundFit: 'cover',
                                  heroBackgroundPosX: 50,
                                  heroBackgroundPosY: 50,
                                  heroBackgroundZoom: 1,
                                })
                              }
                              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-neutral-200 bg-white text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>استعادة الافتراضي (رملي فاتح)</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Live Preview Strip */}
                      <div
                        style={{ backgroundColor: activeBgColor }}
                        className="relative h-28 sm:h-36 w-full rounded-xl overflow-hidden border border-neutral-200 flex items-center justify-center"
                      >
                        {hasHeroImage && (
                          <>
                            <img
                              src={assetUrl(cmsState.siteCopy.heroBackground)}
                              alt="معاينة خلفية السلايدات"
                              referrerPolicy="no-referrer"
                              style={{
                                objectFit:
                                  cmsState.siteCopy.heroBackgroundFit === 'contain'
                                    ? 'contain'
                                    : 'cover',
                                objectPosition: `${cmsState.siteCopy.heroBackgroundPosX ?? 50}% ${cmsState.siteCopy.heroBackgroundPosY ?? 50}%`,
                                transform: `scale(${cmsState.siteCopy.heroBackgroundZoom ?? 1})`,
                                transformOrigin: `${cmsState.siteCopy.heroBackgroundPosX ?? 50}% ${cmsState.siteCopy.heroBackgroundPosY ?? 50}%`,
                              }}
                              className="absolute inset-0 w-full h-full"
                            />
                            <div className="absolute inset-0 bg-white/15" />
                          </>
                        )}
                        <span className="relative z-10 px-3 py-1 rounded-full bg-white/85 backdrop-blur-xs border border-white text-[11px] font-semibold text-neutral-800">
                          {hasHeroImage
                            ? 'معاينة: صورة خلفية مفعّلة'
                            : isDefaultLightSand
                              ? 'معاينة: الخلفية الافتراضية (رملي فاتح)'
                              : 'معاينة: خلفية لونية مخصصة'}
                        </span>
                      </div>

                      <ImageUploader
                        label="صورة خلفية السلايدات (اختياري)"
                        value={hasHeroImage ? cmsState.siteCopy.heroBackground || '' : ''}
                        mode="cover"
                        onFileDataUrl={(rawDataUrl) => setCropModalSrc(rawDataUrl)}
                        onChange={(val) =>
                          updateCopy({
                            heroBackground: val,
                            heroBackgroundPosX: 50,
                            heroBackgroundPosY: 50,
                            heroBackgroundZoom: 1,
                          })
                        }
                        helperText="عند رفع صورة من جهازك ستفتح أداة القص والملاءمة تلقائياً"
                      />

                      {/* Background Fit & Framing Controls */}
                      {hasHeroImage && (
                        <div className="p-3.5 rounded-xl border border-neutral-200 bg-[#FAF9F7] space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-neutral-800">
                              ملاءمة الصورة مع الخلفية
                            </span>
                            <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5">
                              <button
                                type="button"
                                onClick={() => updateCopy({ heroBackgroundFit: 'cover' })}
                                className={`h-7 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                                  (cmsState.siteCopy.heroBackgroundFit || 'cover') === 'cover'
                                    ? 'bg-neutral-950 text-white'
                                    : 'text-neutral-600 hover:text-neutral-950'
                                }`}
                              >
                                ملء كامل وقص تلقائي
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCopy({
                                    heroBackgroundFit: 'contain',
                                    heroBackgroundZoom: 1,
                                  })
                                }
                                className={`h-7 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                                  cmsState.siteCopy.heroBackgroundFit === 'contain'
                                    ? 'bg-neutral-950 text-white'
                                    : 'text-neutral-600 hover:text-neutral-950'
                                }`}
                              >
                                ملاءمة كاملة بدون قص
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <label className="block space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-neutral-600">
                                <span>الإزاحة الأفقية</span>
                                <span dir="ltr" className="font-mono">
                                  {cmsState.siteCopy.heroBackgroundPosX ?? 50}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={cmsState.siteCopy.heroBackgroundPosX ?? 50}
                                onChange={(e) =>
                                  updateCopy({ heroBackgroundPosX: Number(e.target.value) })
                                }
                                className="w-full accent-neutral-950 cursor-pointer"
                              />
                            </label>

                            <label className="block space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-neutral-600">
                                <span>الإزاحة العمودية</span>
                                <span dir="ltr" className="font-mono">
                                  {cmsState.siteCopy.heroBackgroundPosY ?? 50}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={cmsState.siteCopy.heroBackgroundPosY ?? 50}
                                onChange={(e) =>
                                  updateCopy({ heroBackgroundPosY: Number(e.target.value) })
                                }
                                className="w-full accent-neutral-950 cursor-pointer"
                              />
                            </label>

                            <label className="block space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-neutral-600">
                                <span>التكبير (Zoom)</span>
                                <span dir="ltr" className="font-mono">
                                  {(cmsState.siteCopy.heroBackgroundZoom ?? 1).toFixed(2)}x
                                </span>
                              </div>
                              <input
                                type="range"
                                min={1}
                                max={2}
                                step={0.05}
                                value={cmsState.siteCopy.heroBackgroundZoom ?? 1}
                                onChange={(e) =>
                                  updateCopy({ heroBackgroundZoom: Number(e.target.value) })
                                }
                                className="w-full accent-neutral-950 cursor-pointer"
                              />
                            </label>
                          </div>
                        </div>
                      )}

                      <div className="pt-2 border-t border-neutral-100 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-neutral-800">
                            لون الخلفية الأساسي
                          </span>
                          <span dir="ltr" className="text-[11px] font-mono text-neutral-500 uppercase">
                            {activeBgColor}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {[
                            { label: 'رملي فاتح (افتراضي)', hex: '#F3EDE2' },
                            { label: 'رملي دافئ', hex: '#EAE1D3' },
                            { label: 'عاجي فاتح', hex: '#FAF9F7' },
                            { label: 'أبيض نقي', hex: '#FFFFFF' },
                            { label: 'أزرق طبي هادئ', hex: '#E8EEF5' },
                            { label: 'وردي ناعم', hex: '#F5EDF2' },
                            { label: 'رمادي عصري', hex: '#E5E7EB' },
                            { label: 'داكن أنيق', hex: '#18181B' },
                          ].map((c) => {
                            const active = activeBgColor.toLowerCase() === c.hex.toLowerCase();
                            return (
                              <button
                                key={c.hex}
                                type="button"
                                onClick={() => updateCopy({ heroBackgroundColor: c.hex })}
                                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                                  active
                                    ? 'border-neutral-950 bg-neutral-950 text-white'
                                    : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                                }`}
                              >
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: c.hex }}
                                />
                                <span>{c.label}</span>
                              </button>
                            );
                          })}
                          <label className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-neutral-200 bg-white text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer">
                            <input
                              type="color"
                              value={activeBgColor}
                              onChange={(e) => updateCopy({ heroBackgroundColor: e.target.value })}
                              className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                            />
                            <span>لون مخصص</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Hero Copy & Metrics */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
                  <h3 className="text-sm font-bold text-neutral-950">نصوص الواجهة الرئيسية (Hero)</h3>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      العنوان الرئيسي الكبير
                    </label>
                    <input
                      type="text"
                      value={cmsState.siteCopy.heroTitle}
                      onChange={(e) => updateCopy({ heroTitle: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      الوصف التمهيدي
                    </label>
                    <textarea
                      rows={3}
                      value={cmsState.siteCopy.heroSubtitle}
                      onChange={(e) => updateCopy({ heroSubtitle: e.target.value })}
                      className="w-full p-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-neutral-900"
                    />
                  </div>

                </div>

                {/* Section Headings & Footer */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 sm:p-6 space-y-5">
                  <h3 className="text-sm font-bold text-neutral-950">عناوين الأقسام وتذييل الصفحة</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">عنوان قسم الوكالات</label>
                      <input
                        type="text"
                        value={cmsState.siteCopy.agenciesTitle}
                        onChange={(e) => updateCopy({ agenciesTitle: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">الوصف الفرعي للوكالات</label>
                      <input
                        type="text"
                        value={cmsState.siteCopy.agenciesSubtitle}
                        onChange={(e) => updateCopy({ agenciesSubtitle: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">عنوان قسم المندوبين</label>
                      <input
                        type="text"
                        value={cmsState.siteCopy.salesTitle}
                        onChange={(e) => updateCopy({ salesTitle: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">نص حقوق الملكية في التذييل</label>
                    <input
                      type="text"
                      value={cmsState.siteCopy.footerCopyright}
                      onChange={(e) => updateCopy({ footerCopyright: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ==================== SECTION 5: HQ INFO & PHONE NUMBERS ==================== */}
            {section === 'hq' && (
              <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 sm:p-6 space-y-5">
                <div>
                  <h2 className="text-base font-bold text-neutral-950">بيانات الإدارة الرئيسية وأرقام الاتصال</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    تحديث اسم الشركة، العنوان، البريد الإلكتروني، الموقع، وأرقام الهواتف الرئيسية في التذييل والفواتير.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      اسم الشركة بالعربية
                    </label>
                    <input
                      type="text"
                      value={cmsState.hq.companyNameAr}
                      onChange={(e) => updateHQ({ companyNameAr: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      اسم الشركة بالإنجليزية
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={cmsState.hq.companyNameEn}
                      onChange={(e) => updateHQ({ companyNameEn: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm text-right"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      عنوان المقر الرئيسي
                    </label>
                    <input
                      type="text"
                      value={cmsState.hq.address}
                      onChange={(e) => updateHQ({ address: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      البريد الإلكتروني
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={cmsState.hq.email}
                      onChange={(e) => updateHQ({ email: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm text-right"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      الموقع الإلكتروني
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={cmsState.hq.website}
                      onChange={(e) => updateHQ({ website: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm text-right"
                    />
                  </div>
                </div>

                {/* HQ Phone Numbers */}
                <div className="pt-4 border-t border-neutral-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-neutral-800">أرقام هواتف الإدارة الرئيسية</h3>
                    <button
                      type="button"
                      onClick={() => updateHQ({ phones: [...cmsState.hq.phones, ''] })}
                      className="h-8 px-3 rounded-lg bg-neutral-950 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إضافة رقم</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {cmsState.hq.phones.map((phone, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="tel"
                          dir="ltr"
                          value={phone}
                          onChange={(e) => {
                            const next = [...cmsState.hq.phones];
                            next[idx] = e.target.value;
                            updateHQ({ phones: next });
                          }}
                          placeholder="0750XXXXXXX"
                          className="flex-1 h-10 px-3 rounded-lg border border-neutral-200 font-mono-tabular text-sm text-right"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = cmsState.hq.phones.filter((_, i) => i !== idx);
                            updateHQ({ phones: next });
                          }}
                          className="h-10 w-10 rounded-lg border border-neutral-200 text-neutral-500 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                          aria-label="حذف الرقم"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== SECTION 6: SALES REPS & GOVERNORATES ==================== */}
            {section === 'reps' && (
              <div className="space-y-5">
                {/* Governorates Manager */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-neutral-950">إدارة المحافظات والمناطق</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      أضف أو احذف المحافظات التي تظهر في دليل المندوبين وسلة الطلبية.
                    </p>
                  </div>

                  {(() => {
                    const available19 = IRAQ_19_GOVERNORATES.filter(
                      (g) => !cmsState.governorates.includes(g.value)
                    );
                    const selectedGovToAdd =
                      newGovName && !cmsState.governorates.includes(newGovName)
                        ? newGovName
                        : available19[0]?.value || '';

                    return (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <select
                          aria-label="اختر محافظة من محافظات العراق الـ 19"
                          value={selectedGovToAdd}
                          onChange={(e) => setNewGovName(e.target.value)}
                          disabled={available19.length === 0}
                          className="flex-1 max-w-sm h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-medium text-neutral-900 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {available19.length === 0 && (
                            <option value="">تمت إضافة جميع المحافظات الـ 19</option>
                          )}
                          {IRAQ_19_GOVERNORATES.map((gov, idx) => {
                            const exists = cmsState.governorates.includes(gov.value);
                            return (
                              <option key={gov.value} value={gov.value} disabled={exists}>
                                {idx + 1}. {gov.label}
                                {exists ? ' ✓ (مضافة)' : ''}
                              </option>
                            );
                          })}
                        </select>
                        <button
                          type="button"
                          disabled={!selectedGovToAdd || cmsState.governorates.includes(selectedGovToAdd)}
                          onClick={() => {
                            if (!selectedGovToAdd || cmsState.governorates.includes(selectedGovToAdd)) {
                              return;
                            }
                            onUpdateState((prev) => ({
                              ...prev,
                              governorates: [...prev.governorates, selectedGovToAdd],
                            }));
                            setNewGovName('');
                            showToast(`تمت إضافة محافظة ${selectedGovToAdd}`);
                          }}
                          className="h-10 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                          <span>إضافة محافظة</span>
                        </button>
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap gap-2 pt-2">
                    {cmsState.governorates.map((gov) => (
                      <div
                        key={gov}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FAF9F7] border border-neutral-200 text-xs font-medium text-neutral-800"
                      >
                        <span>{gov}</span>
                        {cmsState.governorates.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateState((prev) => ({
                                ...prev,
                                governorates: prev.governorates.filter((g) => g !== gov),
                              }));
                            }}
                            className="text-neutral-400 hover:text-red-600 cursor-pointer"
                            aria-label={`حذف ${gov}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reps Header & Filter */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-neutral-950">مندوبو المبيعات ({filteredReps.length})</h3>
                    </div>
                    <button
                      type="button"
                      onClick={startCreateRep}
                      className="h-10 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة مندوب جديد</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-neutral-100">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={repSearch}
                        onChange={(e) => setRepSearch(e.target.value)}
                        placeholder="ابحث باسم المندوب أو رقم الهاتف..."
                        className="w-full h-10 pr-9 pl-3 rounded-lg border border-neutral-200 bg-[#FAF9F7] text-xs"
                      />
                    </div>
                    <select
                      value={repGovFilter}
                      onChange={(e) => setRepGovFilter(e.target.value)}
                      className="h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-medium cursor-pointer"
                    >
                      <option value="الكل">كافة المحافظات</option>
                      {cmsState.governorates.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Reps List */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl divide-y divide-neutral-100 overflow-hidden">
                  {filteredReps.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FAF9F7]/70"
                    >
                      <div>
                        <h4 className="text-sm font-semibold text-neutral-950">{rep.name}</h4>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 mt-1">
                          <span className="font-medium text-neutral-700">{rep.governorate}</span>
                          <span>·</span>
                          <span dir="ltr" className="font-mono-tabular">
                            {rep.phones.join(' / ')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewRep(false);
                            setEditingRep(deepClone(rep));
                          }}
                          className="h-8 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-100 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>تعديل</span>
                        </button>
                        {repDeleteConfirm === rep.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteRep(rep.id)}
                              className="h-8 px-2.5 rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setRepDeleteConfirm(null)}
                              className="h-8 px-2 rounded border border-neutral-200 bg-white text-[11px] cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRepDeleteConfirm(rep.id)}
                            className="h-8 w-8 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                            aria-label={`حذف ${rep.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== MODAL: BRAND EDITOR ==================== */}
      {editingBrand && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-6"
          onClick={() => setEditingBrand(null)}
        >
          <form
            onSubmit={handleSaveBrand}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-neutral-200 max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-neutral-950">
                {isNewBrand ? 'إضافة وكالة جديدة' : `تعديل وكالة: ${editingBrand.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBrand(null)}
                className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    اسم الوكالة (بالإنجليزي / العرض) *
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={editingBrand.name}
                    onChange={(e) => setEditingBrand({ ...editingBrand, name: e.target.value })}
                    placeholder="La Roche-Posay"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    اسم الوكالة بالعربية
                  </label>
                  <input
                    type="text"
                    value={editingBrand.nameAr}
                    onChange={(e) => setEditingBrand({ ...editingBrand, nameAr: e.target.value })}
                    placeholder="لاروش بوزيه"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    المختبر / الشركة المصنعة
                  </label>
                  <input
                    type="text"
                    value={editingBrand.labName}
                    onChange={(e) => setEditingBrand({ ...editingBrand, labName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    البلد والمنشأ
                  </label>
                  <input
                    type="text"
                    value={editingBrand.origin}
                    onChange={(e) => setEditingBrand({ ...editingBrand, origin: e.target.value })}
                    placeholder="فرنسا · Laboratoire"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    إصدار الكتالوج
                  </label>
                  <input
                    type="text"
                    value={editingBrand.catalogEdition}
                    onChange={(e) =>
                      setEditingBrand({ ...editingBrand, catalogEdition: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    رابط ملف الكتالوج PDF (اختياري)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editingBrand.pdfPath}
                    onChange={(e) => setEditingBrand({ ...editingBrand, pdfPath: e.target.value })}
                    placeholder="/assets/... أو https://..."
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-xs text-right"
                  />
                </div>
              </div>

              <ImageUploader
                label="شعار الوكالة (Logo)"
                value={editingBrand.logoImage || ''}
                mode="logo"
                onChange={(val) => setEditingBrand({ ...editingBrand, logoImage: val })}
                helperText="يظهر بجانب عنوان الوكالة وعلى بطاقتها"
              />

              <ImageUploader
                label="صورة الغلاف الرئيسية للوكالة (Hero Cover)"
                value={editingBrand.heroImage}
                mode="cover"
                onChange={(val) => setEditingBrand({ ...editingBrand, heroImage: val })}
              />

              {/* Color Accent Picker */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-neutral-700">
                  لون الهوية البصرية للوكالة
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() =>
                        setEditingBrand({
                          ...editingBrand,
                          accentHex: preset.hex,
                          accentSoftHex: preset.soft,
                          accentTextHex: preset.text,
                          darkSurfaceHex: preset.dark,
                        })
                      }
                      className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-2 cursor-pointer ${
                        editingBrand.accentHex.toLowerCase() === preset.hex.toLowerCase()
                          ? 'border-neutral-950 bg-neutral-100'
                          : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                  <label className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-neutral-200 bg-white text-xs cursor-pointer">
                    <input
                      type="color"
                      value={editingBrand.accentHex}
                      onChange={(e) =>
                        setEditingBrand({
                          ...editingBrand,
                          accentHex: e.target.value,
                          accentTextHex: e.target.value,
                        })
                      }
                      className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                    />
                    <span>لون مخصص</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  العنوان الترويجي القصير (Tagline)
                </label>
                <input
                  type="text"
                  value={editingBrand.taglineAr}
                  onChange={(e) => setEditingBrand({ ...editingBrand, taglineAr: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  الوصف العلمي الكامل للوكالة
                </label>
                <textarea
                  rows={3}
                  value={editingBrand.descriptionAr}
                  onChange={(e) =>
                    setEditingBrand({ ...editingBrand, descriptionAr: e.target.value })
                  }
                  className="w-full p-3 rounded-lg border border-neutral-200 text-sm"
                />
              </div>

              {/* Categories Editor */}
              <div className="pt-3 border-t border-neutral-200 space-y-3">
                <div>
                  <span className="block text-xs font-bold text-neutral-800">
                    أقسام الوكالة والمجموعات العلاجية
                  </span>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    تعديل اسم القسم ينعكس تلقائياً على جميع منتجاته داخل الكتالوج، ويمكنك حذف أي قسم أو نقل منتجاته لقسم آخر.
                  </p>
                </div>

                {/* Add New Section Bar */}
                <div className="flex flex-col sm:flex-row gap-2 p-2.5 rounded-xl bg-[#FAF9F7] border border-neutral-200/80">
                  <input
                    type="text"
                    value={newCatLabelAr}
                    onChange={(e) => setNewCatLabelAr(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDraftCategory();
                      }
                    }}
                    placeholder="اسم القسم الجديد (بالعربية)..."
                    className="flex-1 h-9 px-2.5 rounded-lg border border-neutral-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={newCatLabelEn}
                    onChange={(e) => setNewCatLabelEn(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDraftCategory();
                      }
                    }}
                    placeholder="English name / ID (اختياري)"
                    className="sm:w-44 h-9 px-2.5 rounded-lg border border-neutral-200 bg-white text-xs text-right"
                  />
                  <button
                    type="button"
                    onClick={handleAddDraftCategory}
                    disabled={!newCatLabelAr.trim()}
                    className="h-9 px-3 rounded-lg bg-neutral-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة قسم</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {catDrafts.map((cat, idx) => {
                    const isAll = cat.id === 'all';
                    const prodCount = isNewBrand
                      ? 0
                      : getDraftProductCount(editingBrand.id, cat.key);
                    const otherTargets = catDrafts.filter(
                      (other) => other.key !== cat.key && other.id !== 'all'
                    );
                    const isConfirmingDelete = catDeleteConfirmKey === cat.key;
                    const resolvedTargetKey =
                      catMoveTargetKey && otherTargets.some((t) => t.key === catMoveTargetKey)
                        ? catMoveTargetKey
                        : otherTargets[0]?.key || '';

                    return (
                      <div
                        key={cat.key}
                        className="rounded-xl border border-neutral-200/90 bg-white p-2.5 space-y-2"
                      >
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <div className="col-span-12 sm:col-span-5 flex items-center gap-1.5">
                            {!isAll && (
                              <div className="flex flex-col shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleMoveDraftCategory(idx, -1)}
                                  disabled={idx <= 1 && catDrafts[0]?.id === 'all'}
                                  className="p-0.5 text-neutral-400 hover:text-neutral-900 disabled:opacity-25 cursor-pointer"
                                  aria-label="تحريك للأعلى"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveDraftCategory(idx, 1)}
                                  disabled={idx === catDrafts.length - 1}
                                  className="p-0.5 text-neutral-400 hover:text-neutral-900 disabled:opacity-25 cursor-pointer"
                                  aria-label="تحريك للأسفل"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                            <input
                              type="text"
                              value={cat.labelAr}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCatDrafts((prev) =>
                                  prev.map((item) =>
                                    item.key === cat.key ? { ...item, labelAr: val } : item
                                  )
                                );
                              }}
                              placeholder="اسم القسم بالعربية"
                              className="w-full h-9 px-2.5 rounded-lg border border-neutral-200 text-xs font-medium"
                            />
                          </div>

                          <div className="col-span-8 sm:col-span-4">
                            <input
                              type="text"
                              dir="ltr"
                              value={cat.id}
                              disabled={isAll}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCatDrafts((prev) =>
                                  prev.map((item) =>
                                    item.key === cat.key
                                      ? { ...item, id: val, labelEn: val }
                                      : item
                                  )
                                );
                              }}
                              placeholder="Category ID"
                              className="w-full h-9 px-2.5 rounded-lg border border-neutral-200 text-xs text-right disabled:bg-neutral-100"
                            />
                          </div>

                          <div className="col-span-4 sm:col-span-3 flex items-center justify-end gap-1.5">
                            {!isAll && (
                              <span className="text-[11px] font-mono-tabular text-neutral-500 bg-neutral-100 px-2 py-1 rounded-md shrink-0">
                                {prodCount} منتج
                              </span>
                            )}
                            {!isAll ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (prodCount === 0) {
                                    handleConfirmDeleteDraftCategory(cat, 'delete-products');
                                  } else {
                                    setCatDeleteConfirmKey(
                                      isConfirmingDelete ? null : cat.key
                                    );
                                    setCatMoveTargetKey(otherTargets[0]?.key || '');
                                  }
                                }}
                                className="h-9 w-9 rounded-lg border border-neutral-200 text-neutral-500 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer shrink-0"
                                aria-label={`حذف قسم ${cat.labelAr}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="text-[10px] text-neutral-400 px-1.5">
                                تبويب رئيسي
                              </span>
                            )}
                          </div>
                        </div>

                        {isConfirmingDelete && (
                          <div className="p-2.5 rounded-lg bg-red-50/80 border border-red-200 space-y-2">
                            <p className="text-[11px] font-semibold text-red-900">
                              يحتوي هذا القسم على {prodCount} منتج — اختر إجراء الحذف:
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              {otherTargets.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 flex-1">
                                  <select
                                    value={resolvedTargetKey}
                                    onChange={(e) => setCatMoveTargetKey(e.target.value)}
                                    className="h-8 px-2 rounded-md border border-neutral-300 bg-white text-[11px]"
                                  >
                                    {otherTargets.map((t) => (
                                      <option key={t.key} value={t.key}>
                                        نقل إلى: {t.labelAr}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleConfirmDeleteDraftCategory(
                                        cat,
                                        'move-products',
                                        resolvedTargetKey
                                      )
                                    }
                                    className="h-8 px-2.5 rounded-md bg-neutral-900 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    نقل المنتجات وحذف القسم
                                  </button>
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleConfirmDeleteDraftCategory(cat, 'delete-products')
                                }
                                className="h-8 px-2.5 rounded-md bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                حذف القسم ومنتجاته ({prodCount})
                              </button>
                              <button
                                type="button"
                                onClick={() => setCatDeleteConfirmKey(null)}
                                className="h-8 px-2.5 rounded-md bg-white border border-neutral-200 text-neutral-700 text-[11px] cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-neutral-200 bg-[#FAF9F7] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBrand(null)}
                className="h-10 px-4 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
              >
                حفظ الوكالة
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: AGENCY SECTIONS MANAGER ==================== */}
      {sectionsBrandId && (() => {
        const targetBrand = cmsState.brands.find((b) => b.id === sectionsBrandId);
        if (!targetBrand) return null;

        return (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-6"
            onClick={() => setSectionsBrandId(null)}
          >
            <form
              onSubmit={handleSaveBrandSections}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-neutral-200 max-h-[92vh] flex flex-col overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-neutral-950 truncate">
                    إدارة أقسام وكالة: {targetBrand.name}
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    عدّل أسماء الأقسام، أعد ترتيبها، أضف أقساماً جديدة، أو احذف أي قسم مع منتجاته أو نقلها.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSectionsBrandId(null)}
                  className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                {/* Add New Section Bar */}
                <div className="flex flex-col sm:flex-row gap-2 p-3 rounded-xl bg-[#FAF9F7] border border-neutral-200/80">
                  <input
                    type="text"
                    value={newCatLabelAr}
                    onChange={(e) => setNewCatLabelAr(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDraftCategory();
                      }
                    }}
                    placeholder="اسم القسم الجديد (مثال: واقيات الشمس)..."
                    className="flex-1 h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={newCatLabelEn}
                    onChange={(e) => setNewCatLabelEn(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDraftCategory();
                      }
                    }}
                    placeholder="English / ID (اختياري)"
                    className="sm:w-44 h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs text-right"
                  />
                  <button
                    type="button"
                    onClick={handleAddDraftCategory}
                    disabled={!newCatLabelAr.trim()}
                    className="h-10 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة قسم</span>
                  </button>
                </div>

                {/* Sections List */}
                <div className="space-y-2.5">
                  {catDrafts.map((cat, idx) => {
                    const isAll = cat.id === 'all';
                    const prodCount = getDraftProductCount(targetBrand.id, cat.key);
                    const otherTargets = catDrafts.filter(
                      (other) => other.key !== cat.key && other.id !== 'all'
                    );
                    const isConfirmingDelete = catDeleteConfirmKey === cat.key;
                    const resolvedTargetKey =
                      catMoveTargetKey && otherTargets.some((t) => t.key === catMoveTargetKey)
                        ? catMoveTargetKey
                        : otherTargets[0]?.key || '';

                    return (
                      <div
                        key={cat.key}
                        className="rounded-xl border border-neutral-200/90 bg-white p-3 space-y-2.5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            {!isAll && (
                              <div className="flex flex-col shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleMoveDraftCategory(idx, -1)}
                                  disabled={idx <= 1 && catDrafts[0]?.id === 'all'}
                                  className="p-0.5 text-neutral-400 hover:text-neutral-900 disabled:opacity-25 cursor-pointer"
                                  aria-label="تحريك للأعلى"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveDraftCategory(idx, 1)}
                                  disabled={idx === catDrafts.length - 1}
                                  className="p-0.5 text-neutral-400 hover:text-neutral-900 disabled:opacity-25 cursor-pointer"
                                  aria-label="تحريك للأسفل"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            <div className="flex-1 min-w-0">
                              <label className="block text-[10px] font-semibold text-neutral-400 mb-0.5">
                                {isAll ? 'اسم التبويب الرئيسي (كافة المنتجات)' : 'اسم القسم'}
                              </label>
                              <input
                                type="text"
                                value={cat.labelAr}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setCatDrafts((prev) =>
                                    prev.map((item) =>
                                      item.key === cat.key ? { ...item, labelAr: val } : item
                                    )
                                  );
                                }}
                                placeholder="اسم القسم بالعربية"
                                className="w-full h-9 px-2.5 rounded-lg border border-neutral-200 text-xs font-semibold text-neutral-900"
                              />
                            </div>
                          </div>

                          <div className="flex items-end gap-2">
                            <div className="flex-1 sm:w-36">
                              <label className="block text-[10px] font-semibold text-neutral-400 mb-0.5">
                                الاسم الإنجليزي / المعرّف
                              </label>
                              <input
                                type="text"
                                dir="ltr"
                                value={cat.id}
                                disabled={isAll}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setCatDrafts((prev) =>
                                    prev.map((item) =>
                                      item.key === cat.key
                                        ? { ...item, id: val, labelEn: val }
                                        : item
                                    )
                                  );
                                }}
                                className="w-full h-9 px-2.5 rounded-lg border border-neutral-200 text-xs text-right disabled:bg-neutral-100"
                              />
                            </div>

                            {!isAll && (
                              <span className="h-9 px-2.5 rounded-lg bg-[#FAF9F7] border border-neutral-200 text-[11px] font-mono-tabular text-neutral-600 inline-flex items-center shrink-0">
                                {prodCount} منتج
                              </span>
                            )}

                            {!isAll ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (prodCount === 0) {
                                    handleConfirmDeleteDraftCategory(cat, 'delete-products');
                                  } else {
                                    setCatDeleteConfirmKey(
                                      isConfirmingDelete ? null : cat.key
                                    );
                                    setCatMoveTargetKey(otherTargets[0]?.key || '');
                                  }
                                }}
                                className="h-9 px-2.5 rounded-lg border border-red-200 bg-red-50/60 text-red-600 hover:bg-red-100/70 text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                                aria-label={`حذف قسم ${cat.labelAr}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف</span>
                              </button>
                            ) : (
                              <span className="h-9 px-2.5 rounded-lg bg-neutral-100 text-[11px] font-medium text-neutral-500 inline-flex items-center shrink-0">
                                ثابت
                              </span>
                            )}
                          </div>
                        </div>

                        {isConfirmingDelete && (
                          <div className="p-3 rounded-lg bg-red-50/80 border border-red-200 space-y-2">
                            <p className="text-xs font-semibold text-red-900">
                              يحتوي هذا القسم على {prodCount} منتج — اختر إجراء الحذف:
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              {otherTargets.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 flex-1">
                                  <select
                                    value={resolvedTargetKey}
                                    onChange={(e) => setCatMoveTargetKey(e.target.value)}
                                    className="h-8 px-2.5 rounded-md border border-neutral-300 bg-white text-xs"
                                  >
                                    {otherTargets.map((t) => (
                                      <option key={t.key} value={t.key}>
                                        نقل إلى: {t.labelAr}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleConfirmDeleteDraftCategory(
                                        cat,
                                        'move-products',
                                        resolvedTargetKey
                                      )
                                    }
                                    className="h-8 px-3 rounded-md bg-neutral-950 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    نقل المنتجات وحذف القسم
                                  </button>
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleConfirmDeleteDraftCategory(cat, 'delete-products')
                                }
                                className="h-8 px-3 rounded-md bg-red-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                حذف القسم ومنتجاته ({prodCount})
                              </button>
                              <button
                                type="button"
                                onClick={() => setCatDeleteConfirmKey(null)}
                                className="h-8 px-3 rounded-md bg-white border border-neutral-200 text-neutral-700 text-xs cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-6 py-4 border-t border-neutral-200 bg-[#FAF9F7] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSectionsBrandId(null)}
                  className="h-10 px-4 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-700 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
                >
                  حفظ الأقسام
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* ==================== MODAL: PRODUCT EDITOR ==================== */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-6"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-neutral-200 max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-neutral-950">
                {isNewProduct ? 'إضافة منتج جديد' : `تعديل المنتج: ${editingProduct.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <ImageUploader
                label="صورة المنتج"
                value={editingProduct.image}
                mode="product"
                onChange={(val) => setEditingProduct({ ...editingProduct, image: val })}
                helperText="تُضبط تلقائياً على خلفية بيضاء نظيفة"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    الوكالة / البراند *
                  </label>
                  <select
                    value={editingProduct.brand}
                    onChange={(e) => {
                      const nextBrand = cmsState.brands.find((b) => b.id === e.target.value);
                      const nextCat = nextBrand?.categories.find((c) => c.id !== 'all');
                      setEditingProduct({
                        ...editingProduct,
                        brand: e.target.value,
                        category: nextCat?.id || 'General',
                        categoryAr: nextCat?.labelAr || 'العناية العامة',
                      });
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-medium cursor-pointer"
                  >
                    {cmsState.brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    المجموعة العلاجية
                  </label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) => {
                      const found = editingProductBrand?.categories.find(
                        (c) => c.id === e.target.value
                      );
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value,
                        categoryAr: found ? found.labelAr : editingProduct.categoryAr,
                      });
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-medium cursor-pointer"
                  >
                    {editingProductBrand?.categories
                      .filter((c) => c.id !== 'all')
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.labelAr}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    اسم المنتج الرسمي *
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    placeholder="Cicalfate+ Repairing Protective Cream"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm text-right"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    الحجم / العبوة
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editingProduct.volume}
                    onChange={(e) => setEditingProduct({ ...editingProduct, volume: e.target.value })}
                    placeholder="50ml"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm text-right font-mono-tabular"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    السعر النقدي (د.ع) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={100}
                    dir="ltr"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm text-right font-mono-tabular"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  الوصف الطبي بالعربية
                </label>
                <textarea
                  rows={3}
                  value={editingProduct.descriptionAr}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, descriptionAr: e.target.value })
                  }
                  className="w-full p-3 rounded-lg border border-neutral-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-100">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    دور المنتج في الروتين
                  </label>
                  <select
                    value={editingProduct.routineStep || 'treat'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        routineStep: e.target.value as 'cleanse' | 'treat' | 'protect',
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs cursor-pointer"
                  >
                    <option value="cleanse">01. التنظيف والتحضير</option>
                    <option value="treat">02. العلاج المركز</option>
                    <option value="protect">03. الحماية والترطيب</option>
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.isNew)}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, isNew: e.target.checked })
                      }
                      className="w-4 h-4 rounded accent-neutral-950"
                    />
                    <span>تمييز كمنتج جديد 2026</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-neutral-200 bg-[#FAF9F7] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="h-10 px-4 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
              >
                حفظ المنتج
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: SALES REP EDITOR ==================== */}
      {editingRep && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-6"
          onClick={() => setEditingRep(null)}
        >
          <form
            onSubmit={handleSaveRep}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-neutral-200 max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-neutral-950">
                {isNewRep ? 'إضافة مندوب مبيعات جديد' : `تعديل بيانات: ${editingRep.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRep(null)}
                className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  اسم المندوب الكامل *
                </label>
                <input
                  type="text"
                  required
                  value={editingRep.name}
                  onChange={(e) => setEditingRep({ ...editingRep, name: e.target.value })}
                  placeholder="مثال: أحمد علي"
                  className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    المحافظة / الفرع
                  </label>
                  <select
                    value={editingRep.governorate}
                    onChange={(e) => {
                      const nextGov = e.target.value;
                      const matched = IRAQ_19_GOVERNORATES.find(
                        (g) => g.value === nextGov || nextGov.includes(g.value)
                      );
                      setEditingRep({
                        ...editingRep,
                        governorate: nextGov,
                        regionGroup: isNewRep && matched ? matched.regionGroup : editingRep.regionGroup,
                      });
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs cursor-pointer"
                  >
                    {cmsState.governorates.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    النطاق الجغرافي
                  </label>
                  <select
                    value={editingRep.regionGroup}
                    onChange={(e) =>
                      setEditingRep({
                        ...editingRep,
                        regionGroup: e.target.value as SalesRep['regionGroup'],
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs cursor-pointer"
                  >
                    {REGION_LABELS.map((rg) => (
                      <option key={rg.id} value={rg.id}>
                        {rg.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-neutral-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-700">أرقام الهواتف</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingRep({ ...editingRep, phones: [...editingRep.phones, ''] })
                    }
                    className="h-7 px-2.5 rounded-md bg-neutral-900 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>إضافة رقم</span>
                  </button>
                </div>

                {editingRep.phones.map((ph, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="tel"
                      dir="ltr"
                      required={idx === 0}
                      value={ph}
                      onChange={(e) => {
                        const next = [...editingRep.phones];
                        next[idx] = e.target.value;
                        setEditingRep({ ...editingRep, phones: next });
                      }}
                      placeholder="0770XXXXXXX"
                      className="flex-1 h-10 px-3 rounded-lg border border-neutral-200 font-mono-tabular text-sm text-right"
                    />
                    {editingRep.phones.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingRep({
                            ...editingRep,
                            phones: editingRep.phones.filter((_, i) => i !== idx),
                          })
                        }
                        className="h-10 w-10 rounded-lg border border-neutral-200 text-neutral-500 hover:text-red-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-neutral-200 bg-[#FAF9F7] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingRep(null)}
                className="h-10 px-4 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
              >
                حفظ المندوب
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: BULK PRICE PERCENTAGE EDITOR ==================== */}
      {isBulkPriceOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-6"
          onClick={() => setIsBulkPriceOpen(false)}
        >
          <form
            onSubmit={handleApplyBulkPrice}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-neutral-200 max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-neutral-950">
                  تعديل جماعي لأسعار المنتجات (نسبة مئوية %)
                </h3>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  اختر الوكالة أو القسم، حدد نسبة الزيادة أو التخفيض، وعاين الأسعار الجديدة قبل الاعتماد.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkPriceOpen(false)}
                className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {/* Scope Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    نطاق الوكالة
                  </label>
                  <select
                    value={bulkBrandId}
                    onChange={(e) => {
                      setBulkBrandId(e.target.value);
                      setBulkCategoryId('all');
                      setBulkExcludedIds(new Set());
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-medium cursor-pointer"
                  >
                    <option value="all">جميع الوكالات ({cmsState.products.length} منتج)</option>
                    {cmsState.brands.map((b) => {
                      const count = cmsState.products.filter((p) => p.brand === b.id).length;
                      return (
                        <option key={b.id} value={b.id}>
                          {b.name} ({count} منتج)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    القسم داخل الوكالة
                  </label>
                  <select
                    value={bulkCategoryId}
                    disabled={bulkBrandId === 'all'}
                    onChange={(e) => {
                      setBulkCategoryId(e.target.value);
                      setBulkExcludedIds(new Set());
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-medium cursor-pointer disabled:bg-neutral-100 disabled:text-neutral-400"
                  >
                    <option value="all">
                      {bulkBrandId === 'all' ? 'اختر وكالة محددة أولاً' : 'جميع أقسام الوكالة'}
                    </option>
                    {bulkSelectedBrand?.categories
                      .filter((c) => c.id !== 'all')
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.labelAr}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Direction + Percentage + Rounding */}
              <div className="p-4 rounded-xl bg-[#FAF9F7] border border-neutral-200/80 space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setBulkDirection('increase')}
                    className={`h-11 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                      bulkDirection === 'increase'
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <TrendingUp className="w-4 h-4" />
                    <span>زيادة السعر (+%)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkDirection('decrease')}
                    className={`h-11 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                      bulkDirection === 'decrease'
                        ? 'bg-rose-700 border-rose-700 text-white'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <TrendingDown className="w-4 h-4" />
                    <span>تقليل السعر (-%)</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      النسبة المئوية (%)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.5"
                        min="0.1"
                        max={bulkDirection === 'decrease' ? 99.9 : 999}
                        required
                        dir="ltr"
                        value={bulkPercent}
                        onChange={(e) => setBulkPercent(e.target.value)}
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-neutral-200 bg-white text-sm font-bold text-right font-mono-tabular focus:outline-none focus:border-neutral-900"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">
                        %
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      تقريب الأسعار (د.ع)
                    </label>
                    <select
                      value={bulkRounding}
                      onChange={(e) =>
                        setBulkRounding(
                          e.target.value as 'none' | '100' | '250' | '500' | '1000'
                        )
                      }
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-medium cursor-pointer"
                    >
                      <option value="100">لأقرب 100 د.ع (مُوصى به)</option>
                      <option value="250">لأقرب 250 د.ع</option>
                      <option value="500">لأقرب 500 د.ع</option>
                      <option value="1000">لأقرب 1,000 د.ع</option>
                      <option value="none">بدون تقريب (دقيق)</option>
                    </select>
                  </div>
                </div>

                {/* Quick Percentage Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-neutral-500 ml-1">نسب سريعة:</span>
                  {['5', '10', '15', '20', '25', '30', '50'].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setBulkPercent(pct)}
                      className={`h-7 px-2.5 rounded-md border text-[11px] font-semibold font-mono-tabular cursor-pointer transition-colors ${
                        bulkPercent === pct
                          ? 'bg-neutral-950 border-neutral-950 text-white'
                          : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      {bulkDirection === 'increase' ? `+${pct}%` : `-${pct}%`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Preview Table */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-neutral-800 tabular-nums">
                    معاينة التعديل ({bulkTargetProducts.length} من أصل {bulkScopeProducts.length} منتج)
                  </span>
                  {bulkScopeProducts.length > 0 && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setBulkExcludedIds(new Set())}
                        className="text-neutral-700 hover:text-neutral-950 underline underline-offset-2 cursor-pointer"
                      >
                        تحديد الكل
                      </button>
                      <span className="text-neutral-300">|</span>
                      <button
                        type="button"
                        onClick={() =>
                          setBulkExcludedIds(new Set(bulkScopeProducts.map((p) => p.id)))
                        }
                        className="text-neutral-500 hover:text-neutral-900 underline underline-offset-2 cursor-pointer"
                      >
                        إلغاء تحديد الكل
                      </button>
                    </div>
                  )}
                </div>

                <div className="border border-neutral-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto divide-y divide-neutral-100">
                  {bulkScopeProducts.length === 0 ? (
                    <div className="p-6 text-center text-xs text-neutral-500">
                      لا توجد منتجات في هذا النطاق.
                    </div>
                  ) : (
                    bulkScopeProducts.map((p) => {
                      const checked = !bulkExcludedIds.has(p.id);
                      const nextPrice = checked ? computeBulkAdjustedPrice(p.price) : p.price;
                      const diff = nextPrice - p.price;
                      return (
                        <label
                          key={p.id}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs cursor-pointer transition-colors ${
                            checked ? 'bg-white hover:bg-[#FAF9F7]' : 'bg-neutral-50 opacity-55'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                setBulkExcludedIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(p.id)) {
                                    next.delete(p.id);
                                  } else {
                                    next.add(p.id);
                                  }
                                  return next;
                                });
                              }}
                              className="w-4 h-4 rounded accent-neutral-950 shrink-0"
                            />
                            <div className="min-w-0">
                              <span dir="ltr" className="block font-semibold text-neutral-900 truncate text-right">
                                {p.name}
                              </span>
                              <span className="text-[10px] text-neutral-500">
                                {p.categoryAr} · {p.volume}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            <span className="text-neutral-400 line-through">
                              {formatIQD(p.price)}
                            </span>
                            <span className="text-neutral-400">←</span>
                            <span
                              className={`font-bold ${
                                !checked
                                  ? 'text-neutral-500'
                                  : diff > 0
                                    ? 'text-emerald-700'
                                    : diff < 0
                                      ? 'text-rose-700'
                                      : 'text-neutral-900'
                              }`}
                            >
                              {formatIQD(nextPrice)}
                            </span>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-neutral-200 bg-[#FAF9F7] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-neutral-500 tabular-nums">
                سيتم تحديث أسعار {bulkTargetProducts.length} منتج
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsBulkPriceOpen(false)}
                  className="h-10 px-4 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-700 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={parsedBulkPercent <= 0 || bulkTargetProducts.length === 0}
                  className="h-10 px-5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  تطبيق التعديل ({bulkTargetProducts.length})
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: HERO BACKGROUND CROPPER ==================== */}
      {cropModalSrc && (
        <BackgroundCropModal
          imageSrc={cropModalSrc}
          onClose={() => setCropModalSrc(null)}
          onApplyCrop={(croppedDataUrl) => {
            updateCopy({
              heroBackground: croppedDataUrl,
              heroBackgroundFit: 'cover',
              heroBackgroundPosX: 50,
              heroBackgroundPosY: 50,
              heroBackgroundZoom: 1,
            });
            setCropModalSrc(null);
            showToast('تم قص واعتماد صورة الخلفية بنجاح');
          }}
          onUseFullFit={(fullImageUrl) => {
            updateCopy({
              heroBackground: fullImageUrl,
              heroBackgroundFit: 'contain',
              heroBackgroundPosX: 50,
              heroBackgroundPosY: 50,
              heroBackgroundZoom: 1,
            });
            setCropModalSrc(null);
            showToast('تم اعتماد كامل الصورة بملاءمة كاملة بدون قص');
          }}
        />
      )}
    </div>
  );
};
