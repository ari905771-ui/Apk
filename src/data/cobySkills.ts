export type CobySkillId =
  | 'general'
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

export interface CobySkill {
  id: CobySkillId;
  label: string;
  alias: string;
  description: string;
  samplePrompt: string;
}

export const COBY_SKILLS: CobySkill[] = [
  {
    id: 'general',
    label: 'Umum',
    alias: 'coby',
    description: 'Bantuan umum, penulisan, dan pengelolaan workspace Web Aridop.',
    samplePrompt: 'Berikan 3 ide proyek portofolio untuk pengembang web.',
  },
  {
    id: 'python',
    label: 'Python',
    alias: 'py',
    description: 'Skrip Python, otomasi, analisis data, FastAPI, Django, dan struktur data.',
    samplePrompt: 'Buatkan fungsi Python untuk membaca file CSV dan menghitung rata-rata kolom nilai.',
  },
  {
    id: 'java',
    label: 'Java',
    alias: 'java',
    description: 'OOP Java, Spring Boot, Collections, multithreading, dan arsitektur bersih.',
    samplePrompt: 'Buatkan contoh class Java dengan Stream API untuk memfilter dan mengurutkan daftar objek.',
  },
  {
    id: 'javascript',
    label: 'JS / TS',
    alias: 'js',
    description: 'JavaScript modern, TypeScript, React, Node.js, dan Express.',
    samplePrompt: 'Buatkan contoh async/await TypeScript dengan penanganan error yang rapi.',
  },
  {
    id: 'sql',
    label: 'SQL',
    alias: 'sql',
    description: 'Perancangan skema tabel, JOIN, agregasi, indeks, dan optimasi query.',
    samplePrompt: 'Buatkan query SQL untuk menampilkan 5 produk terlaris beserta total pendapatannya.',
  },
  {
    id: 'go',
    label: 'Go',
    alias: 'go',
    description: 'REST API Go, goroutine, channel, struct, dan pengujian unit.',
    samplePrompt: 'Buatkan handler HTTP Go sederhana yang mengembalikan respons JSON terstruktur.',
  },
  {
    id: 'php',
    label: 'PHP',
    alias: 'php',
    description: 'PHP modern, Laravel, validasi input, dan PDO prepared statements.',
    samplePrompt: 'Buatkan contoh query PDO PHP yang aman menggunakan prepared statement.',
  },
  {
    id: 'cpp',
    label: 'C / C++',
    alias: 'cpp',
    description: 'Algoritma, struktur data, manajemen memori, dan STL C++.',
    samplePrompt: 'Buatkan implementasi binary search rapi menggunakan vector di C++.',
  },
  {
    id: 'web',
    label: 'HTML / CSS',
    alias: 'web',
    description: 'Layout responsif, Tailwind CSS, aksesibilitas, dan semantik HTML.',
    samplePrompt: 'Buatkan layout grid responsif 3 kolom dengan HTML dan Tailwind CSS.',
  },
  {
    id: 'mobile',
    label: 'Mobile',
    alias: 'mobile',
    description: 'Dasar pengembangan aplikasi mobile: arsitektur, navigasi, UI responsif, API, dan rilis.',
    samplePrompt: 'Jelaskan roadmap belajar pengembangan aplikasi mobile dari nol hingga rilis pertama.',
  },
  {
    id: 'kotlin',
    label: 'Kotlin',
    alias: 'kt',
    description: 'Kotlin modern, null safety, data class, coroutines, dan fondasi pemrograman Android.',
    samplePrompt: 'Buatkan contoh Kotlin menggunakan data class, filter, dan null safety yang rapi.',
  },
  {
    id: 'android',
    label: 'Android',
    alias: 'android',
    description: 'Pengembangan aplikasi Android dengan Jetpack Compose, ViewModel, dan REST API.',
    samplePrompt: 'Buatkan contoh layar daftar item sederhana dengan Jetpack Compose di Android.',
  },
  {
    id: 'ios',
    label: 'iOS / Swift',
    alias: 'swift',
    description: 'Dasar Swift modern, SwiftUI, pengelolaan state, dan struktur aplikasi iOS.',
    samplePrompt: 'Buatkan contoh tampilan daftar catatan sederhana menggunakan SwiftUI.',
  },
  {
    id: 'gamedev',
    label: 'Game & 3D',
    alias: 'game',
    description: 'Desain game 2D/3D, mekanika karakter & musuh, fisika, shader, Three.js, Godot, dan Unity.',
    samplePrompt: 'Rancang logika patroli musuh dan sistem skor untuk game arena 3D di Three.js.',
  },
  {
    id: 'debug',
    label: 'Debug',
    alias: 'debug',
    description: 'Analisis pesan error, pelacakan bug, dan solusi perbaikan langkah demi langkah.',
    samplePrompt: 'Bantu analisis penyebab TypeError: Cannot read properties of undefined.',
  },
  {
    id: 'review',
    label: 'Review',
    alias: 'review',
    description: 'Tinjauan kualitas kode, keterbacaan, performa, dan keamanan defensif.',
    samplePrompt: 'Tinjau potongan fungsi autentikasi agar lebih aman dan mudah dirawat.',
  },
];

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
  copilot: 'general',
  ai: 'general',
  debug: 'debug',
  fix: 'debug',
  review: 'review',
};
