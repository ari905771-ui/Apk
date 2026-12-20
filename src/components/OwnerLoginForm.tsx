import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Lock, MailCheck, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  OWNER_EMAIL,
  getAuthErrorMessage,
  sendOwnerVerificationEmail,
  signInWithEmailPassword,
} from '../lib/firebase';

interface OwnerLoginFormProps {
  user: User | null;
  isOwner: boolean;
  signingIn: boolean;
  authReady: boolean;
  buttonClassName?: string;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onEmailSuccess?: (user: User) => void;
  onViewCatalog?: () => void;
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

export function OwnerLoginForm({
  user,
  isOwner,
  signingIn,
  authReady,
  buttonClassName = 'bg-zinc-100 hover:bg-white text-zinc-950',
  onGoogleSignIn,
  onSignOut,
  onEmailSuccess,
  onViewCatalog,
  onNotify,
}: OwnerLoginFormProps) {
  const [email, setEmail] = useState(OWNER_EMAIL);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isUnverifiedOwnerEmail =
    Boolean(user) &&
    !isOwner &&
    (user?.email ?? '').toLowerCase() === OWNER_EMAIL.toLowerCase() &&
    user?.emailVerified === false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password) {
      setFormError('Email dan kata sandi wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      const cred = await signInWithEmailPassword(email, password);
      setPassword('');
      onEmailSuccess?.(cred.user);
    } catch (err) {
      const message = getAuthErrorMessage(err);
      setFormError(message);
      onNotify(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendVerify = async () => {
    if (!user) return;
    setSendingVerify(true);
    try {
      await sendOwnerVerificationEmail(user);
      onNotify('Link verifikasi dikirim ke email Anda. Klik link tersebut lalu muat ulang.');
    } catch {
      onNotify('Gagal mengirim email verifikasi. Coba beberapa saat lagi.', 'error');
    } finally {
      setSendingVerify(false);
    }
  };

  const roleSensor = !authReady
    ? {
        label: 'Memeriksa status akun...',
        detail: 'Menyinkronkan sesi autentikasi',
        tone: 'border-zinc-800 bg-[#0A0A0B] text-zinc-400',
        isAdmin: false,
      }
    : isOwner
    ? {
        label: 'Status Akun: ADMIN (Pemilik)',
        detail: `${user?.email ?? OWNER_EMAIL} · Akses penuh tanpa biaya`,
        tone: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
        isAdmin: true,
      }
    : isUnverifiedOwnerEmail
    ? {
        label: 'Status Akun: Menunggu Verifikasi',
        detail: `${user?.email} · Verifikasi email diperlukan untuk akses admin`,
        tone: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
        isAdmin: false,
      }
    : user
    ? {
        label: 'Status Akun: BUKAN ADMIN',
        detail: `${user.email} · Fitur pemilik dikunci; bahan & aset berbayar`,
        tone: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
        isAdmin: false,
      }
    : {
        label: 'Status Akun: Pengunjung (Bukan Admin)',
        detail: 'Masuk sebagai admin untuk akses penuh, atau beli bahan di katalog.',
        tone: 'border-zinc-800 bg-[#0A0A0B] text-zinc-300',
        isAdmin: false,
      };

  return (
    <div className="space-y-4">
      {/* Live Account Role Sensor */}
      <div className={`rounded-xl border p-3.5 text-left space-y-1 ${roleSensor.tone}`}>
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
          {roleSensor.isAdmin ? (
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{roleSensor.label}</span>
        </p>
        <p className="text-[11px] opacity-85 break-all leading-relaxed">{roleSensor.detail}</p>
      </div>

      {isUnverifiedOwnerEmail && user ? (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={sendingVerify}
            onClick={() => void handleSendVerify()}
            className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 ${buttonClassName}`}
          >
            <MailCheck className="w-4 h-4" />
            <span>{sendingVerify ? 'Mengirim...' : 'Kirim Link Verifikasi Email'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full py-2 px-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100 transition-colors"
          >
            Sudah Verifikasi? Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="w-full py-2 px-4 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            Keluar &amp; Ganti Akun
          </button>
        </div>
      ) : user && !isOwner ? (
        <div className="space-y-2.5">
          {onViewCatalog && (
            <button
              type="button"
              onClick={onViewCatalog}
              className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors ${buttonClassName}`}
            >
              Lihat Katalog &amp; Harga Bahan
            </button>
          )}
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="w-full py-2.5 px-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 transition-colors"
          >
            Keluar &amp; Ganti ke Akun Admin
          </button>
        </div>
      ) : (
        <>
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-left">
            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                Email Akun
              </label>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@domain.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi akun"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0A0A0B] border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
              />
            </div>

            {formError && (
              <p className="text-xs text-rose-400 leading-relaxed">{formError}</p>
            )}

            <button
              type="submit"
              disabled={submitting || signingIn || !authReady}
              className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 ${buttonClassName}`}
            >
              <Lock className="w-4 h-4" />
              <span>
                {!authReady
                  ? 'Memeriksa sesi...'
                  : submitting
                  ? 'Memeriksa akun...'
                  : 'Masuk dengan Email & Sandi'}
              </span>
            </button>
          </form>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-800" />
            <span className="text-[11px] text-zinc-500">atau</span>
            <div className="h-px flex-1 bg-zinc-800" />
          </div>

          <button
            type="button"
            disabled={submitting || signingIn || !authReady}
            onClick={() => void onGoogleSignIn()}
            className="w-full py-2.5 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-100 transition-colors disabled:opacity-60"
          >
            {signingIn ? 'Membuka login Google...' : 'Masuk dengan Google'}
          </button>
        </>
      )}
    </div>
  );
}
