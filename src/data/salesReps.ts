import { SalesRep } from '../types/catalog';

export const MEDLAND_HQ = {
  companyNameAr: 'شركة ميدلاند الوكيل والموزع الحصري المعتمد في العراق',
  companyNameEn: 'MEDLAND Company',
  address: 'العراق، أربيل، القرية الإيطالية، فيلا رقم 348، شارع 100 متر',
  addressEn: 'Iraq, Erbil, Italian City, Villa No. 348, 100 Metry St.',
  email: 'Info@medland-iraq.com',
  website: 'www.medland-iraq.com',
  phones: ['07506562208', '07728000340', '07714414161'],
};

export const GOVERNORATES = [
  'أربيل',
  'دهوك',
  'كركوك',
  'السليمانية',
  'الموصل',
  'بغداد - الكرخ',
  'بغداد - الرصافة',
  'الحلة',
  'الديوانية - السماوة',
  'الكوت',
  'النجف',
  'كربلاء',
  'الأنبار',
  'صلاح الدين',
] as const;

export const SALES_REPS: SalesRep[] = [
  // أربيل
  { id: 'erbil-1', governorate: 'أربيل', regionGroup: 'kurdistan', name: 'هردى هوشيار', phones: ['07504480823'] },
  { id: 'erbil-2', governorate: 'أربيل', regionGroup: 'kurdistan', name: 'رعد عبد الصمد', phones: ['07504649808'] },
  { id: 'erbil-3', governorate: 'أربيل', regionGroup: 'kurdistan', name: 'توانا حكمت', phones: ['07506301900'] },
  { id: 'erbil-4', governorate: 'أربيل', regionGroup: 'kurdistan', name: 'سفر ريبوار', phones: ['07504726450'] },

  // دهوك
  { id: 'duhok-1', governorate: 'دهوك', regionGroup: 'kurdistan', name: 'دلير أيوب', phones: ['07502023357'] },

  // كركوك
  { id: 'kirkuk-1', governorate: 'كركوك', regionGroup: 'north', name: 'مراد مكرم', phones: ['07802999648'] },
  { id: 'kirkuk-2', governorate: 'كركوك', regionGroup: 'north', name: 'محمد مكرم', phones: ['07700784613'] },

  // السليمانية
  { id: 'suli-1', governorate: 'السليمانية', regionGroup: 'kurdistan', name: 'كوزين إدريس', phones: ['07703625838'] },
  { id: 'suli-2', governorate: 'السليمانية', regionGroup: 'kurdistan', name: 'محمد عثمان', phones: ['07511227896'] },
  { id: 'suli-3', governorate: 'السليمانية', regionGroup: 'kurdistan', name: 'مصطفى عادل', phones: ['07721815369'] },

  // الموصل
  { id: 'mosul-1', governorate: 'الموصل', regionGroup: 'north', name: 'عمر حميد', phones: ['07726914260'] },
  { id: 'mosul-2', governorate: 'الموصل', regionGroup: 'north', name: 'أنس حمودات', phones: ['07708794597'] },
  { id: 'mosul-3', governorate: 'الموصل', regionGroup: 'north', name: 'صقر وليد', phones: ['07722775580'] },
  { id: 'mosul-4', governorate: 'الموصل', regionGroup: 'north', name: 'زكي رضوان', phones: ['07742565411'] },

  // بغداد - الكرخ
  { id: 'karkh-1', governorate: 'بغداد - الكرخ', regionGroup: 'baghdad', name: 'غفار كاظم', phones: ['07710569387'] },
  { id: 'karkh-2', governorate: 'بغداد - الكرخ', regionGroup: 'baghdad', name: 'محمد ابراهيم', phones: ['07700029538', '07728067679'] },
  { id: 'karkh-3', governorate: 'بغداد - الكرخ', regionGroup: 'baghdad', name: 'ياسر توفيق', phones: ['07741278870'] },
  { id: 'karkh-4', governorate: 'بغداد - الكرخ', regionGroup: 'baghdad', name: 'مصطفى سعد', phones: ['07746236236'] },
  { id: 'karkh-5', governorate: 'بغداد - الكرخ', regionGroup: 'baghdad', name: 'محمد زياد', phones: ['07815715295'] },

  // بغداد - الرصافة
  { id: 'rusafa-1', governorate: 'بغداد - الرصافة', regionGroup: 'baghdad', name: 'مروان نصيف', phones: ['07707159305'] },
  { id: 'rusafa-2', governorate: 'بغداد - الرصافة', regionGroup: 'baghdad', name: 'علي صلاح', phones: ['07714396016'] },

  // الحلة
  { id: 'hilla-1', governorate: 'الحلة', regionGroup: 'south', name: 'سيد نسيم حسين', phones: ['07802021466'] },
  { id: 'hilla-2', governorate: 'الحلة', regionGroup: 'south', name: 'حيدر فاضل', phones: ['07749400091'] },

  // الديوانية - السماوة
  { id: 'diwaniyah-1', governorate: 'الديوانية - السماوة', regionGroup: 'south', name: 'محمد حمزة', phones: ['07807708878'] },

  // الكوت
  { id: 'kut-1', governorate: 'الكوت', regionGroup: 'south', name: 'علي فالح', phones: ['07737570324'] },

  // النجف
  { id: 'najaf-1', governorate: 'النجف', regionGroup: 'south', name: 'رضا احسان', phones: ['07813063715'] },

  // كربلاء
  { id: 'karbala-1', governorate: 'كربلاء', regionGroup: 'south', name: 'حيدر ناظم', phones: ['07751012729', '07731939080'] },

  // الأنبار
  { id: 'anbar-1', governorate: 'الأنبار', regionGroup: 'north', name: 'بكر الشاهر', phones: ['07822695717'] },

  // صلاح الدين
  { id: 'saladin-1', governorate: 'صلاح الدين', regionGroup: 'north', name: 'عبدالله ياسين', phones: ['07731582040'] },
];
