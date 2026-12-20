import {
  BackgroundSettings,
  BlogPost,
  CatalogItem,
  Project,
  ThemeAccent,
  UserProfile,
} from '../types';

export const DEFAULT_PROFILE: UserProfile = {
  siteName: 'Web Aridop',
  name: "arie'x_x",
  profession: 'Penulis Konten & Pengembang Web',
  title: 'Junior Content Writer di Dicoding',
  bio: 'Menyusun dokumentasi teknis, modul belajar, dan artikel pengembangan web yang jernih serta mudah dipahami. Berpengalaman menerjemahkan konsep rekayasa perangkat lunak menjadi narasi praktis bagi komunitas developer Indonesia.',
  avatar: '/assets/aistudio/arie_avatar_7ff38d16.jpg',
  email: 'ari905771@gmail.com',
  location: 'Bandung, Indonesia',
  cvFileId: null,
  socials: {
    instagram: 'https://instagram.com/dicoding',
    facebook: 'https://facebook.com/dicoding',
    twitter: 'https://twitter.com/dicoding',
    telegram: 'https://t.me/dicoding',
  },
};

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'p1',
    title: 'Modul Belajar JavaScript & TypeScript Modern',
    category: 'Penulisan Teknis',
    year: '2026',
    description:
      'Kurikulum terstruktur yang membahas ES6+, sistem tipe statis, dan pola penulisan kode bersih untuk pengembangan perangkat lunak modern.',
    image: '/src/assets/images/project_js_ts_1797733230097.jpg',
    tags: ['JavaScript', 'TypeScript', 'Edukasi'],
    link: 'https://www.dicoding.com',
  },
  {
    id: 'p2',
    title: 'Panduan Arsitektur Cloud Modern',
    category: 'Artikel Mendalam',
    year: '2026',
    description:
      'Seri tulisan teknis yang menguraikan konsep komputasi awan, container, dan deployment modern menggunakan analogi sehari-hari yang mudah dicerna.',
    image: '/src/assets/images/project_cloud_arch_1797733230663.jpg',
    tags: ['Cloud', 'DevOps', 'Infrastruktur'],
    link: 'https://www.dicoding.com',
  },
  {
    id: 'p3',
    title: 'Buku Saku UX Writing & Microcopy Produk Digital',
    category: 'Panduan & E-Book',
    year: '2025',
    description:
      'Kumpulan prinsip penulisan antarmuka yang membantu tim produk meningkatkan kejelasan alur onboarding, pesan kesalahan, dan aksesibilitas.',
    image: '/src/assets/images/project_ux_writing_1797733229171.jpg',
    tags: ['UX Writing', 'Copywriting', 'Desain'],
    link: 'https://www.dicoding.com',
  },
];

export const DEFAULT_BLOGS: BlogPost[] = [
  {
    id: 'b1',
    title: 'Mengapa Struktur Cerita Penting dalam Dokumentasi Teknis',
    date: '18 Des 2026',
    readTime: '4 mnt baca',
    category: 'Penulisan Teknis',
    excerpt:
      'Pendekatan naratif dapat mengubah dokumentasi API yang kaku menjadi panduan belajar yang runtut dan menyenangkan diikuti.',
    content: `Dokumentasi teknis sering terasa kering karena langsung melempar daftar parameter tanpa konteks masalah yang sedang dihadapi pembaca.

Dengan memakai alur sederhana — mulai dari konteks masalah, langkah praktik yang teruji, hingga hasil yang langsung terlihat — pembaca dapat memahami alasan di balik setiap potongan kode.

Di dunia edukasi teknologi, kejelasan selalu lebih berharga daripada istilah yang terdengar rumit. Mulailah dari pertanyaan nyata yang paling sering diajukan oleh pengguna baru.`,
  },
  {
    id: 'b2',
    title: 'Lima Keterampilan Utama Penulis Konten di Era Otomasi',
    date: '10 Des 2026',
    readTime: '5 mnt baca',
    category: 'Karier & Teknologi',
    excerpt:
      'Ketika alat bantu menulis makin cepat, nilai utama seorang penulis terletak pada kurasi, verifikasi fakta, dan empati pembaca.',
    content: `Peran penulis teknis kini bergeser dari sekadar mengetik draf pertama menjadi perancang pengalaman belajar yang akurat dan tepercaya.

1. Verifikasi teknis dan pengujian langsung setiap contoh kode.
2. Kepekaan editorial untuk menjaga konsistensi gaya bahasa.
3. Empati terhadap tingkat pemahaman pembaca.
4. Kemampuan menyusun visual pendukung, diagram, dan ringkasan praktis.
5. Disiplin menyunting kalimat hingga padat tanpa kehilangan makna.`,
  },
  {
    id: 'b3',
    title: 'Membangun Kepercayaan Komunitas Lewat Artikel Konsisten',
    date: '28 Nov 2026',
    readTime: '6 mnt baca',
    category: 'Komunitas',
    excerpt:
      'Tutorial jujur, studi kasus nyata, dan dokumentasi proses kerja mampu menumbuhkan audiens yang aktif berdiskusi.',
    content: `Komunitas teknologi berkembang karena pengetahuan yang dibagikan secara terbuka dan mudah diakses.

Saat kita mendokumentasikan bukan hanya hasil akhir tetapi juga kendala yang ditemui saat membangun sebuah proyek, pembaca merasa ditemani dalam proses belajar. Itulah fondasi kepercayaan jangka panjang.`,
  },
];

