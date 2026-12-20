export type CobySkillId =
  | 'general'
  | 'secdef'
  | 'python'
  | 'java'
  | 'javascript'
  | 'sql'
  | 'go'
  | 'php'
  | 'cpp'
  | 'web'
  | 'mobile'
  | 'kotlin'
  | 'android'
  | 'ios'
  | 'gamedev'
  | 'debug'
  | 'review';

export type PurchasableFeatureId = 'files' | 'gmail';
export type PurchasableItemId = CobySkillId | PurchasableFeatureId;

export const FREE_TRIAL_INITIAL_CREDITS = 200;
export const FREE_TRIAL_COST_PER_QUESTION = 90;
export const FULL_ACCESS_MONTHLY_PRICE = 'Rp 500.000 / bulan';
export const FULL_ACCESS_DURATION_DAYS = 30;

export interface CobySkill {
  id: CobySkillId;
  label: string;
  alias: string;
  description: string;
  samplePrompt: string;
  freeTrialOnly?: boolean;
  price?: string;
}

export const COBY_SKILLS: CobySkill[] = [
  {
    id: 'python',
    label: 'Python',
    alias: 'py',
    description:
      'Skill 1 (Uji Coba Gratis): skrip Python, otomasi & analisis data. Mode gratis 200 token (90 kredit/pertanyaan); beli untuk akses tanpa batas.',
    samplePrompt: 'Buatkan fungsi Python untuk membaca file CSV dan menghitung rata-rata kolom nilai.',
    freeTrialOnly: true,
    price: 'Rp 75.000',
  },
  {
    id: 'general',
    label: 'Umum',
    alias: 'coby',
    description: 'Bantuan umum, penulisan, dan pengelolaan workspace Web Aridop.',
    samplePrompt: 'Berikan 3 ide proyek portofolio untuk pengembang web.',
    price: 'Rp 50.000',
  },
  {
    id: 'secdef',
    label: 'Hecking & Keamanan',
    alias: 'heck',
    description:
      'Audit keamanan defensif, OWASP Top 10, hardening APK/Web, CTF & lab etis.',
    samplePrompt:
      'Jelaskan checklist OWASP untuk mengamankan API Express dan APK Android dari kebocoran token.',
    price: 'Rp 100.000',
  },
  {
    id: 'java',
    label: 'Java',
    alias: 'java',
    description: 'OOP Java, Spring Boot, Collections, multithreading, dan arsitektur bersih.',
    samplePrompt: 'Buatkan contoh class Java dengan Stream API untuk memfilter dan mengurutkan daftar objek.',
    price: 'Rp 75.000',
  },
  {
    id: 'javascript',
    label: 'JS / TS',
    alias: 'js',
    description: 'JavaScript modern, TypeScript, React, Node.js, dan Express.',
    samplePrompt: 'Buatkan contoh async/await TypeScript dengan penanganan error yang rapi.',
    price: 'Rp 75.000',
  },
  {
    id: 'sql',
    label: 'SQL',
    alias: 'sql',
    description: 'Perancangan skema tabel, JOIN, agregasi, indeks, dan optimasi query.',
    samplePrompt: 'Buatkan query SQL untuk menampilkan 5 produk terlaris beserta total pendapatannya.',
    price: 'Rp 75.000',
  },
  {
    id: 'go',
    label: 'Go',
    alias: 'go',
    description: 'REST API Go, goroutine, channel, struct, dan pengujian unit.',
    samplePrompt: 'Buatkan handler HTTP Go sederhana yang mengembalikan respons JSON terstruktur.',
    price: 'Rp 75.000',
  },
  {
    id: 'php',
    label: 'PHP',
    alias: 'php',
    description: 'PHP modern, Laravel, validasi input, dan PDO prepared statements.',
    samplePrompt: 'Buatkan contoh query PDO PHP yang aman menggunakan prepared statement.',
    price: 'Rp 75.000',
  },
  {
    id: 'cpp',
    label: 'C / C++',
    alias: 'cpp',
    description: 'Algoritma, struktur data, manajemen memori, dan STL C++.',
    samplePrompt: 'Buatkan implementasi binary search rapi menggunakan vector di C++.',
    price: 'Rp 75.000',
  },
  {
    id: 'web',
    label: 'HTML / CSS',
    alias: 'web',
    description: 'Layout responsif, Tailwind CSS, aksesibilitas, dan semantik HTML.',
    samplePrompt: 'Buatkan layout grid responsif 3 kolom dengan HTML dan Tailwind CSS.',
    price: 'Rp 100.000',
  },
  {
    id: 'mobile',
    label: 'Mobile',
    alias: 'mobile',
    description: 'Dasar pengembangan aplikasi mobile: arsitektur, navigasi, UI responsif, API, dan rilis.',
    samplePrompt: 'Jelaskan roadmap belajar pengembangan aplikasi mobile dari nol hingga rilis pertama.',
    price: 'Rp 100.000',
  },
  {
    id: 'kotlin',
    label: 'Kotlin',
    alias: 'kt',
    description: 'Kotlin modern, null safety, data class, coroutines, dan fondasi pemrograman Android.',
    samplePrompt: 'Buatkan contoh Kotlin menggunakan data class, filter, dan null safety yang rapi.',
    price: 'Rp 100.000',
  },
  {
    id: 'android',
    label: 'Android',
    alias: 'android',
    description: 'Pengembangan aplikasi Android dengan Jetpack Compose, ViewModel, dan REST API.',
    samplePrompt: 'Buatkan contoh layar daftar item sederhana dengan Jetpack Compose di Android.',
    price: 'Rp 150.000',
  },
  {
    id: 'ios',
    label: 'iOS / Swift',
    alias: 'swift',
    description: 'Dasar Swift modern, SwiftUI, pengelolaan state, dan struktur aplikasi iOS.',
    samplePrompt: 'Buatkan contoh tampilan daftar catatan sederhana menggunakan SwiftUI.',
    price: 'Rp 150.000',
  },
  {
    id: 'gamedev',
    label: 'Game & 3D',
    alias: 'game',
    description: 'Desain game 2D/3D, mekanika karakter & musuh, fisika, shader, Three.js, Godot, dan Unity.',
    samplePrompt: 'Rancang logika patroli musuh dan sistem skor untuk game arena 3D di Three.js.',
    price: 'Rp 250.000',
  },
  {
    id: 'debug',
    label: 'Debug',
    alias: 'debug',
    description: 'Analisis pesan error, pelacakan bug, dan solusi perbaikan langkah demi langkah.',
    samplePrompt: 'Bantu analisis penyebab TypeError: Cannot read properties of undefined.',
    price: 'Rp 50.000',
  },
  {
    id: 'review',
    label: 'Review',
    alias: 'review',
    description: 'Tinjauan kualitas kode, keterbacaan, performa, dan keamanan defensif.',
    samplePrompt: 'Tinjau potongan fungsi autentikasi agar lebih aman dan mudah dirawat.',
    price: 'Rp 50.000',
  },
];

