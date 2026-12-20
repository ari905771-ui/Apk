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
    instagram: 'https://www.instagram.com/rvlsiari?dmpr=MTEyNTY2NGxudDJ3dw==',
    telegram: 'https://t.me/Ari1927Ahoy',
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
    id: 'cat-python',
    title: 'Skill Python Tanpa Batas',
    category: 'Skill Coby #1',
    price: 'Rp 75.000',
    summary:
      'Buka akses penuh skill Python tanpa potongan 90 kredit per pertanyaan (bebas batas 200 token uji coba).',
    highlights: [
      'Akses Python AI tanpa potong kredit',
      'Skrip otomasi, data CSV & backend FastAPI/Django',
      'Khusus membuka item Python saja',
    ],
    skillId: 'python',
  },
  {
    id: 'cat-studio3d',
    title: 'Paket Studio Game 3D & Aset Blueprint',
    category: 'Game Development',
    price: 'Rp 250.000',
    summary:
      'Buka fitur Studio Game 3D beserta skill Coby Game & 3D, preset arena, serta impor model FBX, XPS & GLB.',
    highlights: [
      'Membuka tab Studio 3D & editor level',
      'Membuka skill Coby Game & 3D',
      'Panduan impor FBX, XPS (.mesh.ascii/.xps) & GLB',
    ],
    skillId: 'gamedev',
  },
  {
    id: 'cat-files',
    title: 'Paket Upload & File Vault',
    category: 'Manajemen Berkas',
    price: 'Rp 100.000',
    summary:
      'Buka fitur Upload & Berkas untuk mengunggah dokumen, PDF, gambar, serta memasang CV di portofolio.',
    highlights: [
      'Membuka penuh tab Berkas (File Vault)',
      'Analisis dokumen & pratinjau file instan',
      'Khusus membuka item Berkas saja',
    ],
    skillId: 'files',
  },
  {
    id: 'cat-gmail',
    title: 'Paket Integrasi Gmail Workspace',
    category: 'Produktivitas Email',
    price: 'Rp 125.000',
    summary:
      'Buka tab Gmail di Web Aridop & APK untuk membaca, mencari, membalas, serta mengirim email langsung.',
    highlights: [
      'Membuka penuh tab Gmail Workspace',
      'Baca, cari, balas & kirim email terkonfirmasi',
      'Khusus membuka item Gmail saja',
    ],
    skillId: 'gmail',
  },
  {
    id: 'cat-secdef',
    title: 'Skill Hecking Defensif & Keamanan',
    category: 'Cybersecurity',
    price: 'Rp 100.000',
    summary:
      'Audit OWASP Top 10, pengerasan keamanan API & Android APK, serta simulasi CTF defensif.',
    highlights: [
      'Membuka skill Hecking & Keamanan di Coby',
      'Checklist audit keamanan Web & APK Android',
      'Khusus membuka item Hecking Defensif saja',
    ],
    skillId: 'secdef',
  },
  {
    id: 'cat-android',
    title: 'Paket Android Kotlin & Jetpack Compose',
    category: 'Mobile Development',
    price: 'Rp 150.000',
    summary:
      'Buka skill Android & contoh arsitektur Jetpack Compose, ViewModel, dan REST API modern.',
    highlights: [
      'Membuka skill Android Developer di Coby',
      'Komponen UI & state Jetpack Compose',
      'Target Android 10 hingga 17+ (API 29-37)',
    ],
    skillId: 'android',
  },
  {
    id: 'cat-ios',
    title: 'Paket iOS Swift & SwiftUI',
    category: 'Mobile Development',
    price: 'Rp 150.000',
    summary:
      'Buka skill iOS / Swift beserta koleksi modul praktik Swift dan template antarmuka SwiftUI.',
    highlights: [
      'Membuka skill iOS / Swift di Coby',
      'Pemrograman Swift modern & safe typing',
      'Desain layout & navigasi SwiftUI',
    ],
    skillId: 'ios',
  },
  {
    id: 'cat-docs',
    title: 'Paket HTML, CSS & Web Modern',
    category: 'Web Development',
    price: 'Rp 100.000',
    summary:
      'Buka skill HTML / CSS untuk menyusun layout responsif, Tailwind CSS, dan semantik web produksi.',
    highlights: [
      'Membuka skill HTML / CSS di Coby',
      'Pattern layout responsif & aksesibilitas',
      'Khusus membuka item HTML / CSS saja',
    ],
    skillId: 'web',
  },
];

