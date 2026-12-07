'use client'

import React, { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import DhqghnAdminGuard from '@/components/dhqghn/DhqghnAdminGuard'
import { dhqghnFetch } from '@/components/dhqghn/dhqghnClient'

function UsersRoleManager() {
  const [users, setUsers] = useState<any[]>([])
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')

  const loadUsers = async (query = q) => {
    const res = await dhqghnFetch(`/api/dhqghn/admin/users?q=${encodeURIComponent(query)}`)
    const d = await res.json().catch(() => ({}))
    if (d.success) setUsers(d.users || [])
  }

  useEffect(() => {
    loadUsers('')
  }, [])

  const updateRole = async (userId: string, role: string) => {
    setMsg('')
    const res = await dhqghnFetch('/api/dhqghn/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role }),
    })
    if (res.ok) {
      setMsg('Đã cập nhật quyền người dùng')
      loadUsers()
    }
  }

  return (
    <div className="space-y-5">
      {msg && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-xs font-medium text-blue-700">
          {msg}
        </div>
      )}

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo email hoặc họ tên..."
            className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => loadUsers()}
          className="h-10 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white"
        >
          Tìm kiếm
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {users.map((u) => (
          <div key={u.id} className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs">
            <div>
              <div className="font-bold text-slate-900 dark:text-white">{u.fullName || u.email}</div>
              <div className="text-slate-500">{u.email} • Global: {u.globalRole}</div>
            </div>
            <select
              value={u.vnuRole}
              onChange={(e) => updateRole(u.id, e.target.value)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold"
            >
              <option value="student">Student</option>
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function DhqghnAdminUsersPage() {
  return <DhqghnAdminGuard minRole="super_admin">{() => <UsersRoleManager />}</DhqghnAdminGuard>
}
