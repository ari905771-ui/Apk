import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const app = express();
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});
app.use(express.json({ limit: '4mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'web-aridop', timestamp: Date.now() });
});

const PORT = 3000;
const OWNER_EMAIL = 'ari905771@gmail.com';

// Load projectId for stateless Firebase ID token verification (no IAM required)
let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const rawCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    firebaseProjectId = typeof rawCfg?.projectId === 'string' ? rawCfg.projectId : '';
  }
} catch (err) {
  console.error('Failed to read firebase-applet-config.json:', err);
}

const adminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

const adminAuth = adminApp ? getAuth(adminApp) : null;

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const ALLOWED_TYPES = new Set(['bio', 'blog', 'project', 'terminal']);

const SKILL_INSTRUCTIONS: Record<string, string> = {
  general:
    'Fokus sebagai asisten Coby serbaguna untuk workspace Web Aridop: membantu penulisan, pengelolaan konten portofolio, merangkum berkas, pengembangan web/mobile, serta perancangan game 3D (karakter, musuh, level, fisika) di Studio Game 3D.',
  secdef:
    'Aktifkan skill Keamanan Siber & Audit Defensif (Hecking Etis / CTF / OWASP): bantu pengerasan keamanan aplikasi web & Android APK, audit kode defensif, pencegahan SQLi/XSS/IDOR, analisis header keamanan, serta latihan CTF di lab milik sendiri. Tolak tegas permintaan peretasan, eksploitasi, atau serangan ke sistem/akun/situs pihak lain.',
  python:
    'Aktifkan skill Python ahli: tulis kode Python 3 modern yang bersih (PEP 8, type hints), jelaskan singkat cara menjalankan, dan tangani edge case. Sertakan contoh output bila relevan.',
  java:
    'Aktifkan skill Java ahli: tulis kode Java modern (Java 17/21, OOP bersih, Stream API, Spring Boot bila relevan), sertakan struktur class yang jelas dan praktik terbaik.',
  javascript:
    'Aktifkan skill JavaScript / TypeScript ahli: gunakan ES2022+, TypeScript ketat, pola React/Node.js modern, dan penanganan async/error yang rapi.',
  sql:
    'Aktifkan skill SQL ahli: tulis query yang jelas dan aman (parameterized), jelaskan indeks atau performa bila relevan, dan dukung PostgreSQL/MySQL.',
  go:
    'Aktifkan skill Go ahli: tulis kode Go idiomatis dengan error handling eksplisit, struct rapi, dan contoh penggunaan yang ringkas.',
  php:
    'Aktifkan skill PHP ahli: gunakan PHP 8 modern, PDO prepared statements, validasi input ketat, atau pola Laravel yang bersih.',
  cpp:
    'Aktifkan skill C / C++ ahli: gunakan C++17/20 modern, STL aman, hindari kebocoran memori, dan jelaskan kompleksitas algoritma secara singkat.',
  web:
    'Aktifkan skill HTML / CSS ahli: buat markup semantik, aksesibel, dan responsif dengan Tailwind CSS modern.',
  mobile:
    'Aktifkan skill Dasar Pengembangan Aplikasi Mobile: jelaskan konsep arsitektur mobile, UX layar kecil, konsumsi API, penyimpanan lokal, dan tahapan rilis aplikasi secara terstruktur.',
  kotlin:
    'Aktifkan skill Kotlin ahli: tulis kode Kotlin modern yang idiomatis (val/var, null safety, data class, extension functions, coroutines) dengan contoh yang mudah dijalankan.',
  android:
    'Aktifkan skill Android Developer: gunakan Kotlin dengan Jetpack Compose, Material 3, ViewModel, StateFlow, dan praktik arsitektur yang bersih.',
  ios:
    'Aktifkan skill iOS Developer & Swift: gunakan Swift modern dan SwiftUI dengan struktur state yang bersih, komponen modular, dan penjelasan ringkas.',
  gamedev:
    'Aktifkan skill Game Development & 3D ahli: bantu perancangan game 2D/3D lengkap (karakter, animasi, AI musuh, fisika, collision, shader, level design, optimasi performa, Three.js/WebGL, Godot GDScript, Unity C#, atau Unreal C++) yang selaras dengan Studio Game 3D di Web Aridop.',
  debug:
    'Aktifkan skill Debugging ahli: temukan akar penyebab masalah dari kode/pesan error, tunjukkan baris yang bermasalah, lalu berikan versi perbaikan yang bersih.',
  review:
    'Aktifkan skill Code Review & Keamanan Defensif ahli: tinjau kualitas kode, keterbacaan, performa, serta berikan saran perbaikan keamanan defensif yang konkret.',
};

