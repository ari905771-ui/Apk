/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  ArrowRight,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Instagram,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  Palette,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  BackgroundSettings,
  BlogPost,
  ContactMessage,
  Project,
  TabId,
  ThemeAccent,
  UploadedFile,
  UserProfile,
} from './types';
import {
  DEFAULT_BACKGROUND,
  DEFAULT_BLOGS,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
  STORE_CATALOG,
  THEME_MAP,
} from './data/defaults';
import {
  STORAGE_KEYS,
  compressImageIfNeeded,
  downloadJson,
  loadFromStorage,
  saveToStorage,
  triggerDownload,
} from './utils/storage';
import { FileVault } from './components/FileVault';
import { ProfileEditor } from './components/ProfileEditor';
import { HiddenTerminal } from './components/HiddenTerminal';
import { OwnerLoginForm } from './components/OwnerLoginForm';
import { GameStudio3D } from './components/GameStudio3D';
import { EarthBackground } from './components/EarthBackground';
import { BackgroundSettingsModal } from './components/BackgroundSettingsModal';
import { GmailPanel } from './components/GmailPanel';
import {
  COBY_SKILL_MAP,
  COBY_SKILLS,
  CobySkillId,
  FREE_TRIAL_COST_PER_QUESTION,
  FREE_TRIAL_INITIAL_CREDITS,
  FULL_ACCESS_MONTHLY_PRICE,
  PurchasableItemId,
  canAccessAppFeature,
  getPurchasableItemLabel,
  hasUnlimitedSkillAccess,
  isSkillUnlockedForUser,
} from './data/cobySkills';
import {
  OWNER_EMAIL,
  activateFullAccessSubscription,
  auth,
  consumeGoogleRedirectResult,
  deductFreeTrialCredits,
  ensureOwnerMeta,
  ensureUserAccount,
  extractGoogleBridgeCode,
  getAuthErrorMessage,
  getCachedGmailAccessToken,
  isVerifiedOwner,
  listUnlockedSkills,
  signInWithApkBridgeCode,
  signInWithGoogle,
  signOutOwner,
  unlockSkillForUser,
} from './lib/firebase';
import { isApkRuntime, safeJsonFetch } from './lib/api';

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'about', label: 'Tentang' },
  { id: 'portfolio', label: 'Portofolio' },
  { id: 'blog', label: 'Blog' },
  { id: 'studio', label: 'Studio 3D' },
  { id: 'files', label: 'Berkas' },
  { id: 'gmail', label: 'Gmail' },
  { id: 'contact', label: 'Kontak' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('about');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Firebase Auth gate (All verified Google users + Admin owner)
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [gmailToken, setGmailToken] = useState<string | null>(() => getCachedGmailAccessToken());
  const isOwner = isVerifiedOwner(user);
  const isVerifiedUser = Boolean(user && user.emailVerified);
  const [purchasedSkills, setPurchasedSkills] = useState<PurchasableItemId[]>([]);
  const [buyingSkillId, setBuyingSkillId] = useState<PurchasableItemId | 'full_access' | null>(null);
  const [trialCredits, setTrialCredits] = useState<number>(FREE_TRIAL_INITIAL_CREDITS);
  const [fullAccessExpiresAtMs, setFullAccessExpiresAtMs] = useState<number>(0);

  const hasFullAccess = isOwner || (isVerifiedUser && fullAccessExpiresAtMs > Date.now());
  const canUseStudio = isVerifiedUser && canAccessAppFeature('studio', isOwner, purchasedSkills, hasFullAccess);
  const canUseFiles = isVerifiedUser && canAccessAppFeature('files', isOwner, purchasedSkills, hasFullAccess);
  const canUseGmail = isVerifiedUser && canAccessAppFeature('gmail', isOwner, purchasedSkills, hasFullAccess);

  const [profile, setProfile] = useState<UserProfile>(() => {
    const loaded = loadFromStorage(STORAGE_KEYS.profile, DEFAULT_PROFILE);
    const nextSiteName =
      !loaded.siteName || loaded.siteName === 'PenaKarya'
        ? 'Web Aridop'
        : loaded.siteName;
    const nextName =
      !loaded.name || loaded.name === 'Ari Pratama' ? "arie'x_x" : loaded.name;
    const nextAvatar =
      !loaded.avatar ||
      loaded.avatar === '/src/assets/images/avatar_writer_1797733230742.jpg'
        ? '/assets/aistudio/arie_avatar_7ff38d16.jpg'
        : loaded.avatar;
    const loadedSocials = loaded.socials as Partial<UserProfile['socials']> | undefined;
    const rawInstagram = loadedSocials?.instagram?.trim();
    const rawTelegram = loadedSocials?.telegram?.trim();
    const nextInstagram =
      !rawInstagram || rawInstagram === 'https://instagram.com/dicoding'
        ? DEFAULT_PROFILE.socials.instagram
        : rawInstagram;
    const nextTelegram =
      !rawTelegram || rawTelegram === 'https://t.me/dicoding'
        ? DEFAULT_PROFILE.socials.telegram
        : /^https?:\/\//i.test(rawTelegram)
          ? rawTelegram
          : `https://${rawTelegram}`;
    return {
      ...loaded,
      siteName: nextSiteName,
      name: nextName,
      avatar: nextAvatar,
      socials: {
        instagram: nextInstagram,
        telegram: nextTelegram,
      },
    };
  });
  const [projects, setProjects] = useState<Project[]>(() =>
    loadFromStorage(STORAGE_KEYS.projects, DEFAULT_PROJECTS)
  );
  const [blogs, setBlogs] = useState<BlogPost[]>(() =>
    loadFromStorage(STORAGE_KEYS.blogs, DEFAULT_BLOGS)
  );
  const [files, setFiles] = useState<UploadedFile[]>(() =>
    loadFromStorage(STORAGE_KEYS.files, [])
  );
  const [messages, setMessages] = useState<ContactMessage[]>(() =>
    loadFromStorage(STORAGE_KEYS.messages, [])
  );
  const [theme, setTheme] = useState<ThemeAccent>(() =>
    loadFromStorage(STORAGE_KEYS.theme, 'cobalt')
  );
  const [background, setBackground] = useState<BackgroundSettings>(() =>
    loadFromStorage(STORAGE_KEYS.background, DEFAULT_BACKGROUND)
  );

  // Overlays & modals
  const [editorOpen, setEditorOpen] = useState(false);
  const [bgModalOpen, setBgModalOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalInitialSkill, setTerminalInitialSkill] = useState<CobySkillId | undefined>(
    undefined
  );
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [apkAuthOverlayOpen, setApkAuthOverlayOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('apk_auth') === '1';
  });
  const [apkBridgeCode, setApkBridgeCode] = useState<string | null>(null);
  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);
  const ownerMenuRef = useRef<HTMLDivElement | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedBlog, setSelectedBlog] = useState<BlogPost | null>(null);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [newBlogOpen, setNewBlogOpen] = useState(false);

  // New project form
  const projectImgRef = useRef<HTMLInputElement | null>(null);
  const [projectForm, setProjectForm] = useState({
    title: '',
    category: 'Penulisan Teknis',
    year: String(new Date().getFullYear()),
    description: '',
    tags: '',
    link: '',
    image: DEFAULT_PROJECTS[0].image,
  });

  // New blog form
  const [blogForm, setBlogForm] = useState({
    title: '',
    category: 'Penulisan Teknis',
    content: '',
  });
  const [generatingBlog, setGeneratingBlog] = useState(false);

  // Contact form
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSent, setContactSent] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' } | null>(
    null
  );

  const accent = THEME_MAP[theme];
  const cvFile = files.find((f) => f.id === profile.cvFileId) ?? null;

  const notify = (message: string, kind: 'success' | 'error' = 'success') => {
    setToast({ message, kind });
  };

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.background, background);
  }, [background]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Subscribe to Firebase Auth state & sync member trial credits, Full Access & purchased items
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      setGmailToken(currentUser ? getCachedGmailAccessToken() : null);
      if (!currentUser || !currentUser.emailVerified) {
        setPurchasedSkills([]);
        setTrialCredits(FREE_TRIAL_INITIAL_CREDITS);
        setFullAccessExpiresAtMs(0);
        return;
      }
      if (isVerifiedOwner(currentUser)) {
        setPurchasedSkills([]);
        setTrialCredits(FREE_TRIAL_INITIAL_CREDITS);
        setFullAccessExpiresAtMs(0);
        void ensureOwnerMeta(currentUser).catch(() => {
          // Handled inside helper via structured logging
        });
      } else {
        void (async () => {
          try {
            const [entitlement, skills] = await Promise.all([
              ensureUserAccount(currentUser),
              listUnlockedSkills(currentUser),
            ]);
            setTrialCredits(entitlement.credits);
            setFullAccessExpiresAtMs(entitlement.fullAccessExpiresAtMs);
            setPurchasedSkills(skills);
          } catch {
            setPurchasedSkills([]);
            setTrialCredits(FREE_TRIAL_INITIAL_CREDITS);
            setFullAccessExpiresAtMs(0);
          }
        })();
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!ownerMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        ownerMenuRef.current &&
        !ownerMenuRef.current.contains(event.target as Node)
      ) {
        setOwnerMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [ownerMenuOpen]);

  // Handle Google Redirect fallback & APK auth token (com.apk.heckking://auth?token=...)
  useEffect(() => {
    void consumeGoogleRedirectResult().then((cred) => {
      if (!cred) return;
      const bridge = extractGoogleBridgeCode(cred);
      if (bridge) {
        setApkBridgeCode(bridge);
      }
      setGmailToken(getCachedGmailAccessToken());
      if (isVerifiedOwner(cred.user)) {
        setLoginModalOpen(false);
        notify('Berhasil masuk sebagai Admin Web Aridop. Semua fitur & skill gratis!');
      } else if (cred.user.emailVerified) {
        setLoginModalOpen(false);
        notify(
          `Berhasil masuk sebagai ${cred.user.email ?? 'Pengguna'}. Mode Gratis: 200 token tes Python aktif.`
        );
      }
    });

    const consumeBridgeToken = async (rawToken: string) => {
      const cleaned = rawToken.trim();
      if (!cleaned) return;
      try {
        const cred = await signInWithApkBridgeCode(cleaned);
        setGmailToken(getCachedGmailAccessToken());
        if (isVerifiedOwner(cred.user)) {
          setLoginModalOpen(false);
          setApkAuthOverlayOpen(false);
          notify('Login APK berhasil! Akses Admin Web Aridop aktif (semua skill gratis).');
        } else if (cred.user.emailVerified) {
          setLoginModalOpen(false);
          setApkAuthOverlayOpen(false);
          notify(
            `Login APK berhasil sebagai ${cred.user.email ?? 'Pengguna'}. Mode Gratis: 200 token tes Python aktif.`
          );
        } else {
          notify('Email akun Anda belum terverifikasi.', 'error');
        }
      } catch (err) {
        notify(getAuthErrorMessage(err), 'error');
      }
    };

    const params = new URLSearchParams(window.location.search);
    const queryToken = params.get('token');
    if (queryToken) {
      void consumeBridgeToken(queryToken);
      params.delete('token');
      const nextUrl =
        window.location.pathname +
        (params.toString() ? `?${params.toString()}` : '') +
        window.location.hash;
      window.history.replaceState({}, '', nextUrl);
    }

    const onBridgeEvent = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail === 'string' && detail.trim()) {
        void consumeBridgeToken(detail);
      }
    };
    window.addEventListener('aridop-apk-auth', onBridgeEvent);
    return () => window.removeEventListener('aridop-apk-auth', onBridgeEvent);
  }, []);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      const cred = await signInWithGoogle();
      const bridge = extractGoogleBridgeCode(cred);
      if (bridge) {
        setApkBridgeCode(bridge);
      }
      setGmailToken(getCachedGmailAccessToken());
      if (isVerifiedOwner(cred.user)) {
        if (!apkAuthOverlayOpen) {
          setLoginModalOpen(false);
        }
        notify('Berhasil masuk sebagai Admin Web Aridop. Semua fitur & skill terbuka gratis.');
      } else if (cred.user.emailVerified) {
        if (!apkAuthOverlayOpen) {
          setLoginModalOpen(false);
        }
        notify(
          `Berhasil masuk sebagai ${cred.user.email ?? 'Pengguna'}. Mode Gratis: 200 token tes Python aktif.`
        );
      } else {
        notify('Verifikasi email akun Anda untuk mengaktifkan akses penuh.', 'error');
      }
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/redirect-pending') {
        notify('Mengalihkan ke login Google...');
      } else {
        notify(getAuthErrorMessage(err), 'error');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleConsumeTrialCredits = async (amount: number): Promise<number> => {
    if (isOwner || hasFullAccess) return trialCredits;
    if (!user || !user.emailVerified) {
      throw new Error('Masuk terlebih dahulu.');
    }
    const nextCredits = await deductFreeTrialCredits(user, amount);
    setTrialCredits(nextCredits);
    return nextCredits;
  };

  const handleBuySkill = async (itemId: PurchasableItemId, customPrice?: string) => {
    const itemLabel = getPurchasableItemLabel(itemId);
    if (isOwner) {
      if (itemId !== 'files' && itemId !== 'gmail') {
        setTerminalInitialSkill(itemId);
        setTerminalOpen(true);
      }
      notify(`Anda adalah Admin — ${itemLabel} sudah aktif gratis.`);
      return;
    }
    if (!user || !user.emailVerified) {
      setLoginModalOpen(true);
      notify('Masuk dengan akun Google terlebih dahulu untuk membeli & membuka item.', 'error');
      return;
    }

    const alreadyUnlimited =
      itemId === 'files' || itemId === 'gmail'
        ? hasFullAccess || purchasedSkills.includes(itemId)
        : hasUnlimitedSkillAccess(itemId, isOwner, purchasedSkills, hasFullAccess);

    if (alreadyUnlimited) {
      if (itemId === 'files') {
        handleNavigate('files');
      } else if (itemId === 'gmail') {
        handleNavigate('gmail');
      } else {
        setTerminalInitialSkill(itemId);
        setTerminalOpen(true);
      }
      return;
    }

    const defaultPrice =
      itemId === 'files'
        ? 'Rp 100.000'
        : itemId === 'gmail'
        ? 'Rp 125.000'
        : COBY_SKILL_MAP[itemId]?.price || 'Berbayar';
    const priceLabel = customPrice || defaultPrice;

    setBuyingSkillId(itemId);
    try {
      await unlockSkillForUser(user, itemId, priceLabel);
      setPurchasedSkills((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
      notify(`${itemLabel} (${priceLabel}) berhasil dibeli! Hanya item ini yang dibuka di akun Anda.`);
      if (itemId === 'files') {
        handleNavigate('files');
      } else if (itemId === 'gmail') {
        handleNavigate('gmail');
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal mengaktifkan item ke akun Anda.',
        'error'
      );
    } finally {
      setBuyingSkillId(null);
    }
  };

  const handleActivateFullAccess = async () => {
    if (isOwner) {
      notify('Admin Web Aridop sudah memiliki Full Akses gratis tanpa batas.');
      return;
    }
    if (!user || !user.emailVerified) {
      setLoginModalOpen(true);
      notify(`Masuk dengan akun Google terlebih dahulu untuk mengaktifkan Full Akses (${FULL_ACCESS_MONTHLY_PRICE}).`, 'error');
      return;
    }
    if (hasFullAccess) {
      notify('Paket Full Akses bulanan Anda saat ini sudah aktif.');
      return;
    }

    setBuyingSkillId('full_access');
    try {
      const updated = await activateFullAccessSubscription(user);
      setFullAccessExpiresAtMs(updated.fullAccessExpiresAtMs);
      notify(
        `Full Akses (${FULL_ACCESS_MONTHLY_PRICE}) aktif! Semua 17 skill, token tanpa batas, Studio 3D, Berkas & Gmail terbuka.`
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Gagal mengaktifkan Full Akses bulanan.',
        'error'
      );
    } finally {
      setBuyingSkillId(null);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutOwner();
      setGmailToken(null);
      setPurchasedSkills([]);
      setTrialCredits(FREE_TRIAL_INITIAL_CREDITS);
      setFullAccessExpiresAtMs(0);
      setOwnerMenuOpen(false);
      setLoginModalOpen(false);
      setEditorOpen(false);
      setNewProjectOpen(false);
      setNewBlogOpen(false);
      notify('Anda sudah keluar dari akun.');
    } catch {
      notify('Gagal keluar akun.', 'error');
    }
  };

  const getAuthToken = async (): Promise<string | null> => {
    if (!user || !isOwner) return null;
    try {
      return await user.getIdToken();
    } catch {
      return null;
    }
  };

  const requireOwner = (action: () => void) => {
    if (!isOwner) {
      setLoginModalOpen(true);
      notify('Masuk dengan akun pemilik untuk membuka fitur ini.', 'error');
      return;
    }
    action();
  };

  // Keep document title synced with siteName
  useEffect(() => {
    document.title = `${profile.siteName} — Portofolio & Berkas`;
  }, [profile.siteName]);

  // Hidden terminal keyboard shortcut: Ctrl+` or Ctrl+Shift+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === '`') {
        e.preventDefault();
        setTerminalOpen((prev) => !prev);
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTerminalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Persist lightweight state updates automatically
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.profile, profile);
  }, [profile]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.projects, projects);
  }, [projects]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.blogs, blogs);
  }, [blogs]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.messages, messages);
  }, [messages]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.theme, theme);
  }, [theme]);

  const handleAddFiles = (incoming: UploadedFile[]): boolean => {
    const next = [...incoming, ...files];
    const persistable = next.filter((f) => !f.dataUrl.startsWith('blob:'));
    const hasPersistableChange = incoming.some((f) => !f.dataUrl.startsWith('blob:'));
    setFiles(next);
    if (!hasPersistableChange) {
      return true;
    }
    return saveToStorage(STORAGE_KEYS.files, persistable);
  };

  const handleDeleteFile = (id: string) => {
    const target = files.find((f) => f.id === id);
    if (target?.dataUrl.startsWith('blob:')) {
      URL.revokeObjectURL(target.dataUrl);
    }
    const next = files.filter((f) => f.id !== id);
    saveToStorage(
      STORAGE_KEYS.files,
      next.filter((f) => !f.dataUrl.startsWith('blob:'))
    );
    setFiles(next);
    if (profile.cvFileId === id) {
      setProfile((prev) => ({ ...prev, cvFileId: null }));
    }
    if (target) notify(`"${target.name}" dihapus.`);
  };

  const handleSetCvFile = (id: string | null) => {
    setProfile((prev) => ({ ...prev, cvFileId: id }));
    notify(id ? 'CV utama berhasil dipasang pada halaman utama.' : 'Tautan CV dilepas.');
  };

  const handlePromoteFileToProject = (file: UploadedFile) => {
    const title = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    const nextProject: Project = {
      id: `p-${Date.now()}`,
      title: title || file.name,
      category: file.kind === 'image' ? 'Visual & Karya' : 'Dokumen Publikasi',
      year: String(new Date().getFullYear()),
      description:
        file.textPreview?.slice(0, 180) ||
        `Berkas "${file.name}" yang diunggah langsung ke portofolio.`,
      image: file.kind === 'image' ? file.dataUrl : DEFAULT_PROJECTS[2].image,
      tags: [file.kind === 'image' ? 'Gambar' : file.kind.toUpperCase(), 'Unggahan'],
      link: '#',
      attachedFileId: file.id,
    };
    setProjects((prev) => [nextProject, ...prev]);
    setActiveTab('portfolio');
    notify(`"${nextProject.title}" ditambahkan ke Portofolio.`);
  };

  const handleSaveProfile = (nextProfile: UserProfile, nextTheme: ThemeAccent) => {
    setProfile(nextProfile);
    setTheme(nextTheme);
    notify('Profil dan nama website berhasil disimpan.');
  };

  const handleExportBackup = () => {
    downloadJson(
      {
        exportedAt: new Date().toISOString(),
        profile,
        theme,
        projects,
        blogs,
        messages,
        files: files.map(({ dataUrl: _dataUrl, ...meta }) => meta),
      },
      `${profile.siteName.toLowerCase().replace(/\s+/g, '-')}-backup.json`
    );
    notify('Backup JSON berhasil diunduh.');
  };

  const handleResetDefaults = () => {
    setProfile(DEFAULT_PROFILE);
    setProjects(DEFAULT_PROJECTS);
    setBlogs(DEFAULT_BLOGS);
    setFiles([]);
    setMessages([]);
    setTheme('cobalt');
    saveToStorage(STORAGE_KEYS.files, []);
    setEditorOpen(false);
    notify('Seluruh data dikembalikan ke pengaturan awal.');
  };

  const handleProjectImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isImage =
      file.type.startsWith('image/') ||
      /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name);
    if (!isImage) {
      notify('Pilih file gambar (JPG, PNG, atau WebP).', 'error');
      return;
    }
    try {
      const { dataUrl } = await compressImageIfNeeded(file, 1080, 0.82);
      setProjectForm((prev) => ({ ...prev, image: dataUrl }));
      notify('Gambar proyek siap disimpan.');
    } catch {
      notify('Gagal membaca gambar proyek.', 'error');
    }
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectForm.title.trim()) return;
    const nextProject: Project = {
      id: `p-${Date.now()}`,
      title: projectForm.title.trim(),
      category: projectForm.category.trim() || 'Karya',
      year: projectForm.year.trim() || String(new Date().getFullYear()),
      description: projectForm.description.trim() || 'Proyek baru yang ditambahkan langsung.',
      image: projectForm.image,
      tags: projectForm.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      link: projectForm.link.trim() || '#',
    };
    setProjects((prev) => [nextProject, ...prev]);
    setNewProjectOpen(false);
    setProjectForm({
      title: '',
      category: 'Penulisan Teknis',
      year: String(new Date().getFullYear()),
      description: '',
      tags: '',
      link: '',
      image: DEFAULT_PROJECTS[0].image,
    });
    notify('Proyek baru berhasil ditambahkan.');
  };

  const handleGenerateBlogDraft = async () => {
    if (!blogForm.title.trim()) {
      notify('Tulis judul atau topik artikel terlebih dahulu.', 'error');
      return;
    }
    const token = await getAuthToken();
    if (!token) {
      notify('Masuk sebagai pemilik terlebih dahulu untuk memakai Coby.', 'error');
      return;
    }
    setGeneratingBlog(true);
    try {
      const { ok, data } = await safeJsonFetch<{ result?: string; error?: string }>(
        '/api/ai/generate',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            prompt: `Tulis artikel blog singkat dan rapi dalam Bahasa Indonesia tanpa simbol markdown berlebihan tentang: ${blogForm.title}`,
            type: 'blog',
          }),
        }
      );
      if (ok && data.result) {
        setBlogForm((prev) => ({ ...prev, content: String(data.result).trim() }));
        notify('Draf artikel selesai dibuat oleh Coby.');
      } else {
        notify(data.error || 'Coby belum dapat merespons.', 'error');
      }
    } catch {
      notify('Tidak dapat menghubungi Coby di server.', 'error');
    } finally {
      setGeneratingBlog(false);
    }
  };

  const handleCreateBlog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blogForm.title.trim() || !blogForm.content.trim()) return;
    const words = blogForm.content.trim().split(/\s+/).length;
    const readMin = Math.max(1, Math.round(words / 180));
    const nextBlog: BlogPost = {
      id: `b-${Date.now()}`,
      title: blogForm.title.trim(),
      category: blogForm.category.trim() || 'Tulisan',
      date: new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      readTime: `${readMin} mnt baca`,
      excerpt: blogForm.content.trim().slice(0, 150) + (blogForm.content.length > 150 ? '…' : ''),
      content: blogForm.content.trim(),
    };
    setBlogs((prev) => [nextBlog, ...prev]);
    setNewBlogOpen(false);
    setBlogForm({ title: '', category: 'Penulisan Teknis', content: '' });
    notify('Artikel berhasil diterbitkan.');
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      return;
    }
    const entry: ContactMessage = {
      id: `m-${Date.now()}`,
      name: contactForm.name.trim(),
      email: contactForm.email.trim(),
      message: contactForm.message.trim(),
      sentAt: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setMessages((prev) => [entry, ...prev]);
    setContactForm({ name: '', email: '', message: '' });
    setContactSent(true);
    notify('Pesan Anda telah tersimpan.');
  };

  const handleNavigate = (tab: TabId) => {
    setActiveTab(tab);
    setSelectedBlog(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewCatalog = () => {
    setLoginModalOpen(false);
    setOwnerMenuOpen(false);
    setMobileMenuOpen(false);
    setSelectedBlog(null);
    setActiveTab('about');
    window.setTimeout(() => {
      document.getElementById('katalog-bahan')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const handleOrderCatalogItem = (title: string, price: string) => {
    setContactSent(false);
    setContactForm((prev) => ({
      ...prev,
      message: `Halo Admin ${profile.siteName}, saya berminat membeli "${title}" (${price}). Mohon informasi cara pemesanan & pembayaran.`,
    }));
    handleNavigate('contact');
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-zinc-100 flex flex-col relative">
      <EarthBackground settings={background} paused={activeTab === 'studio'} />
      <div className="relative z-10 flex flex-col min-h-screen">
      {/* Top Bar — strict 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#0A0A0B]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('about')}
            className="font-serif text-xl font-semibold tracking-tight text-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 rounded"
          >
            {profile.siteName}
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              const lockedFeature =
                (item.id === 'studio' && !canUseStudio) ||
                (item.id === 'files' && !canUseFiles) ||
                (item.id === 'gmail' && !canUseGmail);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative py-1 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 hover:text-zinc-100 ${
                    active ? 'text-zinc-50' : ''
                  }`}
                >
                  {lockedFeature && <Lock className="w-3 h-3 text-amber-400/80 shrink-0" />}
                  <span>{item.label}</span>
                  {active && (
                    <span
                      className={`absolute left-0 right-0 -bottom-[21px] h-[2px] ${accent.underline}`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary login/account menu (+ mobile menu toggle) */}
          <div className="flex items-center gap-3 shrink-0">
            {isVerifiedUser && user ? (
              <div className="relative hidden sm:block" ref={ownerMenuRef}>
                <button
                  type="button"
                  onClick={() => setOwnerMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-lg bg-[#141416] hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <img
                    src={isOwner ? profile.avatar : user.photoURL || profile.avatar}
                    alt={isOwner ? profile.name : user.displayName || 'Pengguna'}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-md object-cover object-center"
                  />
                  <span className="max-w-[120px] truncate">
                    {isOwner ? profile.name : user.displayName || user.email?.split('@')[0] || 'Pengguna'}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      isOwner || hasFullAccess ? 'text-emerald-400' : 'text-blue-400'
                    }`}
                  >
                    {isOwner ? 'Admin' : hasFullAccess ? 'Full' : `${trialCredits}t`}
                  </span>
                </button>

                {ownerMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-xl bg-[#141416] border border-zinc-800 shadow-2xl overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-zinc-800/80 space-y-1">
                      <p
                        className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${
                          isOwner || hasFullAccess ? 'text-emerald-400' : 'text-blue-400'
                        }`}
                      >
                        {isOwner ? (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        ) : (
                          <UserCheck className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isOwner
                            ? 'Admin (Semua Skill & Fitur Gratis)'
                            : hasFullAccess
                            ? 'Full Akses 500k/bulan Aktif'
                            : `Mode Gratis · ${trialCredits}/${FREE_TRIAL_INITIAL_CREDITS} Token`}
                        </span>
                      </p>
                      <p className="text-xs font-semibold text-zinc-100 truncate">
                        {isOwner ? profile.name : user.displayName || 'Member Web Aridop'}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {user.email ?? OWNER_EMAIL}
                      </p>
                    </div>
                    <div className="p-1.5 space-y-0.5">
                      {isOwner ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOwnerMenuOpen(false);
                            setEditorOpen(true);
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 transition-colors"
                        >
                          Edit Profil &amp; Tampilan
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleViewCatalog}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-blue-300 hover:bg-zinc-800 transition-colors"
                        >
                          Beli Item / Full Akses ({purchasedSkills.length} item)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setOwnerMenuOpen(false);
                          setBgModalOpen(true);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 transition-colors flex items-center gap-2"
                      >
                        <Palette className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Background &amp; Bumi 3D</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOwnerMenuOpen(false);
                          handleNavigate('files');
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 transition-colors flex items-center justify-between gap-2"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Upload className="w-3.5 h-3.5 text-zinc-400" />
                          <span>Upload &amp; Berkas</span>
                        </span>
                        {!canUseFiles && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOwnerMenuOpen(false);
                          setTerminalOpen(true);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 transition-colors flex items-center gap-2"
                      >
                        <TerminalSquare className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Terminal &amp; Coby</span>
                      </button>
                      {!isApkRuntime() && (
                        <button
                          type="button"
                          onClick={() => {
                            setOwnerMenuOpen(false);
                            setApkAuthOverlayOpen(true);
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-zinc-800 transition-colors flex items-center gap-2"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-blue-400" />
                          <span>Hubungkan APK Android</span>
                        </button>
                      )}
                    </div>
                    <div className="p-1.5 border-t border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-zinc-800 transition-colors flex items-center gap-2"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Keluar Akun</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : user ? (
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Verifikasi Email</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className={`hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${accent.button}`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-900"
              aria-label="Menu navigasi"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-800 bg-[#0A0A0B] px-6 py-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const lockedFeature =
                (item.id === 'studio' && !canUseStudio) ||
                (item.id === 'files' && !canUseFiles) ||
                (item.id === 'gmail' && !canUseGmail);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full text-left py-2.5 text-sm font-medium inline-flex items-center justify-between transition-colors ${
                    activeTab === item.id ? 'text-zinc-50' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <span>{item.label}</span>
                  {lockedFeature && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                </button>
              );
            })}

            <div className="pt-3 mt-2 border-t border-zinc-800/80 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setBgModalOpen(true);
                }}
                className="w-full text-left py-2 text-sm text-zinc-300 hover:text-white inline-flex items-center gap-2"
              >
                <Palette className="w-4 h-4 text-zinc-400" />
                <span>Tampilan &amp; Bumi 3D</span>
              </button>

              {isVerifiedUser && user ? (
                <>
                  <p
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                      isOwner || hasFullAccess ? 'text-emerald-400' : 'text-blue-400'
                    }`}
                  >
                    {isOwner ? (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    ) : (
                      <UserCheck className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isOwner
                        ? `Admin: ${user.email}`
                        : hasFullAccess
                        ? `Full Akses: ${user.email}`
                        : `Mode Gratis (${trialCredits} Token): ${user.email}`}
                    </span>
                  </p>
                  {isOwner ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setEditorOpen(true);
                      }}
                      className="block w-full text-left py-2 text-sm text-zinc-200 hover:text-white"
                    >
                      Edit Profil &amp; Tampilan
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleViewCatalog}
                      className="block w-full text-left py-2 text-sm text-blue-300 hover:text-blue-200"
                    >
                      Beli Item / Full Akses ({purchasedSkills.length} item)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setTerminalOpen(true);
                    }}
                    className="block w-full text-left py-2 text-sm text-zinc-200 hover:text-white"
                  >
                    Terminal &amp; Coby
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void handleSignOut();
                    }}
                    className="block w-full text-left py-2 text-sm text-rose-400 hover:text-rose-300"
                  >
                    Keluar Akun
                  </button>
                </>
              ) : user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setLoginModalOpen(true);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-amber-500/15 border border-amber-500/40 text-amber-200"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Verifikasi Email Akun</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setLoginModalOpen(true);
                  }}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium ${accent.button}`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Login</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 md:py-16">
        {/* TENTANG / HERO */}
        {activeTab === 'about' && (
          <div className="space-y-16">
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <p className="text-xs font-medium text-zinc-400 tracking-wide">
                    {profile.profession} · {profile.location}
                  </p>
                  <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-zinc-50 leading-[1.08]">
                    {profile.name}
                  </h1>
                  <p className={`text-lg font-medium ${accent.text}`}>{profile.title}</p>
                  <p className="text-base text-zinc-300 leading-relaxed max-w-xl">
                    {profile.bio}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => handleNavigate('portfolio')}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${accent.button}`}
                  >
                    <span>Lihat Portofolio</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {cvFile && (
                    <button
                      type="button"
                      onClick={() => triggerDownload(cvFile.dataUrl, cvFile.name)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-[#141416] hover:bg-zinc-800 border border-zinc-800 text-zinc-100 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh CV</span>
                    </button>
                  )}

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => setEditorOpen(true)}
                      className="px-2 py-2 text-sm font-medium text-zinc-400 hover:text-zinc-100 underline underline-offset-4 decoration-zinc-700 hover:decoration-zinc-400 transition-colors whitespace-nowrap shrink-0"
                    >
                      Edit Profil
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative h-full min-h-[320px] lg:min-h-[420px] rounded-2xl overflow-hidden bg-[#141416] border border-zinc-800/80">
                  <img
                    src={profile.avatar}
                    alt={profile.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
              </div>
            </section>

            {/* Full-width quiet summary metrics */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-8 py-8 border-y border-zinc-800/80">
              <div>
                <p className="text-2xl font-semibold text-zinc-50 tabular-nums">
                  {projects.length}
                </p>
                <p className="text-xs text-zinc-400 mt-1">Karya Portofolio</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-zinc-50 tabular-nums">
                  {blogs.length}
                </p>
                <p className="text-xs text-zinc-400 mt-1">Artikel Terbit</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-zinc-50 tabular-nums">
                  {files.length}
                </p>
                <p className="text-xs text-zinc-400 mt-1">Berkas Tersimpan</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-zinc-50">
                  {cvFile ? 'Siap' : 'Belum'}
                </p>
                <p className="text-xs text-zinc-400 mt-1">Dokumen CV Utama</p>
              </div>
            </section>

            {/* Role-Aware Skills & User Skill Catalog */}
            <section className="space-y-6 rounded-2xl bg-[#141416]/95 border border-zinc-800/80 p-6 md:p-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800/80 pb-5">
                <div className="space-y-2 max-w-2xl">
                  <p className="inline-flex items-center gap-2 text-xs font-medium">
                    {isOwner ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">
                          Status Akun: Admin — Semua Fitur, Skill &amp; Token Gratis Tanpa Batas
                        </span>
                      </>
                    ) : isVerifiedUser && hasFullAccess ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">
                          Full Akses Aktif s/d{' '}
                          {new Date(fullAccessExpiresAtMs).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </>
                    ) : isVerifiedUser ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5 text-blue-400" />
                        <span className="text-blue-300">
                          Mode Gratis ({trialCredits}/{FREE_TRIAL_INITIAL_CREDITS} Token · {FREE_TRIAL_COST_PER_QUESTION}/tanya) — Khusus Tes Skill 1 Python
                        </span>
                      </>
                    ) : (
                      <>
                        <Globe className="w-3.5 h-3.5 text-zinc-400" />
                        <span className="text-zinc-400">
                          Mode Gratis: 200 Token Tes Skill 1 Python (90 Kredit/Tanya) · Admin Gratis Penuh
                        </span>
                      </>
                    )}
                  </p>
                  <h2 className="font-serif text-2xl md:text-3xl font-medium text-zinc-50">
                    Skill &amp; Akses di {profile.siteName}
                  </h2>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    {isOwner
                      ? `Seluruh 17 skill Coby, manajemen berkas, Gmail, dan Studio Game 3D aktif 100% gratis untuk akun Admin (${OWNER_EMAIL}) tanpa batas token.`
                      : `Pengguna lain mendapat 200 token gratis hanya untuk mencoba Skill 1 (Python) dengan biaya ${FREE_TRIAL_COST_PER_QUESTION} kredit per pertanyaan. Fitur & skill lain terkunci — beli per item untuk membuka item tersebut saja, atau ambil Full Akses ${FULL_ACCESS_MONTHLY_PRICE}.`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleNavigate('studio')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 transition-colors whitespace-nowrap"
                  >
                    {!canUseStudio && <Lock className="w-3 h-3 text-amber-400" />}
                    <span>Buka Studio 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTerminalInitialSkill('python');
                      setTerminalOpen(true);
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${accent.button}`}
                  >
                    <TerminalSquare className="w-3.5 h-3.5" />
                    <span>
                      {isVerifiedUser ? 'Tes Python / Buka Coby' : 'Login & Tes Python (200 Token)'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {COBY_SKILLS.map((skill, index) => {
                  const unlocked = isSkillUnlockedForUser(
                    skill.id,
                    isOwner,
                    purchasedSkills,
                    hasFullAccess
                  );
                  const unlimited = hasUnlimitedSkillAccess(
                    skill.id,
                    isOwner,
                    purchasedSkills,
                    hasFullAccess
                  );
                  const isTrialPython = !unlimited && skill.id === 'python';
                  const statusText = isOwner
                    ? 'Gratis (Admin)'
                    : hasFullAccess
                    ? 'Full Akses'
                    : unlimited
                    ? 'Dibeli · Aktif'
                    : isTrialPython
                    ? `Tes (${trialCredits} Token)`
                    : skill.price ?? 'Beli';
                  return (
                    <div
                      key={skill.id}
                      className="rounded-xl bg-[#0A0A0B]/70 border border-zinc-800/80 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-zinc-100 inline-flex items-center gap-1.5">
                            {!unlocked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                            <span>
                              {index + 1}. {skill.label}
                            </span>
                          </h3>
                          <span
                            className={`text-[11px] font-medium shrink-0 ${
                              isOwner || unlimited
                                ? 'text-emerald-400'
                                : isTrialPython
                                ? 'text-blue-400'
                                : 'text-amber-300'
                            }`}
                          >
                            {buyingSkillId === skill.id ? 'Memproses...' : statusText}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 leading-relaxed">{skill.description}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={buyingSkillId === skill.id}
                          onClick={() => {
                            if (unlocked) {
                              setTerminalInitialSkill(skill.id);
                              setTerminalOpen(true);
                            } else {
                              void handleBuySkill(skill.id, skill.price);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                            unlocked
                              ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100'
                              : accent.button
                          }`}
                        >
                          {unlocked
                            ? isTrialPython
                              ? 'Tes di Terminal'
                              : 'Buka di Coby'
                            : `Beli (${skill.price ?? 'Buka'})`}
                        </button>
                        {isTrialPython && !isOwner && (
                          <button
                            type="button"
                            disabled={buyingSkillId === 'python'}
                            onClick={() => void handleBuySkill('python', skill.price)}
                            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-medium text-amber-200 transition-colors disabled:opacity-60"
                          >
                            Beli Unlimited ({skill.price})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {!isOwner && (
                <div id="katalog-bahan" className="pt-6 border-t border-zinc-800/80 space-y-5">
                  {/* Monthly Full Access Plan — Rp 500.000 / bulan */}
                  <div className="rounded-2xl bg-gradient-to-br from-amber-500/10 via-[#0A0A0B] to-blue-500/10 border border-amber-500/35 p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="space-y-2 max-w-2xl">
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>PAKET FULL AKSES BULANAN</span>
                      </p>
                      <h3 className="font-serif text-2xl text-zinc-50">
                        Full Akses Semua Fitur &amp; Skill — {FULL_ACCESS_MONTHLY_PRICE}
                      </h3>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        Membuka seluruh 17 skill Coby tanpa potongan kredit, fitur Upload &amp; Berkas, Studio Game 3D, dan Gmail Workspace selama 30 hari penuh.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={buyingSkillId === 'full_access' || hasFullAccess}
                        onClick={() => void handleActivateFullAccess()}
                        className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition-colors disabled:opacity-70 ${
                          hasFullAccess
                            ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-200'
                            : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
                        }`}
                      >
                        <span>
                          {hasFullAccess
                            ? 'Full Akses Aktif'
                            : buyingSkillId === 'full_access'
                            ? 'Mengaktifkan...'
                            : `Aktifkan Full Akses (${FULL_ACCESS_MONTHLY_PRICE})`}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleOrderCatalogItem('Paket Full Akses Bulanan', FULL_ACCESS_MONTHLY_PRICE)
                        }
                        className="text-[11px] text-zinc-400 hover:text-zinc-200 underline underline-offset-4 text-center"
                      >
                        Konfirmasi Pembayaran ke Admin
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold text-zinc-100">
                        Beli Item Satuan (Hanya Item Dibeli yang Terbuka)
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Admin gratis seluruh akses. Pengguna lain yang membeli item satuan hanya membuka fitur atau skill yang dibeli tersebut.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {STORE_CATALOG.map((item) => {
                      const targetId = item.skillId;
                      const alreadyUnlocked = targetId
                        ? targetId === 'files' || targetId === 'gmail'
                          ? hasFullAccess || purchasedSkills.includes(targetId)
                          : hasUnlimitedSkillAccess(targetId, isOwner, purchasedSkills, hasFullAccess)
                        : false;
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl bg-[#0A0A0B]/95 border border-zinc-800/80 p-5 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-[11px] font-medium text-zinc-400">
                                {item.category}
                              </p>
                              <p className={`text-sm font-semibold tabular-nums ${accent.text}`}>
                                {alreadyUnlocked ? 'Sudah Aktif' : item.price}
                              </p>
                            </div>
                            <h4 className="text-base font-semibold text-zinc-50">{item.title}</h4>
                            <p className="text-xs text-zinc-400 leading-relaxed">{item.summary}</p>
                            <ul className="space-y-1 text-xs text-zinc-400 list-disc list-inside pt-1">
                              {item.highlights.map((h) => (
                                <li key={h}>{h}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {targetId && (
                              <button
                                type="button"
                                disabled={buyingSkillId === targetId}
                                onClick={() => {
                                  if (alreadyUnlocked) {
                                    if (targetId === 'files') {
                                      handleNavigate('files');
                                    } else if (targetId === 'gmail') {
                                      handleNavigate('gmail');
                                    } else if (targetId === 'gamedev') {
                                      handleNavigate('studio');
                                    } else {
                                      setTerminalInitialSkill(targetId);
                                      setTerminalOpen(true);
                                    }
                                  } else {
                                    void handleBuySkill(targetId, item.price);
                                  }
                                }}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 ${accent.button}`}
                              >
                                <span>
                                  {alreadyUnlocked
                                    ? 'Buka Item'
                                    : buyingSkillId === targetId
                                    ? 'Mengaktifkan...'
                                    : 'Beli & Buka Item Ini'}
                                </span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOrderCatalogItem(item.title, item.price)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition-colors"
                            >
                              <span>Tanya Admin</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Three core disciplines */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-10">
              <div className="space-y-2.5">
                <h2 className="text-base font-semibold text-zinc-100">01. Penulisan Teknis</h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Menyusun dokumentasi, modul belajar, dan artikel teknologi yang runtut agar mudah diterapkan oleh pembaca dari berbagai latar belakang.
                </p>
              </div>
              <div className="space-y-2.5">
                <h2 className="text-base font-semibold text-zinc-100">02. Pengembangan Web</h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Memahami ekosistem JavaScript, TypeScript, arsitektur antarmuka modern, serta alur deployment aplikasi berbasis web.
                </p>
              </div>
              <div className="space-y-2.5">
                <h2 className="text-base font-semibold text-zinc-100">03. Kurasi &amp; Berkas</h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Semua karya, gambar proyek, dokumen PDF, dan CV dapat diunggah serta dibagikan langsung dari satu tempat tanpa konfigurasi rumit.
                </p>
              </div>
            </section>

            {/* Selected work preview */}
            {projects.length > 0 && (
              <section className="space-y-6">
                <div className="flex items-end justify-between gap-4 border-b border-zinc-800/80 pb-4">
                  <h2 className="font-serif text-2xl font-medium text-zinc-50">Karya Pilihan</h2>
                  <button
                    type="button"
                    onClick={() => handleNavigate('portfolio')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Lihat semua</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {projects.slice(0, 3).map((project) => (
                    <article
                      key={project.id}
                      onClick={() => setSelectedProject(project)}
                      className="cursor-pointer group flex flex-col gap-4"
                    >
                      <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#141416] border border-zinc-800/80">
                        <img
                          src={project.image}
                          alt={project.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div>
                        <p className="text-xs text-zinc-400">
                          {project.category} · {project.year}
                        </p>
                        <h3 className="text-base font-semibold text-zinc-100 mt-1 group-hover:text-white">
                          {project.title}
                        </h3>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* PORTOFOLIO */}
        {activeTab === 'portfolio' && (
          <section className="space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-6">
              <div>
                <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight text-zinc-50">
                  Portofolio
                </h1>
                <p className="text-sm text-zinc-400 mt-2">
                  Koleksi proyek, modul pembelajaran, dan publikasi yang dapat langsung diperbarui.
                </p>
              </div>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => requireOwner(() => setNewProjectOpen(true))}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${accent.button}`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Proyek</span>
                </button>
              )}
            </div>

            {projects.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800/70 bg-[#141416]/50 px-6 py-16 text-center">
                <p className="text-sm font-medium text-zinc-200">Belum ada proyek portofolio.</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Klik Tambah Proyek atau unggah berkas di tab Berkas lalu jadikan proyek.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {projects.map((project) => (
                  <article
                    key={project.id}
                    className="flex flex-col rounded-2xl bg-[#141416] border border-zinc-800/80 overflow-hidden group"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="aspect-[4/3] w-full overflow-hidden bg-zinc-900 text-left"
                    >
                      <img
                        src={project.image}
                        alt={project.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>

                    <div className="p-5 flex-1 flex flex-col gap-3">
                      <p className="text-xs text-zinc-400 tabular-nums">
                        {project.category} · {project.year}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        className="text-left"
                      >
                        <h2 className="text-base font-semibold text-zinc-100 leading-snug hover:text-white">
                          {project.title}
                        </h2>
                      </button>
                      <p className="text-sm text-zinc-400 leading-relaxed flex-1">
                        {project.description}
                      </p>
                      {project.tags.length > 0 && (
                        <p className="text-xs text-zinc-500 pt-1">
                          {project.tags.join(' · ')}
                        </p>
                      )}

                      <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="text-xs font-medium text-zinc-200 hover:text-white"
                        >
                          Detail Karya
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => {
                              setProjects((prev) => prev.filter((item) => item.id !== project.id));
                              notify(`Proyek "${project.title}" dihapus.`);
                            }}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition-colors"
                            aria-label={`Hapus ${project.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* BLOG */}
        {activeTab === 'blog' && (
          <section className="space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-6">
              <div>
                <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight text-zinc-50">
                  Blog &amp; Tulisan
                </h1>
                <p className="text-sm text-zinc-400 mt-2">
                  Catatan seputar penulisan teknis, pengembangan web, dan proses kreatif.
                </p>
              </div>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => requireOwner(() => setNewBlogOpen(true))}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${accent.button}`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Tulis Artikel</span>
                </button>
              )}
            </div>

            {selectedBlog ? (
              <article className="max-w-3xl space-y-6">
                <button
                  type="button"
                  onClick={() => setSelectedBlog(null)}
                  className="text-xs font-medium text-zinc-400 hover:text-zinc-100"
                >
                  ← Kembali ke daftar artikel
                </button>
                <div className="space-y-3 border-b border-zinc-800/80 pb-6">
                  <p className="text-xs text-zinc-400">
                    {selectedBlog.category} · {selectedBlog.date} · {selectedBlog.readTime}
                  </p>
                  <h2 className="font-serif text-3xl md:text-4xl font-medium text-zinc-50 leading-tight">
                    {selectedBlog.title}
                  </h2>
                </div>
                <div className="text-base text-zinc-300 leading-8 whitespace-pre-line">
                  {selectedBlog.content}
                </div>
              </article>
            ) : blogs.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800/70 bg-[#141416]/50 px-6 py-16 text-center">
                <p className="text-sm font-medium text-zinc-200">Belum ada artikel yang diterbitkan.</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Klik Tulis Artikel untuk menambahkan tulisan pertama Anda.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/80 border-b border-zinc-800/80">
                {blogs.map((blog) => (
                  <article
                    key={blog.id}
                    className="py-7 flex flex-col md:flex-row md:items-start justify-between gap-6 group"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedBlog(blog)}
                      className="flex-1 text-left space-y-2"
                    >
                      <p className="text-xs text-zinc-400 tabular-nums">
                        {blog.category} · {blog.date} · {blog.readTime}
                      </p>
                      <h2 className="font-serif text-xl md:text-2xl font-medium text-zinc-100 group-hover:text-white leading-snug">
                        {blog.title}
                      </h2>
                      <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
                        {blog.excerpt}
                      </p>
                    </button>

                    <div className="flex items-center gap-3 shrink-0 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedBlog(blog)}
                        className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${accent.text} hover:underline`}
                      >
                        <span>Baca</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setBlogs((prev) => prev.filter((item) => item.id !== blog.id));
                            notify(`Artikel "${blog.title}" dihapus.`);
                          }}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-900 transition-colors"
                          aria-label={`Hapus ${blog.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* BERKAS / UPLOAD (Locked in Free Mode; unlocked via Admin, Full Access 500k/mo, or Paket Berkas) */}
        {activeTab === 'files' &&
          (canUseFiles ? (
            <FileVault
              files={files}
              cvFileId={profile.cvFileId}
              theme={theme}
              onAddFiles={handleAddFiles}
              onDeleteFile={handleDeleteFile}
              onSetCvFile={handleSetCvFile}
              onPromoteToProject={handlePromoteFileToProject}
              onNotify={notify}
            />
          ) : (
            <section className="max-w-lg mx-auto rounded-2xl bg-[#141416] border border-zinc-800/80 p-8 md:p-10 text-center space-y-5">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                <Lock className="w-5 h-5 text-amber-400" />
              </div>
              <div className="space-y-2">
                <h1 className="font-serif text-2xl text-zinc-50">
                  {!user
                    ? 'Masuk untuk Mengakses Berkas'
                    : !user.emailVerified
                    ? 'Verifikasi Email Akun Anda'
                    : 'Fitur Upload & Berkas Terkunci'}
                </h1>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {!user || !user.emailVerified
                    ? 'Mode gratis memberi 200 token hanya untuk tes Skill 1 Python (90 kredit/tanya). Fitur Berkas terkunci kecuali membeli item ini atau Full Akses.'
                    : 'Mode gratis tidak memberi hak mencoba Upload & Berkas. Beli item Berkas untuk membuka fitur ini saja, atau aktifkan Full Akses bulanan.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {!isVerifiedUser ? (
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(true)}
                    className={`px-5 py-2.5 rounded-lg text-xs font-semibold transition-colors ${accent.button}`}
                  >
                    {user ? 'Cek Status Akun' : 'Login Google'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={buyingSkillId === 'files'}
                      onClick={() => void handleBuySkill('files', 'Rp 100.000')}
                      className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 ${accent.button}`}
                    >
                      {buyingSkillId === 'files'
                        ? 'Mengaktifkan...'
                        : 'Beli Item Berkas (Rp 100.000)'}
                    </button>
                    <button
                      type="button"
                      disabled={buyingSkillId === 'full_access'}
                      onClick={() => void handleActivateFullAccess()}
                      className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-zinc-950 transition-colors disabled:opacity-60"
                    >
                      Full Akses ({FULL_ACCESS_MONTHLY_PRICE})
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleViewCatalog}
                  className="px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200"
                >
                  Lihat Katalog
                </button>
              </div>
            </section>
          ))}

        {/* STUDIO GAME 3D (Locked in Free Mode; unlocked via Admin, Full Access 500k/mo, or Paket Studio 3D) */}
        {activeTab === 'studio' &&
          (canUseStudio ? (
            <GameStudio3D
              accentButtonClass={accent.button}
              isOwner={isOwner}
              isSignedIn={isVerifiedUser}
              onViewCatalog={handleViewCatalog}
              onLoginClick={() => setLoginModalOpen(true)}
              onNotify={notify}
            />
          ) : (
            <section className="max-w-lg mx-auto rounded-2xl bg-[#141416] border border-zinc-800/80 p-8 md:p-10 text-center space-y-5">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                <Lock className="w-5 h-5 text-amber-400" />
              </div>
              <div className="space-y-2">
                <h1 className="font-serif text-2xl text-zinc-50">
                  {!user
                    ? 'Masuk untuk Studio Game 3D'
                    : !user.emailVerified
                    ? 'Verifikasi Email Akun Anda'
                    : 'Studio Game 3D Terkunci'}
                </h1>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Mode gratis memberi 200 token hanya untuk tes Skill 1 Python (90 kredit/tanya). Studio Game 3D terkunci untuk pengguna lain kecuali membeli Paket Studio 3D atau Full Akses ({FULL_ACCESS_MONTHLY_PRICE}).
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {!isVerifiedUser ? (
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(true)}
                    className={`px-5 py-2.5 rounded-lg text-xs font-semibold transition-colors ${accent.button}`}
                  >
                    {user ? 'Cek Status Akun' : 'Login Google'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={buyingSkillId === 'gamedev'}
                      onClick={() => void handleBuySkill('gamedev', 'Rp 250.000')}
                      className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 ${accent.button}`}
                    >
                      {buyingSkillId === 'gamedev'
                        ? 'Mengaktifkan...'
                        : 'Beli Studio 3D (Rp 250.000)'}
                    </button>
                    <button
                      type="button"
                      disabled={buyingSkillId === 'full_access'}
                      onClick={() => void handleActivateFullAccess()}
                      className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-zinc-950 transition-colors disabled:opacity-60"
                    >
                      Full Akses ({FULL_ACCESS_MONTHLY_PRICE})
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleViewCatalog}
                  className="px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200"
                >
                  Lihat Katalog
                </button>
              </div>
            </section>
          ))}

        {/* GMAIL (Locked in Free Mode; unlocked via Admin, Full Access 500k/mo, or Paket Gmail) */}
        {activeTab === 'gmail' &&
          (canUseGmail ? (
            <GmailPanel
              user={user}
              authReady={authReady}
              gmailToken={gmailToken}
              signingIn={signingIn}
              accentButtonClass={accent.button}
              onConnectGmail={handleSignIn}
              onOpenApkLoginModal={() => setLoginModalOpen(true)}
              onNotify={notify}
            />
          ) : (
            <section className="max-w-lg mx-auto rounded-2xl bg-[#141416] border border-zinc-800/80 p-8 md:p-10 text-center space-y-5">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                <Lock className="w-5 h-5 text-amber-400" />
              </div>
              <div className="space-y-2">
                <h1 className="font-serif text-2xl text-zinc-50">
                  {!user
                    ? 'Masuk untuk Integrasi Gmail'
                    : !user.emailVerified
                    ? 'Verifikasi Email Akun Anda'
                    : 'Fitur Gmail Workspace Terkunci'}
                </h1>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Mode gratis memberi 200 token hanya untuk tes Skill 1 Python (90 kredit/tanya). Fitur Gmail Workspace terkunci kecuali membeli item Gmail atau Full Akses ({FULL_ACCESS_MONTHLY_PRICE}).
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {!isVerifiedUser ? (
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(true)}
                    className={`px-5 py-2.5 rounded-lg text-xs font-semibold transition-colors ${accent.button}`}
                  >
                    {user ? 'Cek Status Akun' : 'Login Google'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={buyingSkillId === 'gmail'}
                      onClick={() => void handleBuySkill('gmail', 'Rp 125.000')}
                      className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 ${accent.button}`}
                    >
                      {buyingSkillId === 'gmail'
                        ? 'Mengaktifkan...'
                        : 'Beli Item Gmail (Rp 125.000)'}
                    </button>
                    <button
                      type="button"
                      disabled={buyingSkillId === 'full_access'}
                      onClick={() => void handleActivateFullAccess()}
                      className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-zinc-950 transition-colors disabled:opacity-60"
                    >
                      Full Akses ({FULL_ACCESS_MONTHLY_PRICE})
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleViewCatalog}
                  className="px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200"
                >
                  Lihat Katalog
                </button>
              </div>
            </section>
          ))}

        {/* KONTAK */}
        {activeTab === 'contact' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight text-zinc-50">
                Hubungi Saya
              </h1>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Terbuka untuk kolaborasi penulisan teknis, pengembangan modul edukasi, maupun diskusi proyek web.
              </p>
              <div className="space-y-3 pt-4 border-t border-zinc-800/80 text-sm">
                <div>
                  <p className="text-xs text-zinc-500">Email</p>
                  <p className="text-zinc-200 mt-0.5">{profile.email}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Lokasi</p>
                  <p className="text-zinc-200 mt-0.5">{profile.location}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-[#141416] border border-zinc-800/80 p-6 md:p-8">
              {contactSent ? (
                <div className="py-10 space-y-4">
                  <h2 className="font-serif text-2xl text-zinc-50">Pesan terkirim</h2>
                  <p className="text-sm text-zinc-400">
                    Terima kasih sudah menghubungi {profile.name}. Pesan Anda sudah tersimpan dengan aman.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSent(false)}
                    className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100"
                  >
                    Kirim Pesan Lain
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                        Nama
                      </label>
                      <input
                        type="text"
                        required
                        value={contactForm.name}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, name: e.target.value })
                        }
                        placeholder="Nama lengkap"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={contactForm.email}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, email: e.target.value })
                        }
                        placeholder="nama@domain.com"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Pesan
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={contactForm.message}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, message: e.target.value })
                      }
                      placeholder="Ceritakan kebutuhan proyek atau pesan Anda..."
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors ${accent.button}`}
                  >
                    <Send className="w-4 h-4" />
                    <span>Kirim Pesan</span>
                  </button>
                </form>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Footer with Instagram & Telegram social links & discreet hidden console trigger */}
      <footer className="border-t border-zinc-800/80 mt-auto">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-6 text-xs text-zinc-400">
            <a
              href={
                /^https?:\/\//i.test(profile.socials.instagram)
                  ? profile.socials.instagram
                  : `https://${profile.socials.instagram}`
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 hover:text-zinc-100 transition-colors"
            >
              <Instagram className="w-4 h-4" />
              <span>Instagram</span>
            </a>
            <a
              href={
                /^https?:\/\//i.test(profile.socials.telegram)
                  ? profile.socials.telegram
                  : `https://${profile.socials.telegram}`
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 hover:text-zinc-100 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Telegram</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
            <span>
              © {new Date().getFullYear()} {profile.siteName}
            </span>
            <a
              href="/app.zip"
              download="app.zip"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-800 bg-[#141416] text-xs text-zinc-300 hover:text-zinc-100 hover:border-zinc-700 transition-colors whitespace-nowrap"
              aria-label="Unduh app.zip siap build untuk AppMint"
              title="Unduh app.zip (index.html & package.json di root)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>app.zip</span>
            </a>
            <button
              type="button"
              onClick={() => setBgModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-800 bg-[#141416] text-xs text-zinc-300 hover:text-zinc-100 hover:border-zinc-700 transition-colors whitespace-nowrap"
              aria-label="Atur tampilan dan background bumi berputar"
              title="Tampilan & Background Bumi Berputar"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Tampilan</span>
            </button>
            <button
              type="button"
              onClick={() => setTerminalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-800 bg-[#141416] text-xs text-zinc-300 hover:text-zinc-100 hover:border-zinc-700 transition-colors whitespace-nowrap"
              aria-label="Buka terminal dan Coby"
              title="Terminal & Coby (Ctrl + `)"
            >
              <TerminalSquare className="w-3.5 h-3.5" />
              <span>Terminal</span>
            </button>
          </div>
        </div>
      </footer>
      </div>

      {/* Project Detail Lightbox */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#141416] border border-zinc-800 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/10] bg-zinc-900 overflow-hidden">
              <img
                src={selectedProject.image}
                alt={selectedProject.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="absolute top-3 right-3 p-2 rounded-lg bg-black/70 text-zinc-100 hover:bg-black"
                aria-label="Tutup detail proyek"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div>
                <p className="text-xs text-zinc-400 tabular-nums">
                  {selectedProject.category} · {selectedProject.year}
                </p>
                <h3 className="font-serif text-2xl font-medium text-zinc-50 mt-1">
                  {selectedProject.title}
                </h3>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {selectedProject.description}
              </p>
              {selectedProject.tags.length > 0 && (
                <p className="text-xs text-zinc-500">{selectedProject.tags.join(' · ')}</p>
              )}
              <div className="pt-3 flex flex-wrap items-center gap-3">
                {selectedProject.attachedFileId && (() => {
                  const attached = files.find((f) => f.id === selectedProject.attachedFileId);
                  if (!attached) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => triggerDownload(attached.dataUrl, attached.name)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium ${accent.button}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh {attached.name}</span>
                    </button>
                  );
                })()}
                {selectedProject.link && selectedProject.link !== '#' && (
                  <a
                    href={selectedProject.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100"
                  >
                    <span>Buka Tautan</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Project Modal */}
      {newProjectOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNewProjectOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#141416] border border-zinc-800 p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-100">Tambah Proyek Baru</h2>
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Judul Proyek
                </label>
                <input
                  type="text"
                  required
                  value={projectForm.title}
                  onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={projectForm.category}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, category: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Tahun
                  </label>
                  <input
                    type="text"
                    value={projectForm.year}
                    onChange={(e) => setProjectForm({ ...projectForm, year: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Gambar Sampul
                </label>
                <div className="flex items-center gap-3">
                  <img
                    src={projectForm.image}
                    alt="Pratinjau sampul"
                    className="w-16 h-12 rounded-lg object-cover bg-zinc-900 border border-zinc-800"
                  />
                  <input
                    ref={projectImgRef}
                    type="file"
                    onChange={(e) => void handleProjectImageUpload(e)}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => projectImgRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Gambar</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Deskripsi
                </label>
                <textarea
                  rows={3}
                  value={projectForm.description}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Topik (pisahkan koma)
                  </label>
                  <input
                    type="text"
                    placeholder="React, Menulis, UI"
                    value={projectForm.tags}
                    onChange={(e) => setProjectForm({ ...projectForm, tags: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Tautan Proyek
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={projectForm.link}
                    onChange={(e) => setProjectForm({ ...projectForm, link: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewProjectOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-lg text-xs font-medium ${accent.button}`}
                >
                  Simpan Proyek
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Blog Modal */}
      {newBlogOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNewBlogOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#141416] border border-zinc-800 p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-100">Tulis Artikel Baru</h2>
              <button
                type="button"
                onClick={() => setNewBlogOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBlog} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Judul Artikel
                </label>
                <input
                  type="text"
                  required
                  value={blogForm.title}
                  onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Kategori
                </label>
                <input
                  type="text"
                  value={blogForm.category}
                  onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-zinc-400">Isi Artikel</label>
                  <button
                    type="button"
                    disabled={generatingBlog}
                    onClick={() => void handleGenerateBlogDraft()}
                    className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{generatingBlog ? 'Coby menyusun...' : 'Minta Coby buatkan draf'}</span>
                  </button>
                </div>
                <textarea
                  rows={8}
                  required
                  value={blogForm.content}
                  onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-500 leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewBlogOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-lg text-xs font-medium ${accent.button}`}
                >
                  Terbitkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Editor Modal (owner only) */}
      {editorOpen && isOwner && (
        <ProfileEditor
          profile={profile}
          theme={theme}
          onSave={handleSaveProfile}
          onClose={() => setEditorOpen(false)}
          onExportBackup={handleExportBackup}
          onResetDefaults={handleResetDefaults}
          onNotify={notify}
          getAuthToken={getAuthToken}
        />
      )}

      {/* Terminal & Coby Skills */}
      <HiddenTerminal
        open={terminalOpen}
        initialSkill={terminalInitialSkill}
        onClose={() => setTerminalOpen(false)}
        user={user}
        authReady={authReady}
        isOwner={isOwner}
        purchasedSkills={purchasedSkills}
        hasFullAccess={hasFullAccess}
        trialCredits={trialCredits}
        onConsumeTrialCredits={handleConsumeTrialCredits}
        onBuySkill={(skillId, priceLabel) => {
          void handleBuySkill(skillId, priceLabel);
        }}
        onActivateFullAccess={() => {
          void handleActivateFullAccess();
        }}
        onOpenCatalog={() => {
          setTerminalOpen(false);
          handleViewCatalog();
        }}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        profile={profile}
        projects={projects}
        blogs={blogs}
        files={files}
        messages={messages}
        theme={theme}
        onNavigate={handleNavigate}
        onChangeTheme={setTheme}
        onExportBackup={handleExportBackup}
        onNotify={notify}
      />

      {/* Dedicated Universal Login Modal */}
      {loginModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLoginModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#141416] border border-zinc-800 p-6 sm:p-8 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl object-cover object-center border border-zinc-800"
                />
                <div>
                  <h2 className="font-serif text-xl text-zinc-50 leading-tight">
                    Masuk ke {profile.siteName}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Semua Pengguna Google &amp; Admin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                aria-label="Tutup menu login"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#0A0A0B] border border-zinc-800/80 p-3.5 space-y-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-blue-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Mode Gratis: 200 token tes Python (90 kredit/tanya)</span>
              </p>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Fitur lain terkunci (buka satuan atau Full Akses {FULL_ACCESS_MONTHLY_PRICE}). Admin (<span className="font-mono text-zinc-200">{OWNER_EMAIL}</span>) gratis penuh tanpa batas.
              </p>
            </div>

            <OwnerLoginForm
              user={user}
              isOwner={isOwner}
              signingIn={signingIn}
              authReady={authReady}
              buttonClassName={accent.button}
              onGoogleSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onViewCatalog={handleViewCatalog}
              onEmailSuccess={(signedUser) => {
                if (isVerifiedOwner(signedUser)) {
                  setLoginModalOpen(false);
                  notify('Berhasil masuk sebagai Admin Web Aridop. Semua fitur & skill gratis.');
                } else if (signedUser.emailVerified) {
                  setLoginModalOpen(false);
                  notify(
                    `Berhasil masuk sebagai ${signedUser.email ?? 'Pengguna'}. Mode Gratis: 200 token tes Python aktif.`
                  );
                }
              }}
              onNotify={notify}
            />
          </div>
        </div>
      )}

      {/* Background & Rotating 3D Earth Settings Modal */}
      <BackgroundSettingsModal
        open={bgModalOpen}
        onClose={() => setBgModalOpen(false)}
        settings={background}
        theme={theme}
        onChangeSettings={setBackground}
        onChangeTheme={setTheme}
        onNotify={notify}
      />

      {/* APK Auth Bridge Modal (?apk_auth=1 in Browser -> Return Token to Android APK) */}
      {apkAuthOverlayOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setApkAuthOverlayOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#141416] border border-zinc-800 p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl text-zinc-50">
                  Hubungkan Login Google ke APK
                </h2>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  Masuk dengan akun Google apa saja (Pengguna atau Admin) di browser ini, lalu ketuk Buka Kembali di APK atau salin kodenya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApkAuthOverlayOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                aria-label="Tutup jembatan login APK"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!apkBridgeCode ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleSignIn()}
                  className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 ${accent.button}`}
                >
                  {signingIn
                    ? 'Membuka login Google...'
                    : user
                    ? 'Ambil Kode Login Google Baru'
                    : 'Login Google untuk APK'}
                </button>
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  Berlaku untuk semua akun Google. Akun <span className="font-mono text-zinc-300">{OWNER_EMAIL}</span> otomatis mendapat akses Admin penuh gratis.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#0A0A0B] border border-emerald-500/30 p-3 text-xs text-emerald-300">
                  Kode login APK siap dipakai!
                </div>
                <a
                  href={`com.apk.heckking://auth?token=${encodeURIComponent(apkBridgeCode)}`}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors ${accent.button}`}
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Buka Kembali di APK Web Aridop</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      ?.writeText(apkBridgeCode)
                      .then(() => notify('Kode login APK disalin! Tempel di kolom login APK.'))
                      .catch(() => notify('Salin teks kode di kotak bawah secara manual.', 'error'));
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Kode Login APK</span>
                </button>
                <textarea
                  readOnly
                  rows={3}
                  value={apkBridgeCode}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full px-3 py-2 text-[11px] font-mono rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-300"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quiet Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#18181B] border border-zinc-700 text-xs font-medium text-zinc-100 shadow-xl">
          <span className={toast.kind === 'error' ? 'text-rose-400' : 'text-zinc-100'}>
            {toast.message}
          </span>
        </div>
      )}
    </div>
  );
}
