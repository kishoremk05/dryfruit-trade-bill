import React, { useState } from 'react';
import { History, ShieldCheck } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import type { PermissionSet } from '../types/erp';

const PERM_KEYS: { key: keyof PermissionSet; label: string }[] = [
  { key: 'stock_transfer', label: 'Transfers' },
  { key: 'small_slip', label: 'Small Slips' },
  { key: 'final_bill', label: 'Final Bills' },
  { key: 'payments', label: 'Payments' },
  { key: 'reports', label: 'HO Reports' },
  { key: 'admin', label: 'Admin' },
];

export const AdminRbacPage: React.FC = () => {
  const { users, auditLogs, toggleUserPermission } = useErp();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Branch Access Control (RBAC) & Immutable Audit Trail
        </h2>
        <p className="text-xs text-stone-500">
          Each branch has dedicated login credentials. Admins control module-level permissions and
          every slip creation, conversion, or cancellation is permanently logged.
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-sm font-medium ${
            feedback.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* RBAC Matrix */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="border-b border-[#E5E2DC] px-5 py-3.5 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-700" />
          <h3 className="text-sm font-semibold text-stone-900">User & Branch Permissions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
              <tr>
                <th className="px-4 py-3">User / Branch</th>
                <th className="px-4 py-3">Role</th>
                {PERM_KEYS.map((k) => (
                  <th key={k.key} className="px-3 py-3 text-center">
                    {k.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-stone-50/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-stone-900 text-xs">{u.name}</div>
                    <div className="text-[11px] text-stone-500 font-mono">
                      {u.branchCode} · {u.email}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs uppercase font-mono text-stone-600">
                    {u.role.replace('_', ' ')}
                  </td>
                  {PERM_KEYS.map((k) => (
                    <td key={k.key} className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={u.permissions[k.key]}
                        onChange={async () => {
                          const res = await toggleUserPermission(u.id, k.key);
                          setFeedback({ ok: res.ok, text: res.message });
                        }}
                        className="h-4 w-4 accent-amber-700 cursor-pointer"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Trail */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="border-b border-[#E5E2DC] px-5 py-3.5 flex items-center gap-2">
          <History className="w-4 h-4 text-amber-700" />
          <h3 className="text-sm font-semibold text-stone-900">
            Immutable Audit Trail ({auditLogs.length} events)
          </h3>
        </div>
        <div className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
          {auditLogs.map((log) => (
            <div key={log.id} className="px-5 py-2.5 flex items-center justify-between text-xs">
              <div>
                <span className="font-mono font-semibold text-amber-800 mr-2">[{log.action}]</span>
                <span className="text-stone-800">{log.details}</span>
              </div>
              <div className="text-right text-stone-500 shrink-0 ml-4">
                <div>
                  {log.branchCode} · {log.performedBy.split(' ')[0]}
                </div>
                <div className="text-[11px]">{new Date(log.createdAt).toLocaleTimeString('en-IN')}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