interface VerifiedUserInfo {
  uid: string;
  email: string;
  isOwner: boolean;
}

async function verifySignedInUser(
  req: express.Request,
  res: express.Response
): Promise<VerifiedUserInfo | null> {
  if (!adminAuth) {
    res.status(500).json({ error: 'Konfigurasi autentikasi server belum siap.' });
    return null;
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Silakan masuk dengan akun Google terlebih dahulu untuk memakai Coby.',
    });
    return null;
  }

  const idToken = header.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Token autentikasi kosong.' });
    return null;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = (decoded.email ?? '').toLowerCase();
    if (decoded.email_verified !== true) {
      res.status(403).json({
        error: 'Email akun Anda belum terverifikasi. Verifikasi email terlebih dahulu.',
      });
      return null;
    }
    return {
      uid: decoded.uid,
      email,
      isOwner: email === OWNER_EMAIL.toLowerCase(),
    };
  } catch {
    res.status(401).json({
      error: 'Sesi masuk tidak valid atau kedaluwarsa. Silakan masuk ulang.',
    });
    return null;
  }
}

const FREE_TEXT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-helium',
] as const;

interface CopilotTurn {
  role: 'user' | 'assistant';
  text: string;
}

function getErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as { status?: number; code?: number; statusCode?: number };
  return err.status ?? err.statusCode ?? (typeof err.code === 'number' ? err.code : undefined);
}

function isRateLimitError(error: unknown): boolean {
  const status = getErrorStatus(error);
  if (status === 429) return true;
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return /429|rate limit|resource_exhausted|quota/i.test(msg);
}

function isTransientError(error: unknown): boolean {
  const status = getErrorStatus(error);
  if (status === 503 || status === 504) return true;
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return /503|504|overloaded|unavailable/i.test(msg);
}

function buildConversationInput(prompt: string, history: CopilotTurn[]): string {
  if (history.length === 0) return prompt;
  const transcript = history
    .map((turn) => `${turn.role === 'user' ? 'Pengguna' : 'Copilot'}:\n${turn.text}`)
    .join('\n\n---\n\n');
  return `Riwayat percakapan sebelumnya:\n${transcript}\n\n---\n\nPermintaan terbaru:\n${prompt}`;
}

async function generateWithFallback(
  input: string,
  systemInstruction: string
): Promise<string> {
  let lastError: unknown;

  for (const model of FREE_TEXT_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const interaction = await ai!.interactions.create({
          model,
          input,
          system_instruction: systemInstruction,
          store: false,
        });
        return interaction.output_text?.trim() ?? '';
      } catch (err) {
        lastError = err;
        const status = getErrorStatus(err);
        if (isRateLimitError(err) || status === 404) {
          console.warn(
            `Gemini fallback triggered on ${model} (status ${status ?? 'rate-limit'}); trying next model.`
          );
          break;
        }
        if (isTransientError(err) && attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 650));
          continue;
        }
        throw err;
      }
    }
  }

  throw lastError;
}