export const THEME_MAP: Record<
  ThemeAccent,
  {
    label: string;
    swatch: string;
    button: string;
    text: string;
    ring: string;
    underline: string;
  }
> = {
  cobalt: {
    label: 'Cobalt',
    swatch: 'bg-blue-500',
    button: 'bg-blue-600 hover:bg-blue-500 text-white',
    text: 'text-blue-400',
    ring: 'focus-visible:ring-blue-500',
    underline: 'bg-blue-500',
  },
  emerald: {
    label: 'Emerald',
    swatch: 'bg-emerald-500',
    button: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    text: 'text-emerald-400',
    ring: 'focus-visible:ring-emerald-500',
    underline: 'bg-emerald-500',
  },
  amber: {
    label: 'Amber',
    swatch: 'bg-amber-500',
    button: 'bg-amber-500 hover:bg-amber-400 text-zinc-950',
    text: 'text-amber-400',
    ring: 'focus-visible:ring-amber-500',
    underline: 'bg-amber-500',
  },
  rose: {
    label: 'Rose',
    swatch: 'bg-rose-500',
    button: 'bg-rose-600 hover:bg-rose-500 text-white',
    text: 'text-rose-400',
    ring: 'focus-visible:ring-rose-500',
    underline: 'bg-rose-500',
  },
};

export const DEFAULT_BACKGROUND: BackgroundSettings = {
  mode: 'obsidian',
  earthSpeed: 0.45,
  opacity: 0.85,
  earthPhotoUrl: null,
  customPhotoUrl: null,
  photoRotateGlobe: true,
};

export const STORE_CATALOG: CatalogItem[] = [
  {
    id: 'cat-android',
    title: 'Paket Android Kotlin & Jetpack Compose',
    category: 'Mobile Development',
    price: 'Rp 150.000',
    summary:
      'Materi terstruktur, contoh source code siap pakai, dan panduan arsitektur aplikasi Android modern.',
    highlights: [
      'Fundamental pengembangan aplikasi mobile',
      'Kotlin OOP, Null Safety & Coroutines',
      'Komponen UI & state Jetpack Compose',
    ],
    skillId: 'android',
  },
  {
    id: 'cat-ios',
    title: 'Paket iOS Swift & SwiftUI',
    category: 'Mobile Development',
    price: 'Rp 150.000',
    summary:
      'Koleksi modul praktik Swift dan template antarmuka SwiftUI untuk membangun aplikasi iOS modern.',
    highlights: [
      'Struktur proyek & alur kerja Xcode',
      'Pemrograman Swift modern & safe typing',
      'Desain layout & navigasi SwiftUI',
    ],
    skillId: 'ios',
  },
  {
    id: 'cat-studio3d',
    title: 'Paket Studio Game 3D & Aset Blueprint',
    category: 'Game Development',
    price: 'Rp 250.000',
    summary:
      'Blueprint level JSON siap pakai, koleksi preset arena, dan panduan integrasi model FBX, XPS, serta GLB.',
    highlights: [
      'Template arena Cyber, Rimba & kustom',
      'Panduan impor FBX, XPS (.mesh.ascii/.xps) & GLB',
      'Referensi logika collision & third-person camera',
    ],
    skillId: 'gamedev',
  },
  {
    id: 'cat-docs',
    title: 'Bundle Modul & Dokumentasi Lengkap',
    category: 'Dokumentasi Teknis',
    price: 'Rp 200.000',
    summary:
      'Akses paket dokumen panduan penulisan teknis, arsitektur cloud, serta template proyek web.',
    highlights: [
      'Modul JavaScript & TypeScript produksi',
      'Panduan arsitektur Cloud & deployment',
      'Buku saku UX Writing & microcopy',
    ],
    skillId: 'web',
  },
];