// Free mode allows ONLY Skill 1 (Python) trial using the 200 initial credits (90/question).
export const FREE_USER_SKILLS = new Set<CobySkillId>(['python']);

export function isSkillUnlockedForUser(
  skillId: CobySkillId,
  isAdmin: boolean,
  purchasedItems: readonly PurchasableItemId[],
  hasFullAccess = false
): boolean {
  if (isAdmin || hasFullAccess) return true;
  if (FREE_USER_SKILLS.has(skillId)) return true;
  return purchasedItems.includes(skillId);
}

export function hasUnlimitedSkillAccess(
  skillId: CobySkillId,
  isAdmin: boolean,
  purchasedItems: readonly PurchasableItemId[],
  hasFullAccess = false
): boolean {
  if (isAdmin || hasFullAccess) return true;
  return purchasedItems.includes(skillId);
}

export function canAccessAppFeature(
  feature: 'studio' | 'files' | 'gmail',
  isAdmin: boolean,
  purchasedItems: readonly PurchasableItemId[],
  hasFullAccess = false
): boolean {
  if (isAdmin || hasFullAccess) return true;
  if (feature === 'studio') return purchasedItems.includes('gamedev');
  if (feature === 'files') return purchasedItems.includes('files');
  if (feature === 'gmail') return purchasedItems.includes('gmail');
  return false;
}

export function getPurchasableItemLabel(itemId: PurchasableItemId): string {
  if (itemId === 'files') return 'Upload & Berkas (File Vault)';
  if (itemId === 'gmail') return 'Integrasi Gmail Workspace';
  return COBY_SKILL_MAP[itemId]?.label ?? itemId;
}

export const COBY_SKILL_MAP: Record<CobySkillId, CobySkill> = COBY_SKILLS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CobySkillId, CobySkill>
);

export const COBY_ALIAS_MAP: Record<string, CobySkillId> = {
  umum: 'general',
  general: 'general',
  secdef: 'secdef',
  heck: 'secdef',
  hecking: 'secdef',
  hack: 'secdef',
  hacking: 'secdef',
  security: 'secdef',
  cyber: 'secdef',
  pentest: 'secdef',
  owasp: 'secdef',
  ctf: 'secdef',
  py: 'python',
  python: 'python',
  java: 'java',
  js: 'javascript',
  ts: 'javascript',
  javascript: 'javascript',
  typescript: 'javascript',
  node: 'javascript',
  react: 'javascript',
  sql: 'sql',
  db: 'sql',
  go: 'go',
  golang: 'go',
  php: 'php',
  laravel: 'php',
  c: 'cpp',
  cpp: 'cpp',
  'c++': 'cpp',
  web: 'web',
  html: 'web',
  css: 'web',
  tailwind: 'web',
  mobile: 'mobile',
  mob: 'mobile',
  kt: 'kotlin',
  kotlin: 'kotlin',
  android: 'android',
  compose: 'android',
  ios: 'ios',
  swift: 'ios',
  swiftui: 'ios',
  xcode: 'ios',
  game: 'gamedev',
  gamedev: 'gamedev',
  '3d': 'gamedev',
  three: 'gamedev',
  threejs: 'gamedev',
  unity: 'gamedev',
  godot: 'gamedev',
  unreal: 'gamedev',
  copilot: 'python',
  ai: 'python',
  debug: 'debug',
  fix: 'debug',
  review: 'review',
};
