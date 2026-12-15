import type { FoundAccount, Lang, Profile, Reply } from './dhukriData';

export type BankInfo = {
  id: string;
  en: string;
  ar: string;
  initialEn: string;
  initialAr: string;
};

export const realBanks: BankInfo[] = [
  { id: 'nbk', en: 'National Bank of Kuwait', ar: 'بنك الكويت الوطني', initialEn: 'N', initialAr: 'ك' },
  { id: 'cbk', en: 'Commercial Bank of Kuwait', ar: 'البنك التجاري الكويتي', initialEn: 'C', initialAr: 'ت' },
  { id: 'gulf', en: 'Gulf Bank', ar: 'بنك الخليج', initialEn: 'G', initialAr: 'خ' },
  { id: 'abk', en: 'Al Ahli Bank of Kuwait', ar: 'البنك الأهلي الكويتي', initialEn: 'A', initialAr: 'أ' },
  { id: 'burgan', en: 'Burgan Bank', ar: 'بنك برقان', initialEn: 'B', initialAr: 'ب' },
  { id: 'kib', en: 'Kuwait International Bank', ar: 'بنك الكويت الدولي', initialEn: 'K', initialAr: 'د' },
  { id: 'kfh', en: 'Kuwait Finance House', ar: 'بيت التمويل الكويتي', initialEn: 'K', initialAr: 'ت' },
  { id: 'boubyan', en: 'Boubyan Bank', ar: 'بنك بوبيان', initialEn: 'B', initialAr: 'ب' },
  { id: 'warba', en: 'Warba Bank', ar: 'بنك وربة', initialEn: 'W', initialAr: 'و' },
  { id: 'ibk', en: 'The Industrial Bank of Kuwait', ar: 'بنك الكويت الصناعي', initialEn: 'I', initialAr: 'ص' },
  { id: 'bbk', en: 'Bank of Bahrain and Kuwait — Kuwait Branch', ar: 'بنك البحرين والكويت — فرع الكويت', initialEn: 'B', initialAr: 'ب' },
  { id: 'bnp', en: 'BNP Paribas — Kuwait Branch', ar: 'بي إن بي باريبا — فرع الكويت', initialEn: 'B', initialAr: 'ب' },
  { id: 'hsbc', en: 'HSBC Bank Middle East — Kuwait Branch', ar: 'إتش إس بي سي الشرق الأوسط — فرع الكويت', initialEn: 'H', initialAr: 'إ' },
  { id: 'fab', en: 'First Abu Dhabi Bank — Kuwait Branch', ar: 'بنك أبوظبي الأول — فرع الكويت', initialEn: 'F', initialAr: 'أ' },
  { id: 'citi', en: 'Citibank — Kuwait Branch', ar: 'سيتي بنك — فرع الكويت', initialEn: 'C', initialAr: 'س' },
  { id: 'qnb', en: 'Qatar National Bank — Kuwait Branch', ar: 'بنك قطر الوطني — فرع الكويت', initialEn: 'Q', initialAr: 'ق' },
  { id: 'doha', en: 'Doha Bank — Kuwait Branch', ar: 'بنك الدوحة — فرع الكويت', initialEn: 'D', initialAr: 'د' },
  { id: 'mashreq', en: 'Mashreq Bank — Kuwait Branch', ar: 'بنك المشرق — فرع الكويت', initialEn: 'M', initialAr: 'م' },
  { id: 'rajhi', en: 'Al Rajhi Bank — Kuwait Branch', ar: 'مصرف الراجحي — فرع الكويت', initialEn: 'R', initialAr: 'ر' },
  { id: 'icbc', en: 'Industrial and Commercial Bank of China — Kuwait Branch', ar: 'البنك الصناعي والتجاري الصيني — فرع الكويت', initialEn: 'I', initialAr: 'ص' },
];

