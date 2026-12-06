export type BrandId = string;

export type SkinConcern =
  | 'sun'
  | 'acne'
  | 'pigmentation'
  | 'antiaging'
  | 'hydration'
  | 'repair';

export interface Product {
  id: string;
  brand: BrandId;
  category: string;
  categoryAr: string;
  name: string;
  volume: string;
  price: number;
  descriptionAr: string;
  isNew?: boolean;
  shadeOrVariant?: string;
  concerns: SkinConcern[];
  routineStep?: 'cleanse' | 'treat' | 'protect';
  image: string;
}

export interface BrandCategory {
  id: string;
  labelAr: string;
  labelEn: string;
}

export interface BrandMeta {
  id: BrandId;
  name: string;
  nameAr: string;
  labName: string;
  origin: string;
  catalogEdition: string;
  pdfPath: string;
  logoImage?: string;
  heroImage: string;
  secondaryHeroImage?: string;
  taglineAr: string;
  descriptionAr: string;
  accentHex: string;
  accentSoftHex: string;
  accentTextHex: string;
  darkSurfaceHex: string;
  highlights: { label: string; value: string }[];
  categories: BrandCategory[];
}

export interface SalesRep {
  id: string;
  governorate: string;
  regionGroup: 'kurdistan' | 'north' | 'baghdad' | 'south';
  name: string;
  phones: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CompanyHQ {
  companyNameAr: string;
  companyNameEn: string;
  address: string;
  addressEn: string;
  email: string;
  website: string;
  phones: string[];
}

export interface SiteMetric {
  label: string;
  value: string;
}

export interface SiteCopy {
  siteName: string;
  companyLogo?: string;
  heroBackground?: string;
  heroBackgroundColor?: string;
  heroBackgroundFit?: 'cover' | 'contain';
  heroBackgroundPosX?: number;
  heroBackgroundPosY?: number;
  heroBackgroundZoom?: number;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  searchLabel: string;
  searchPlaceholder: string;
  metrics: SiteMetric[];
  agenciesKicker: string;
  agenciesTitle: string;
  agenciesSubtitle: string;
  routineKicker: string;
  routineTitle: string;
  routineSubtitle: string;
  salesKicker: string;
  salesTitle: string;
  salesSubtitle: string;
  footerCopyright: string;
}

export interface CmsState {
  brands: BrandMeta[];
  products: Product[];
  salesReps: SalesRep[];
  governorates: string[];
  hq: CompanyHQ;
  siteCopy: SiteCopy;
}
