import React, { useState } from 'react';
import { User, Mail, Cpu, Calendar, CheckCircle2, AlertCircle } from 'lucide-react';
import { authFetch } from '../../utils/api';

interface CustomerProfileProps {
  isDark: boolean;
  currentUser: any;
  onUserUpdated: (user: any) => void;
}

export const CustomerProfilePage: React.FC<CustomerProfileProps> = ({
  isDark,
  currentUser,
  onUserUpdated,
}) => {
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await authFetch('/api/customer/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message || 'Failed to update profile.');
        return;
      }
      localStorage.setItem('grid_user', JSON.stringify(json.user));
      onUserUpdated(json.user);
      setSuccess('Profile updated in MySQL successfully.');
    } catch {
      setError('Unable to reach server.');
    } finally {
      setSaving(false);
    }
  };

  const cardBg = isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm';

  return (
    <div className="max-w-2xl space-y-6">
      <div className={`p-6 rounded-2xl border ${cardBg}`}>
        <h2 className="text-base font-bold mb-1">My Customer Profile</h2>
        <p className="text-xs text-slate-400 mb-6">
          Manage your personal contact information. Meter assignment and account role are managed by your grid administrator.
        </p>

        {success && (
          <div className="mb-4 p-3 rounded-xl bg-[#2EB67D]/15 border border-[#2EB67D]/30 text-[#2EB67D] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{success}</span>
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#E5484D]/15 border border-[#E5484D]/30 text-[#E5484D] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Username</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-black/20 border border-white/10 text-slate-300 font-mono">
                <User className="w-3.5 h-3.5 text-slate-500" />
                <span>{currentUser?.username}</span>
              </div>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Assigned Smart Meter</label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-black/20 border border-white/10 text-[#2F80ED] font-mono font-bold">
                <Cpu className="w-3.5 h-3.5" />
                <span>{currentUser?.assigned_meter_id || 'M10001'}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-white/15 text-white focus:outline-none focus:border-[#2F80ED]"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-black/30 border border-white/15 text-white focus:outline-none focus:border-[#2F80ED]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                Registered:{' '}
                {currentUser?.created_at ? new Date(currentUser.created_at).toLocaleDateString() : 'Active'}
              </span>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#2F80ED] hover:bg-[#1E6FE0] text-white font-semibold transition disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
