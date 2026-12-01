import React, { useEffect, useState } from 'react';
import { Users, Cpu, Trash2, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { authFetch } from '../utils/api';

export const CustomerManagementPage: React.FC<{ isDark: boolean; currentUserId: number }> = ({
  isDark,
  currentUserId,
}) => {
  const [users, setUsers] = useState<any[]>([]);
  const [meters, setMeters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/customers');
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to load users.');
      setUsers(json.users || []);
      setMeters(json.available_meters || []);
    } catch (e: any) {
      setFeedback({ type: 'err', msg: e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateUser = async (id: number, updates: { assigned_meter_id?: string | null; role?: string }) => {
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/customers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Update failed.');
      setUsers((prev) => prev.map((u) => (u.id === id ? json.user : u)));
      setFeedback({ type: 'ok', msg: `Updated account '${json.user.username}' in MySQL.` });
    } catch (e: any) {
      setFeedback({ type: 'err', msg: e.message });
    }
  };

  const handleDeleteUser = async (id: number, username: string) => {
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/customers/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Delete failed.');
      setUsers((prev) => prev.filter((u) => u.id !== id));
      setFeedback({ type: 'ok', msg: `Removed user '${username}'.` });
    } catch (e: any) {
      setFeedback({ type: 'err', msg: e.message });
    }
  };

  const cardBg = isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm';

  return (
    <div className="space-y-6">
      <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardBg}`}>
        <div className="flex items-center gap-3">
          <Users className="w-5 h-5 text-[#2F80ED]" />
          <div>
            <h2 className="text-base font-bold">Customer &amp; Smart Meter Management</h2>
            <p className="text-xs text-slate-400">
              Assign smart meters, manage roles, and audit registered accounts in MySQL (`bigdata.users`).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-[#2F80ED]/15 text-[#2F80ED] font-semibold">
            {users.filter((u) => u.role === 'customer').length} Customers
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#2EB67D]/15 text-[#2EB67D] font-semibold">
            {users.filter((u) => u.role === 'admin').length} Admins
          </span>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[#2EB67D]/15 border-[#2EB67D]/30 text-[#2EB67D]'
              : 'bg-[#E5484D]/15 border-[#E5484D]/30 text-[#E5484D]'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.msg}</span>
        </div>
      )}

      <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-black/20 text-slate-400 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Full Name</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Assigned Smart Meter</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    Loading user accounts from MySQL...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3 font-mono text-slate-400">#{u.id}</td>
                    <td className="px-4 py-3 font-semibold">{u.name || '—'}</td>
                    <td className="px-4 py-3 font-mono text-[#2F80ED]">{u.username || '—'}</td>
                    <td className="px-4 py-3 text-slate-300">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        disabled={u.id === currentUserId}
                        onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                        className="px-2 py-1 rounded-lg bg-black/30 border border-white/15 text-xs focus:outline-none disabled:opacity-50"
                      >
                        <option value="customer">customer</option>
                        <option value="admin">admin</option>
                        <option value="operator">operator</option>
                        <option value="viewer">viewer</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {u.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#2F80ED]" /> All Meters
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Cpu className="w-3.5 h-3.5 text-[#2EB67D]" />
                          <select
                            value={u.assigned_meter_id || ''}
                            onChange={(e) => handleUpdateUser(u.id, { assigned_meter_id: e.target.value })}
                            className="px-2 py-1 rounded-lg bg-black/30 border border-white/15 font-mono text-xs focus:outline-none"
                          >
                            <option value="">Unassigned</option>
                            {meters.map((m) => (
                              <option key={m.meter_id} value={m.meter_id}>
                                {m.meter_id} ({m.region} · {m.consumer_type})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.id !== currentUserId && (
                        <button
                          onClick={() => handleDeleteUser(u.id, u.username || u.email)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#E5484D] hover:bg-[#E5484D]/10 transition"
                          title="Delete account"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
