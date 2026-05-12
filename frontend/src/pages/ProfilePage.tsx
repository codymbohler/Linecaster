// src/pages/ProfilePage.tsx
import { useState, FormEvent, useRef, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { User, Mail, AtSign, Loader2, Check, LogOut, Trash2, Shield, Palette, RotateCcw, Zap } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/lib/api';
import { useNavigate } from 'react-router-dom';
import { formatFullDate } from '@/lib/utils';
import {
  saveAccentColor, resetAccentColor, getSavedAccentColor,
  PRESET_COLORS, DEFAULT_ACCENT,
  isPartyMode, getPartySpeed, startPartyMode, stopPartyMode,
  setPartySpeed, subscribeToParty,
} from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(255 * x).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-surface-2 border border-border rounded-2xl px-5 py-4">
      <p className="text-2xl font-display font-700 text-text-primary">{value}</p>
      <p className="text-xs text-text-muted mt-1 font-mono uppercase tracking-wider">{label}</p>
    </div>
  );
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, logout, updateUser } = useAuthStore();

  const [username, setUsername] = useState(user?.username || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [accentColor, setAccentColor] = useState(getSavedAccentColor());
  const colorInputRef = useRef<HTMLInputElement>(null);
  const [partyMode, setPartyMode] = useState(isPartyMode());
  const [partySpeed, setPartySpeedState] = useState(getPartySpeed());

  // Subscribe to global party mode changes so the UI stays in sync
  useEffect(() => {
    const unsub = subscribeToParty((active, color) => {
      setPartyMode(active);
      setAccentColor(color);
    });
    return unsub;
  }, []);

  const togglePartyMode = () => {
    if (partyMode) {
      stopPartyMode();
      setAccentColor(getSavedAccentColor());
    } else {
      startPartyMode(partySpeed);
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPartySpeedState(speed);
    setPartySpeed(speed);
  };

  const isDirty = username !== user?.username;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isDirty || !username.trim()) return;
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
      setError('Username must be 3–30 characters: letters, numbers, underscores only.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await authApi.updateMe({ username: username.trim() });
      updateUser(res.data.user);
      qc.invalidateQueries({ queryKey: ['me'] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const avatarLetter = user?.username?.[0]?.toUpperCase() || '?';

  return (
    <div className="px-8 py-8 max-w-2xl mx-auto animate-fade-in">
      <h1 className="font-display font-700 text-2xl text-text-primary mb-8">Profile</h1>

      {/* Avatar + identity */}
      <div className="flex items-center gap-5 mb-8">
        <div className="w-20 h-20 rounded-full bg-accent/20 border border-accent/20 flex items-center justify-center flex-shrink-0">
          <span className="text-3xl font-display font-700 text-accent">{avatarLetter}</span>
        </div>
        <div>
          <p className="font-display font-600 text-xl text-text-primary">{user?.username}</p>
          <p className="text-sm text-text-muted mt-0.5">{user?.email}</p>
          <p className="text-xs text-text-muted mt-1 font-mono">
            Member since {formatFullDate(user?.created_at)}
          </p>
        </div>
      </div>

      {/* Edit form */}
      <div className="bg-surface-1 border border-border rounded-2xl p-6 mb-6">
        <h2 className="font-display font-600 text-base text-text-primary mb-5 flex items-center gap-2">
          <User className="w-4 h-4 text-text-muted" />
          Account Details
        </h2>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Email (read-only) */}
          <div>
            <label className="block text-xs font-mono text-text-muted uppercase tracking-wider mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <input
                type="email"
                value={user?.email || ''}
                readOnly
                className="w-full bg-surface-3/50 border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-text-muted cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-text-muted mt-1.5 ml-1">Email cannot be changed.</p>
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-mono text-text-muted uppercase tracking-wider mb-1.5">
              Username
            </label>
            <div className="relative">
              <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <input
                type="text"
                value={username}
                onChange={(e) => { setUsername(e.target.value.toLowerCase()); setError(''); setSaved(false); }}
                placeholder="your_username"
                maxLength={30}
                className="w-full bg-surface-3 border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent/40 focus:ring-1 focus:ring-accent/20 transition-all"
              />
            </div>
          </div>

          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving || !isDirty || !username.trim()}
              className="flex items-center gap-2 px-5 py-2.5 bg-accent text-black text-sm font-display font-600 rounded-xl hover:bg-accent-dim active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              {saving ? (
                <><Loader2 className="w-4 h-4 animate-spin" />Saving…</>
              ) : saved ? (
                <><Check className="w-4 h-4" />Saved!</>
              ) : (
                'Save changes'
              )}
            </button>
            {isDirty && !saving && (
              <button
                type="button"
                onClick={() => { setUsername(user?.username || ''); setError(''); }}
                className="text-sm text-text-muted hover:text-text-secondary transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Theme section */}
      <div className="bg-surface-1 border border-border rounded-2xl p-6 mb-6">
        <h2 className="font-display font-600 text-base text-text-primary mb-4 flex items-center gap-2">
          <Palette className="w-4 h-4 text-text-muted" />
          Accent Color
        </h2>
        <p className="text-sm text-text-secondary mb-5">
          Choose your accent color. This updates the highlights, buttons, and interactive elements across the whole app.
        </p>

        {/* Preset swatches */}
        <div className="flex flex-wrap gap-2.5 mb-5">
          {PRESET_COLORS.map((preset) => (
            <button
              key={preset.value}
              title={preset.label}
              onClick={() => {
                saveAccentColor(preset.value);
                setAccentColor(preset.value);
              }}
              className={cn(
                'w-8 h-8 rounded-full border-2 transition-all hover:scale-110',
                accentColor.toLowerCase() === preset.value.toLowerCase()
                  ? 'border-white scale-110 shadow-lg'
                  : 'border-transparent'
              )}
              style={{ background: preset.value }}
            />
          ))}
        </div>

        {/* Custom color wheel */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => colorInputRef.current?.click()}
              className="w-8 h-8 rounded-full border-2 border-dashed border-white/30 hover:border-white/60 transition-colors flex items-center justify-center overflow-hidden relative"
              title="Custom color"
              style={{ background: PRESET_COLORS.some(p => p.value.toLowerCase() === accentColor.toLowerCase()) ? 'transparent' : accentColor }}
            >
              {PRESET_COLORS.some(p => p.value.toLowerCase() === accentColor.toLowerCase()) && (
                <span className="text-text-muted text-xs">+</span>
              )}
            </button>
            <input
              ref={colorInputRef}
              type="color"
              value={accentColor}
              onChange={(e) => {
                setAccentColor(e.target.value);
                saveAccentColor(e.target.value);
              }}
              className="sr-only"
            />
            <span className="text-xs text-text-muted font-mono">{accentColor.toUpperCase()}</span>
          </div>

          {/* Reset to default */}
          {accentColor.toLowerCase() !== DEFAULT_ACCENT.toLowerCase() && !partyMode && (
            <button
              onClick={() => {
                resetAccentColor();
                setAccentColor(DEFAULT_ACCENT);
              }}
              className="flex items-center gap-1.5 text-xs text-text-muted hover:text-accent transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Reset to default
            </button>
          )}
        </div>

        {/* Party Mode */}
        <div className="mt-5 pt-5 border-t border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Zap className={cn('w-4 h-4 transition-colors', partyMode ? 'text-accent' : 'text-text-muted')} />
              <span className="text-sm font-body font-medium text-text-primary">Party Mode</span>
              {partyMode && (
                <span className="text-xs font-mono text-accent/70 animate-pulse">● LIVE</span>
              )}
            </div>
            <button
              onClick={togglePartyMode}
              className={cn(
                'relative w-11 h-6 rounded-full transition-colors duration-200',
                partyMode ? 'bg-accent' : 'bg-surface-4'
              )}
            >
              <div className={cn(
                'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200',
                partyMode ? 'translate-x-5' : 'translate-x-0.5'
              )} />
            </button>
          </div>
          <p className="text-xs text-text-muted mb-4">
            Cycles through all colors of the rainbow in real time.
          </p>

          {/* Speed slider */}
          <div className={cn('transition-opacity duration-200', partyMode ? 'opacity-100' : 'opacity-40 pointer-events-none')}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-text-secondary">Speed</span>
              <span className="text-xs font-mono text-text-muted">{partySpeed}%</span>
            </div>
            <div className="relative h-5 flex items-center">
              <div className="absolute inset-x-0 h-[5px] rounded-full border border-white/30 overflow-hidden bg-surface-3">
                <div
                  className="h-full rounded-full transition-none"
                  style={{ width: `${partySpeed}%`, background: accentColor }}
                />
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={partySpeed}
                onChange={(e) => handleSpeedChange(Number(e.target.value))}
                className="absolute inset-0 w-full opacity-0 cursor-pointer"
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-xs text-text-muted">Slow</span>
              <span className="text-xs text-text-muted">Fast</span>
            </div>
          </div>
        </div>
      </div>

      {/* Security section */}
      <div className="bg-surface-1 border border-border rounded-2xl p-6 mb-6">
        <h2 className="font-display font-600 text-base text-text-primary mb-4 flex items-center gap-2">
          <Shield className="w-4 h-4 text-text-muted" />
          Security
        </h2>
        <p className="text-sm text-text-secondary mb-4">
          Your account is secured with a hashed password. Password changes are not yet supported in this version — contact your admin if needed.
        </p>
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-3 border border-border">
          <div className="w-2 h-2 rounded-full bg-accent flex-shrink-0" />
          <p className="text-xs text-text-secondary font-mono">Password authentication active</p>
        </div>
      </div>

      {/* Danger zone */}
      <div className="bg-surface-1 border border-red-500/15 rounded-2xl p-6">
        <h2 className="font-display font-600 text-base text-red-400/80 mb-4 flex items-center gap-2">
          <Trash2 className="w-4 h-4" />
          Danger Zone
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-3 border-b border-border">
            <div>
              <p className="text-sm font-medium text-text-primary">Sign out</p>
              <p className="text-xs text-text-muted mt-0.5">Sign out of your account on this device.</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm text-text-secondary hover:text-text-primary hover:border-white/20 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium text-text-primary">Delete account</p>
              <p className="text-xs text-text-muted mt-0.5">Permanently delete your account and all data. This cannot be undone.</p>
            </div>
            <button
              onClick={() => alert('Account deletion is not available in this version.')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-red-500/20 text-sm text-red-400/70 hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/5 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
