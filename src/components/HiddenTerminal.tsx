import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import {
  Bookmark,
  Check,
  Copy,
  Lock,
  LogOut,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BlogPost,
  ContactMessage,
  Project,
  TabId,
  ThemeAccent,
  UploadedFile,
  UserProfile,
} from '../types';
import { estimateStorageBytes, formatBytes } from '../utils/storage';
import {
  COBY_ALIAS_MAP,
  COBY_SKILL_MAP,
  COBY_SKILLS,
  CobySkillId,
} from '../data/cobySkills';
import {
  OWNER_EMAIL,
  SavedCobySnippet,
  deleteCobySnippet,
  isVerifiedOwner,
  listCobySnippetsPage,
  saveCobySnippet,
} from '../lib/firebase';
import { safeJsonFetch } from '../lib/api';
import { OwnerLoginForm } from './OwnerLoginForm';

type SnippetFilter = 'all' | CobySkillId;

interface SnippetCacheEntry {
  items: SavedCobySnippet[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
  loaded: boolean;
}

interface TerminalLine {
  id: number;
  kind: 'input' | 'output' | 'ai' | 'error';
  text: string;
  skill?: CobySkillId;
  prompt?: string;
}

interface HiddenTerminalProps {
  open: boolean;
  onClose: () => void;
  initialSkill?: CobySkillId;
  user: User | null;
  authReady: boolean;
  isOwner: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  profile: UserProfile;
  projects: Project[];
  blogs: BlogPost[];
  files: UploadedFile[];
  messages: ContactMessage[];
  theme: ThemeAccent;
  onNavigate: (tab: TabId) => void;
  onChangeTheme: (theme: ThemeAccent) => void;
  onExportBackup: () => void;
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

const VALID_TABS: Record<string, TabId> = {
  tentang: 'about',
  about: 'about',
  portofolio: 'portfolio',
  portfolio: 'portfolio',
  blog: 'blog',
  studio: 'studio',
  game: 'studio',
  '3d': 'studio',
  berkas: 'files',
  files: 'files',
  upload: 'files',
  kontak: 'contact',
  contact: 'contact',
};

const VALID_THEMES: ThemeAccent[] = ['cobalt', 'emerald', 'amber', 'rose'];

export function HiddenTerminal({
  open,
  onClose,
  initialSkill,
  user,
  authReady,
  isOwner,
  onSignIn,
  onSignOut,
  profile,
  projects,
  blogs,
  files,
  messages,
  theme,
  onNavigate,
  onChangeTheme,
  onExportBackup,
  onNotify,
}: HiddenTerminalProps) {
  const [activeSkill, setActiveSkill] = useState<CobySkillId>('python');
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 1,
      kind: 'output',
      text: `${profile.siteName} Terminal — Coby siap membantu dengan skill Python, Java, JS/TS, SQL, Go, PHP, C++, HTML/CSS, Mobile, Kotlin, Android, iOS/Swift, Game & 3D, Debug, dan Review. Ketik "help" untuk daftar perintah.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const [showSnippets, setShowSnippets] = useState(false);
  const [snippetFilter, setSnippetFilter] = useState<SnippetFilter>('all');
  const [snippets, setSnippets] = useState<SavedCobySnippet[]>([]);
  const [snippetHasMore, setSnippetHasMore] = useState(false);
  const [loadingSnippets, setLoadingSnippets] = useState(false);
  const [loadingMoreSnippets, setLoadingMoreSnippets] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const snippetCacheRef = useRef<Partial<Record<SnippetFilter, SnippetCacheEntry>>>({});
  const nextId = useRef(2);

  useEffect(() => {
    snippetCacheRef.current = {};
    setSnippets([]);
    setSnippetHasMore(false);
    setSnippetFilter('all');
  }, [user?.uid]);

  useEffect(() => {
    if (open && initialSkill) {
      setActiveSkill(initialSkill);
      setShowSnippets(false);
    }
  }, [open, initialSkill]);

  useEffect(() => {
    if (open && isOwner && !showSnippets) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open, isOwner, showSnippets]);

  useEffect(() => {
    if (scrollRef.current && !showSnippets) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines, busy, open, showSnippets]);

  const loadSnippets = async (options?: {
    reset?: boolean;
    filter?: SnippetFilter;
    force?: boolean;
  }) => {
    if (!user || !isOwner) return;
    const reset = options?.reset ?? true;
    const targetFilter = options?.filter ?? snippetFilter;
    const force = options?.force ?? false;
    const cached = snippetCacheRef.current[targetFilter];

    if (reset) {
      if (!force && cached?.loaded) {
        setSnippets(cached.items);
        setSnippetHasMore(cached.hasMore);
        return;
      }
      setLoadingSnippets(true);
      try {
        const page = await listCobySnippetsPage(user, {
          skillFilter: targetFilter,
          cursor: null,
        });
        snippetCacheRef.current[targetFilter] = {
          items: page.items,
          lastDoc: page.lastDoc,
          hasMore: page.hasMore,
          loaded: true,
        };
        setSnippets(page.items);
        setSnippetHasMore(page.hasMore);
      } catch {
        onNotify('Gagal memuat snippet tersimpan.', 'error');
      } finally {
        setLoadingSnippets(false);
      }
      return;
    }

    if (!cached?.hasMore || !cached.lastDoc || loadingMoreSnippets) return;
    setLoadingMoreSnippets(true);
    try {
      const page = await listCobySnippetsPage(user, {
        skillFilter: targetFilter,
        cursor: cached.lastDoc,
      });
      const existingIds = new Set(cached.items.map((item) => item.id));
      const merged = [
        ...cached.items,
        ...page.items.filter((item) => !existingIds.has(item.id)),
      ];
      snippetCacheRef.current[targetFilter] = {
        items: merged,
        lastDoc: page.lastDoc ?? cached.lastDoc,
        hasMore: page.hasMore,
        loaded: true,
      };
      setSnippets(merged);
      setSnippetHasMore(page.hasMore);
    } catch {
      onNotify('Gagal memuat halaman snippet berikutnya.', 'error');
    } finally {
      setLoadingMoreSnippets(false);
    }
  };

  useEffect(() => {
    if (open && isOwner && showSnippets) {
      void loadSnippets({ reset: true, filter: snippetFilter });
    }
  }, [open, isOwner, showSnippets, snippetFilter, user?.uid]);

  if (!open) return null;

  const pushLines = (entries: Omit<TerminalLine, 'id'>[]) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((entry) => ({ ...entry, id: nextId.current++ })),
    ]);
  };

  const buildWorkspaceContext = (targetFile?: UploadedFile) => {
    const fileNames = files.map((f) => `${f.name} (${f.kind}, ${formatBytes(f.size)})`);
    const parts = [
      `Nama website: ${profile.siteName}`,
      `Profil: ${profile.name} — ${profile.title} (${profile.location})`,
      `Proyek (${projects.length}): ${projects.map((p) => p.title).join('; ') || 'belum ada'}`,
      `Artikel (${blogs.length}): ${blogs.map((b) => b.title).join('; ') || 'belum ada'}`,
      `Berkas (${files.length}): ${fileNames.join('; ') || 'belum ada'}`,
      `Pesan kontak masuk: ${messages.length}`,
    ];

    if (targetFile?.textPreview) {
      parts.push(`Isi berkas "${targetFile.name}":\n${targetFile.textPreview.slice(0, 12000)}`);
    }

    return parts.join('\n');
  };

  const askCoby = async (
    question: string,
    skill: CobySkillId,
    targetFile?: UploadedFile
  ) => {
    const cleaned = question.trim();
    if (!cleaned || !user || !isOwner) return;
    setBusy(true);
    try {
      const idToken = await user.getIdToken();
      const history = lines
        .filter((l) => l.kind === 'input' || l.kind === 'ai')
        .slice(-10)
        .map((l) => ({
          role: l.kind === 'ai' ? 'assistant' : 'user',
          text: l.kind === 'input' ? l.text.replace(/^\$\s*/, '') : l.text,
        }));

      const { ok, data } = await safeJsonFetch<{ result?: string; error?: string }>(
        '/api/ai/generate',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            prompt: cleaned,
            type: 'terminal',
            skill,
            context: buildWorkspaceContext(targetFile),
            history,
          }),
        }
      );
      if (!ok || data.error) {
        pushLines([
          {
            kind: 'error',
            text: `Coby error: ${data.error || 'Gagal mendapatkan jawaban.'}`,
          },
        ]);
      } else {
        pushLines([
          {
            kind: 'ai',
            skill,
            prompt: cleaned,
            text: String(data.result).trim(),
          },
        ]);
      }
    } catch {
      pushLines([
        {
          kind: 'error',
          text: 'Tidak dapat menghubungi Coby di server. Periksa koneksi lalu coba lagi.',
        },
      ]);
    } finally {
      setBusy(false);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  };

  const handleCopy = async (line: TerminalLine) => {
    try {
      await navigator.clipboard.writeText(line.text);
      setCopiedId(line.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onNotify('Tidak dapat menyalin teks.', 'error');
    }
  };

  const handleSaveLine = async (line: TerminalLine) => {
    if (!user || !isOwner || !line.prompt) return;
    setSavingId(line.id);
    try {
      const saved = await saveCobySnippet(user, {
        skill: line.skill ?? activeSkill,
        title: line.prompt.slice(0, 80),
        prompt: line.prompt,
        output: line.text,
      });

      const cacheKeysToUpdate: SnippetFilter[] = ['all', saved.skill];
      for (const key of cacheKeysToUpdate) {
        const entry = snippetCacheRef.current[key];
        if (entry?.loaded) {
          snippetCacheRef.current[key] = {
            ...entry,
            items: [saved, ...entry.items.filter((item) => item.id !== saved.id)],
          };
        }
      }

      if (snippetFilter === 'all' || snippetFilter === saved.skill) {
        setSnippets((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
      }

      onNotify('Snippet tersimpan khusus di akun Anda.');
    } catch {
      onNotify('Gagal menyimpan snippet ke cloud.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteSnippet = async (id: string) => {
    if (!user || !isOwner) return;
    try {
      await deleteCobySnippet(user, id);
      const cache = snippetCacheRef.current;
      (Object.keys(cache) as SnippetFilter[]).forEach((key) => {
        const entry = cache[key];
        if (entry) {
          cache[key] = {
            ...entry,
            items: entry.items.filter((item) => item.id !== id),
          };
        }
      });
      setSnippets((prev) => prev.filter((item) => item.id !== id));
      onNotify('Snippet dihapus.');
    } catch {
      onNotify('Gagal menghapus snippet.', 'error');
    }
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || busy || !isOwner) return;

    setShowSnippets(false);
    setHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIndex(-1);

    const [cmdRaw, ...args] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const argText = args.join(' ');

    pushLines([{ kind: 'input', text: `$ ${trimmed}` }]);

    // Direct skill shortcut commands: py <tanya>, java <tanya>, copilot <tanya>, etc.
    const shortcutSkill = COBY_ALIAS_MAP[cmd];
    if (shortcutSkill && cmd !== 'umum' && cmd !== 'general' && argText) {
      const effectiveSkill = cmd === 'copilot' || cmd === 'ai' ? activeSkill : shortcutSkill;
      setActiveSkill(effectiveSkill);
      void askCoby(argText, effectiveSkill);
      return;
    }

    switch (cmd) {
      case 'help':
        pushLines([
          {
            kind: 'output',
            text: [
              'Coby Copilot Gratis (multi-turn, khusus akun pemilik):',
              '  copilot <tugas>        Tanya Coby Copilot langsung dengan riwayat chat aktif',
              '  skills                 Daftar seluruh skill bahasa & engineering Coby',
              '  skill <nama>           Ganti skill aktif (python|java|js|sql|go|php|cpp|web|mobile|kt|android|ios|game|debug|review|umum)',
              '  py <tugas>             Tanya Coby dengan skill Python',
              '  java <tugas>           Tanya Coby dengan skill Java',
              '  js <tugas>             Tanya Coby dengan skill JavaScript / TypeScript',
              '  sql <tugas>            Tanya Coby dengan skill SQL',
              '  mobile|kt|android|ios  Skill pengembangan aplikasi mobile (Android 10 - 17+, Kotlin, Swift)',
              '  game <tugas>           Skill Game & 3D (karakter, musuh/AI, fisika, Three.js, Unity, Godot)',
              '  go|php|cpp|web <tugas> Shortcut skill lainnya',
              '  debug|review <kode>    Bantu lacak bug atau tinjau kualitas kode',
              '  snippets               Lihat snippet yang tersimpan di cloud akun Anda',
              '',
              'Perintah workspace:',
              '  status                 Ringkasan workspace & penyimpanan',
              '  ls | files             Daftar berkas unggahan',
              '  cat <nama-berkas>      Lihat pratinjau berkas teks',
              '  ask <berkas> <tanya>   Minta Coby menganalisis isi berkas',
              '  profile | projects | blogs | messages',
              '  open <menu>            Buka halaman (tentang|portofolio|blog|studio|berkas|kontak)',
              '  theme <warna>          Ubah aksen (cobalt|emerald|amber|rose)',
              '  export                 Unduh backup JSON',
              '  clear | logout | exit',
            ].join('\n'),
          },
        ]);
        break;

      case 'skills':
        pushLines([
          {
            kind: 'output',
            text: COBY_SKILLS.map(
              (s) =>
                `${s.id === activeSkill ? '*' : ' '} ${s.alias.padEnd(7)} ${s.label.padEnd(
                  10
                )} — ${s.description}`
            ).join('\n'),
          },
        ]);
        break;

      case 'skill': {
        const mapped = COBY_ALIAS_MAP[argText.toLowerCase()];
        if (!mapped) {
          pushLines([
            {
              kind: 'error',
              text: 'Skill tidak dikenal. Gunakan: python, java, js, sql, go, php, cpp, web, mobile, kt, android, ios, game, debug, review, umum',
            },
          ]);
          break;
        }
        setActiveSkill(mapped);
        pushLines([
          {
            kind: 'output',
            text: `Skill aktif diubah ke ${COBY_SKILL_MAP[mapped].label}. Contoh: ${COBY_SKILL_MAP[mapped].samplePrompt}`,
          },
        ]);
        break;
      }

      case 'snippets':
        setShowSnippets(true);
        break;

      case 'status': {
        const bytes = estimateStorageBytes();
        const cv = files.find((f) => f.id === profile.cvFileId);
        pushLines([
          {
            kind: 'output',
            text: [
              `Website       : ${profile.siteName}`,
              `Pemilik       : ${user?.email ?? OWNER_EMAIL}`,
              `Skill Aktif   : ${COBY_SKILL_MAP[activeSkill].label}`,
              `Tema Aksen    : ${theme}`,
              `Proyek        : ${projects.length}`,
              `Artikel       : ${blogs.length}`,
              `Berkas        : ${files.length}`,
              `CV Utama      : ${cv ? cv.name : '(belum dipilih)'}`,
              `Pesan Masuk   : ${messages.length}`,
              `Penyimpanan   : ${formatBytes(bytes)}`,
            ].join('\n'),
          },
        ]);
        break;
      }

      case 'ls':
      case 'files':
        if (files.length === 0) {
          pushLines([{ kind: 'output', text: '(tidak ada berkas di vault)' }]);
        } else {
          pushLines([
            {
              kind: 'output',
              text: files
                .map(
                  (f, idx) =>
                    `${String(idx + 1).padStart(2, '0')}  ${f.kind.padEnd(9)} ${formatBytes(
                      f.size
                    ).padStart(9)}  ${f.name}${f.id === profile.cvFileId ? '  [CV]' : ''}`
                )
                .join('\n'),
            },
          ]);
        }
        break;

      case 'cat': {
        if (!argText) {
          pushLines([{ kind: 'error', text: 'Gunakan: cat <nama-berkas>' }]);
          break;
        }
        const match = files.find((f) =>
          f.name.toLowerCase().includes(argText.toLowerCase())
        );
        if (!match) {
          pushLines([{ kind: 'error', text: `Berkas "${argText}" tidak ditemukan.` }]);
          break;
        }
        if (match.textPreview !== undefined) {
          pushLines([
            {
              kind: 'output',
              text: `--- ${match.name} (${formatBytes(match.size)}) ---\n${match.textPreview.slice(
                0,
                1600
              )}`,
            },
          ]);
        } else {
          pushLines([
            {
              kind: 'output',
              text: `${match.name} bertipe ${match.mimeType} (${formatBytes(
                match.size
              )}). Buka tab Berkas untuk pratinjau visual atau unduh.`,
            },
          ]);
        }
        break;
      }

      case 'ask': {
        if (args.length < 2) {
          pushLines([{ kind: 'error', text: 'Gunakan: ask <nama-berkas> <pertanyaan>' }]);
          break;
        }
        const fileQuery = args[0].toLowerCase();
        const question = args.slice(1).join(' ');
        const match = files.find((f) => f.name.toLowerCase().includes(fileQuery));
        if (!match) {
          pushLines([{ kind: 'error', text: `Berkas "${args[0]}" tidak ditemukan.` }]);
          break;
        }
        void askCoby(question, activeSkill, match);
        break;
      }

      case 'coby':
      case 'ai':
        if (!argText) {
          pushLines([{ kind: 'error', text: 'Gunakan: coby <pertanyaan>' }]);
          break;
        }
        void askCoby(argText, activeSkill);
        break;

      case 'profile':
        pushLines([
          {
            kind: 'output',
            text: [
              `Nama     : ${profile.name}`,
              `Peran    : ${profile.profession}`,
              `Jabatan  : ${profile.title}`,
              `Lokasi   : ${profile.location}`,
              `Email    : ${profile.email}`,
              `Bio      : ${profile.bio}`,
            ].join('\n'),
          },
        ]);
        break;

      case 'projects':
        pushLines([
          {
            kind: 'output',
            text:
              projects.length === 0
                ? '(belum ada proyek)'
                : projects
                    .map((p, i) => `${i + 1}. ${p.title} (${p.category} · ${p.year})`)
                    .join('\n'),
          },
        ]);
        break;

      case 'blogs':
        pushLines([
          {
            kind: 'output',
            text:
              blogs.length === 0
                ? '(belum ada artikel)'
                : blogs
                    .map((b, i) => `${i + 1}. ${b.title} — ${b.date}`)
                    .join('\n'),
          },
        ]);
        break;

      case 'messages':
        pushLines([
          {
            kind: 'output',
            text:
              messages.length === 0
                ? '(kotak masuk kosong)'
                : messages
                    .map(
                      (m, i) =>
                        `${i + 1}. [${m.sentAt}] ${m.name} <${m.email}>\n    ${m.message}`
                    )
                    .join('\n'),
          },
        ]);
        break;

      case 'open': {
        const target = VALID_TABS[argText.toLowerCase()];
        if (!target) {
          pushLines([
            {
              kind: 'error',
              text: 'Menu tidak dikenal. Pilih: tentang, portofolio, blog, berkas, kontak',
            },
          ]);
          break;
        }
        onNavigate(target);
        pushLines([{ kind: 'output', text: `Membuka halaman "${argText.toLowerCase()}".` }]);
        break;
      }

      case 'theme': {
        const nextTheme = argText.toLowerCase() as ThemeAccent;
        if (!VALID_THEMES.includes(nextTheme)) {
          pushLines([
            {
              kind: 'error',
              text: `Tema tidak valid. Pilih: ${VALID_THEMES.join(', ')}`,
            },
          ]);
          break;
        }
        onChangeTheme(nextTheme);
        pushLines([{ kind: 'output', text: `Aksen warna diubah ke "${nextTheme}".` }]);
        break;
      }

      case 'export':
        onExportBackup();
        pushLines([{ kind: 'output', text: 'Backup JSON berhasil disiapkan untuk diunduh.' }]);
        break;

      case 'whoami':
        pushLines([{ kind: 'output', text: `${user?.email ?? OWNER_EMAIL} (Pemilik)` }]);
        break;

      case 'date':
        pushLines([{ kind: 'output', text: new Date().toLocaleString('id-ID') }]);
        break;

      case 'clear':
        setLines([]);
        break;

      case 'logout':
        void onSignOut();
        break;

      case 'exit':
        onClose();
        break;

      default: {
        const matchedFile = files.find(
          (f) => f.textPreview && trimmed.toLowerCase().includes(f.name.toLowerCase())
        );
        void askCoby(trimmed, activeSkill, matchedFile);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      runCommand(input);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(history.length - 1, historyIndex + 1);
      setHistoryIndex(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setInput('');
        return;
      }
      const next = historyIndex - 1;
      setHistoryIndex(next);
      setInput(history[next]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const handleSignInClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[78vh] sm:h-[580px] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#0D0D10] border border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-zinc-800 bg-[#141416]">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-200 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="truncate">Terminal &amp; Coby Copilot — {profile.siteName}</span>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-sans font-medium text-emerald-300 shrink-0">
              Copilot Gratis
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => setShowSnippets((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                    showSnippets
                      ? 'bg-zinc-800 border-zinc-600 text-zinc-100'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Snippet ({snippets.length}{snippetHasMore ? '+' : ''})
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                  title="Keluar akun"
                  aria-label="Keluar akun"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              aria-label="Tutup terminal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Auth Gate */}
        {!authReady ? (
          <div className="flex-1 flex items-center justify-center p-6 text-xs text-zinc-400">
            Memeriksa akses akun...
          </div>
        ) : !user || !isOwner ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 text-center overflow-y-auto">
            <div className="w-full max-w-sm space-y-5">
              <div className="flex flex-col items-center space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                  <Lock className={`w-5 h-5 ${user ? 'text-rose-400' : 'text-zinc-200'}`} />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-serif text-xl text-zinc-50">
                    {user ? 'Verifikasi / Akses Ditolak' : 'Akses Khusus Pemilik'}
                  </h2>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Terminal &amp; Coby dikunci khusus untuk akun pemilik ({OWNER_EMAIL}).
                  </p>
                </div>
              </div>

              <OwnerLoginForm
                user={user}
                isOwner={isOwner}
                signingIn={signingIn}
                authReady={authReady}
                onGoogleSignIn={handleSignInClick}
                onSignOut={onSignOut}
                onEmailSuccess={(signedUser) => {
                  if (isVerifiedOwner(signedUser)) {
                    onNotify('Berhasil masuk sebagai pemilik Web Aridop.');
                  }
                }}
                onNotify={onNotify}
              />
            </div>
          </div>
        ) : (
          <>
            {/* Interactive Skill Selector */}
            <div className="flex items-center gap-1.5 px-4 py-2 border-b border-zinc-800/80 bg-[#111114] overflow-x-auto">
              {COBY_SKILLS.map((skill) => {
                const active = activeSkill === skill.id;
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => {
                      setActiveSkill(skill.id);
                      setShowSnippets(false);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border ${
                      active
                        ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-100 hover:border-zinc-700'
                    }`}
                    title={skill.description}
                  >
                    {skill.label}
                  </button>
                );
              })}
            </div>

            {showSnippets ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-xs text-zinc-400">
                    Snippet tersimpan pribadi di akun {user.email}
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={loadingSnippets}
                      onClick={() =>
                        void loadSnippets({ reset: true, filter: snippetFilter, force: true })
                      }
                      className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 disabled:opacity-50"
                      title="Muat ulang dari server"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${loadingSnippets ? 'animate-spin' : ''}`}
                      />
                      <span>Muat ulang</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSnippets(false)}
                      className="text-xs text-zinc-300 hover:text-white underline underline-offset-4"
                    >
                      Kembali ke terminal
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setSnippetFilter('all')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                      snippetFilter === 'all'
                        ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-100'
                    }`}
                  >
                    Semua
                  </button>
                  {COBY_SKILLS.map((skill) => {
                    const active = snippetFilter === skill.id;
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => setSnippetFilter(skill.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                            : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-100'
                        }`}
                      >
                        {skill.label}
                      </button>
                    );
                  })}
                </div>

                {loadingSnippets ? (
                  <p className="text-xs text-zinc-500 py-8 text-center">Memuat snippet...</p>
                ) : snippets.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-12 text-center">
                    {snippetFilter === 'all'
                      ? 'Belum ada snippet tersimpan. Klik ikon Simpan pada balasan Coby untuk menyimpannya di cloud akun Anda.'
                      : `Belum ada snippet untuk skill ${COBY_SKILL_MAP[snippetFilter]?.label ?? snippetFilter}.`}
                  </p>
                ) : (
                  <>
                    {snippets.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#141416] border border-zinc-800 p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] text-zinc-400">
                              {COBY_SKILL_MAP[item.skill]?.label ?? item.skill} · {item.createdAtText}
                            </p>
                            <h3 className="text-xs font-semibold text-zinc-100 mt-0.5 truncate">
                              {item.title}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSnippet(item.id)}
                            className="p-1.5 rounded text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 shrink-0"
                            aria-label="Hapus snippet"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <pre className="text-xs font-mono text-zinc-300 whitespace-pre-wrap break-words bg-[#0A0A0B] border border-zinc-800/80 rounded-lg p-3 max-h-60 overflow-y-auto">
                          {item.output}
                        </pre>
                      </div>
                    ))}

                    {snippetHasMore && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          disabled={loadingMoreSnippets}
                          onClick={() =>
                            void loadSnippets({ reset: false, filter: snippetFilter })
                          }
                          className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 transition-colors disabled:opacity-60"
                        >
                          {loadingMoreSnippets ? 'Memuat...' : 'Muat lebih banyak'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <>
                <div
                  ref={scrollRef}
                  onClick={() => inputRef.current?.focus()}
                  className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed space-y-3"
                >
                  {lines.map((line) => (
                    <div key={line.id}>
                      {line.kind === 'ai' ? (
                        <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-xl p-3 space-y-2">
                          <div className="flex items-center justify-between gap-3 border-b border-zinc-800/80 pb-2">
                            <span className="text-[11px] text-zinc-400">
                              Coby · {COBY_SKILL_MAP[line.skill ?? 'general'].label}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleCopy(line);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                              >
                                {copiedId === line.id ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>Disalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Salin</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={savingId === line.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleSaveLine(line);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-50"
                              >
                                <Bookmark className="w-3 h-3" />
                                <span>{savingId === line.id ? 'Menyimpan...' : 'Simpan'}</span>
                              </button>
                            </div>
                          </div>
                          <pre className="whitespace-pre-wrap break-words text-zinc-200">
                            {line.text}
                          </pre>
                        </div>
                      ) : (
                        <pre
                          className={`whitespace-pre-wrap break-words ${
                            line.kind === 'input'
                              ? 'text-zinc-100 font-medium'
                              : line.kind === 'error'
                              ? 'text-rose-400'
                              : 'text-zinc-400'
                          }`}
                        >
                          {line.text}
                        </pre>
                      )}
                    </div>
                  ))}
                  {busy && (
                    <p className="text-zinc-500 font-mono text-xs">
                      Coby ({COBY_SKILL_MAP[activeSkill].label}) sedang menyusun jawaban...
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 px-4 py-3 border-t border-zinc-800 bg-[#111114] font-mono text-xs">
                  <span className="text-zinc-500 select-none whitespace-nowrap">
                    {COBY_SKILL_MAP[activeSkill].alias} $
                  </span>
                  <input
                    ref={inputRef}
                    type="text"
                    disabled={busy}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={COBY_SKILL_MAP[activeSkill].samplePrompt}
                    autoComplete="off"
                    spellCheck={false}
                    className="flex-1 bg-transparent text-zinc-100 placeholder-zinc-600 focus:outline-none disabled:opacity-60"
                  />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