app.post(['/api/ai/generate', '/api/ai/generate/', '/api/coby'], async (req, res) => {
  const verifiedUser = await verifySignedInUser(req, res);
  if (!verifiedUser) return;

  try {
    const rawPrompt = req.body?.prompt;
    const rawType = typeof req.body?.type === 'string' ? req.body.type : 'terminal';
    const rawSkill = typeof req.body?.skill === 'string' ? req.body.skill.toLowerCase() : 'general';
    const rawContext = typeof req.body?.context === 'string' ? req.body.context : '';
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];

    const type = ALLOWED_TYPES.has(rawType) ? rawType : 'terminal';
    if (type !== 'terminal' && !verifiedUser.isOwner) {
      return res.status(403).json({
        error: 'Hanya akun admin yang dapat mengubah draf profil atau blog situs.',
      });
    }

    if (typeof rawPrompt !== 'string' || !rawPrompt.trim()) {
      return res.status(400).json({ error: 'Prompt wajib diisi.' });
    }

    const prompt = rawPrompt.trim().slice(0, 32000);
    const context = rawContext.trim().slice(0, 32000);
    const history: CopilotTurn[] = (rawHistory as unknown[])
      .filter(
        (item): item is { role: unknown; text: unknown } =>
          Boolean(item) && typeof item === 'object'
      )
      .slice(-12)
      .map(
        (item): CopilotTurn => ({
          role: item.role === 'assistant' ? 'assistant' : 'user',
          text: typeof item.text === 'string' ? item.text.trim().slice(0, 8000) : '',
        })
      )
      .filter((item: CopilotTurn) => item.text.length > 0);

    const skillGuide = SKILL_INSTRUCTIONS[rawSkill] ?? SKILL_INSTRUCTIONS.general;

    if (!ai) {
      return res.status(500).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi pada server.',
      });
    }

    let systemInstruction = `Anda adalah Coby Copilot, asisten AI coding, keamanan defensif, dan workspace Web Aridop (aktif untuk ${verifiedUser.email}). Anda mendukung penuh penulisan kode lengkap, arsitektur aplikasi, build Android (Android 10 hingga 17+ / API 29-37), pengembangan game 3D (Three.js, Unity, Godot), debugging, serta keamanan defensif/CTF etis. Jawab dalam Bahasa Indonesia yang jelas, lengkap, dan langsung siap dipakai. ${skillGuide} Tolak permintaan yang berkaitan dengan peretasan, eksploitasi, atau akses tidak sah ke sistem atau situs web lain.`;

    if (type === 'bio') {
      systemInstruction =
        'Anda adalah Coby, penulis profil profesional. Tulis bio singkat dalam Bahasa Indonesia (maksimal 3 kalimat) yang jernih, natural, dan siap dipakai di halaman portofolio tanpa simbol markdown.';
    } else if (type === 'blog') {
      systemInstruction =
        'Anda adalah Coby, editor dan penulis konten teknologi. Tulis draf artikel blog yang runtut, informatif, dan mudah dibaca dalam Bahasa Indonesia tanpa simbol markdown berlebihan.';
    } else if (type === 'project') {
      systemInstruction =
        'Anda adalah Coby, penulis teknis. Tulis deskripsi proyek singkat dan padat (2-3 kalimat) yang menonjolkan tujuan dan manfaat proyek dalam Bahasa Indonesia.';
    }

    const combinedPrompt = context
      ? `Konteks workspace saat ini:\n${context}\n\nPermintaan pengguna:\n${prompt}`
      : prompt;
    const input = buildConversationInput(combinedPrompt, history);

    const result = await generateWithFallback(input, systemInstruction);
    if (!result) {
      return res.status(502).json({ error: 'Tidak ada teks balasan dari Coby.' });
    }

    res.json({ result });
  } catch (error: unknown) {
    console.error('Gemini API Error:', error);
    if (isRateLimitError(error)) {
      return res.status(429).json({
        error:
          'Batas penggunaan harian API Gemini (Free Tier) telah tercapai. Silakan coba lagi nanti atau pilih API key berbayar di menu Settings > Secrets.',
      });
    }
    const status = getErrorStatus(error);
    const message =
      error instanceof Error ? error.message : 'Gagal memproses permintaan Coby.';
    if (status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
      return res.status(403).json({
        error:
          'API key Gemini tidak valid atau ditolak. Periksa API key Anda di menu Settings > Secrets.',
      });
    }
    res.status(500).json({ error: message || 'Gagal memproses permintaan Coby.' });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