export const demoBanks: BankInfo[] = [
  { id: 'demo-shira', en: 'Al-Shira Bank', ar: 'بنك الشراع', initialEn: 'S', initialAr: 'ش' },
  { id: 'demo-luulu', en: 'Pearl Bank', ar: 'بنك اللؤلؤ', initialEn: 'P', initialAr: 'ل' },
  { id: 'demo-nakhuda', en: 'Nakhuda Bank', ar: 'بنك النوخذة', initialEn: 'N', initialAr: 'ن' },
  { id: 'demo-boom', en: 'Al-Boom Bank', ar: 'بنك البوم', initialEn: 'B', initialAr: 'ب' },
  { id: 'demo-mahmal', en: 'Al-Mahmal Bank', ar: 'بنك المحمل', initialEn: 'M', initialAr: 'م' },
  { id: 'demo-dana', en: 'Al-Dana Bank', ar: 'بنك الدانة', initialEn: 'D', initialAr: 'د' },
  { id: 'demo-sanbouk', en: 'Al-Sanbouk Bank', ar: 'بنك السنبوك', initialEn: 'S', initialAr: 'س' },
  { id: 'demo-ghaws', en: 'Al-Ghaws Bank', ar: 'بنك الغوص', initialEn: 'G', initialAr: 'غ' },
  { id: 'demo-marjan', en: 'Al-Marjan Bank', ar: 'بنك المرجان', initialEn: 'M', initialAr: 'م' },
  { id: 'demo-hairat', en: 'Al-Hairat Bank', ar: 'بنك الهيرات', initialEn: 'H', initialAr: 'ه' },
  { id: 'demo-shuai', en: 'Al-Shuai Bank', ar: 'بنك الشوعي', initialEn: 'S', initialAr: 'ش' },
  { id: 'demo-jalboot', en: 'Al-Jalboot Bank', ar: 'بنك الجالبوت', initialEn: 'J', initialAr: 'ج' },
  { id: 'demo-betteel', en: 'Al-Betteel Bank', ar: 'بنك البتيل', initialEn: 'B', initialAr: 'ب' },
  { id: 'demo-nahham', en: 'Al-Nahham Bank', ar: 'بنك النهام', initialEn: 'N', initialAr: 'ن' },
  { id: 'demo-seeb', en: 'Al-Seeb Bank', ar: 'بنك السيب', initialEn: 'S', initialAr: 'س' },
  { id: 'demo-qimash', en: 'Al-Qimash Bank', ar: 'بنك القماش', initialEn: 'Q', initialAr: 'ق' },
  { id: 'demo-hussbah', en: 'Al-Hussbah Bank', ar: 'بنك الحصبة', initialEn: 'H', initialAr: 'ح' },
  { id: 'demo-bandar', en: 'Al-Bandar Bank', ar: 'بنك البندر', initialEn: 'B', initialAr: 'ب' },
  { id: 'demo-khor', en: 'Al-Khor Bank', ar: 'بنك الخور', initialEn: 'K', initialAr: 'خ' },
  { id: 'demo-marsa', en: 'Al-Marsa Bank', ar: 'بنك المرسى', initialEn: 'M', initialAr: 'م' },
];

export type DemoSeedInquiry = {
  id: string;
  bankId: string;
  sent: boolean;
  sentAt: string | null;
  reply: Reply;
};

export function createNouraDemoState(lang: Lang): {
  profile: Profile;
  inquiries: DemoSeedInquiry[];
  foundAccounts: FoundAccount[];
} {
  const profile: Profile = {
    name: lang === 'ar' ? 'نورة العبدالله' : 'Noura Al-Abdullah',
    email: 'noura@example.com',
    openedBy: 'father',
    sharesHint: 'unsure',
    yearFrom: '2003',
    yearTo: '2010',
    letterLanguage: lang,
  };

  // 12 tracked/sent out of 20: 2 found, 1 more, 1 none, 8 waiting; remaining 8 not_sent
  const statuses: Array<{ sent: boolean; reply: Reply; daysAgo: number | null }> = [
    { sent: true, reply: 'found', daysAgo: 9 },
    { sent: true, reply: 'found', daysAgo: 8 },
    { sent: true, reply: 'more', daysAgo: 7 },
    { sent: true, reply: 'none', daysAgo: 7 },
    { sent: true, reply: 'pending', daysAgo: 6 },
    { sent: true, reply: 'pending', daysAgo: 6 },
    { sent: true, reply: 'pending', daysAgo: 5 },
    { sent: true, reply: 'pending', daysAgo: 5 },
    { sent: true, reply: 'pending', daysAgo: 4 },
    { sent: true, reply: 'pending', daysAgo: 4 },
    { sent: true, reply: 'pending', daysAgo: 3 },
    { sent: true, reply: 'pending', daysAgo: 3 },
    { sent: false, reply: 'pending', daysAgo: null },
    { sent: false, reply: 'pending', daysAgo: null },
    { sent: false, reply: 'pending', daysAgo: null },
    { sent: false, reply: 'pending', daysAgo: null },
    { sent: false, reply: 'pending', daysAgo: null },
    { sent: false, reply: 'pending', daysAgo: null },
    { sent: false, reply: 'pending', daysAgo: null },
    { sent: false, reply: 'pending', daysAgo: null },
  ];

  const now = Date.now();
  const inquiries: DemoSeedInquiry[] = demoBanks.map((bank, idx) => {
    const spec = statuses[idx];
    return {
      id: `demo-req-${bank.id}`,
      bankId: bank.id,
      sent: spec.sent,
      sentAt: spec.daysAgo != null ? new Date(now - spec.daysAgo * 86400000).toISOString() : null,
      reply: spec.reply,
    };
  });

  const foundAccounts: FoundAccount[] = [
    {
      id: 'demo-found-1',
      bankRequestId: 'demo-req-demo-shira',
      accountType: lang === 'ar' ? 'حساب توفير للأطفال' : 'Children’s savings account',
      openedBy: 'father',
      yearOpened: '2004',
      accountStatus: 'dormant',
      balance: '1240.500',
      createdAt: new Date(now - 2 * 86400000).toISOString(),
    },
    {
      id: 'demo-found-2',
      bankRequestId: 'demo-req-demo-luulu',
      accountType: lang === 'ar' ? 'حساب توفير' : 'Savings account',
      openedBy: 'mother',
      yearOpened: '2009',
      accountStatus: 'dormant',
      balance: '312.000',
      createdAt: new Date(now - 1 * 86400000).toISOString(),
    },
  ];

  return { profile, inquiries, foundAccounts };
}
