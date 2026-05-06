// src/pages/ProfilePage.tsx
import { useState, FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { User, Mail, AtSign, Loader2, Check, LogOut, Trash2, Shield } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/lib/api';
import { useNavigate } from 'react-router-dom';
import { formatFullDate } from '@/lib/utils';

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
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-accent/30 to-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0">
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
