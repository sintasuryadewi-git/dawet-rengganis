'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, Member } from '@/lib/db';

export default function ManageMembers() {
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const loadData = async () => {
      setMembers(await db.getMembers());
    };
    loadData();
  }, []);

  const filteredMembers = members.filter(m => 
    m.name.toLowerCase().includes(search.toLowerCase()) || 
    m.phone.includes(search) || 
    m.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout title="Database Anggota (Membership)">
      {/* Search and stats bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm mb-8">
        <div className="flex-1 max-w-md">
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">Cari Member:</label>
          <input 
            type="text"
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary text-sm bg-gray-50"
            placeholder="Masukkan nama, nomor WhatsApp, atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="bg-primary/5 border border-primary/10 px-6 py-4 rounded-2xl text-center self-start sm:self-center">
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Total Terdaftar</p>
          <h3 className="text-3xl font-bold text-primary mt-1">{members.length} Member</h3>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        {filteredMembers.length === 0 ? (
          <p className="text-center py-12 text-gray-400 text-sm font-light">Tidak ada data anggota ditemukan.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6 font-semibold">Nama Lengkap</th>
                  <th className="py-4 px-6 font-semibold">Nomor WhatsApp</th>
                  <th className="py-4 px-6 font-semibold">Email</th>
                  <th className="py-4 px-6 font-semibold">Tanggal Bergabung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-6 font-semibold text-primary">{member.name}</td>
                    <td className="py-4 px-6 text-gray-700 font-mono">{member.phone}</td>
                    <td className="py-4 px-6 text-gray-600">{member.email}</td>
                    <td className="py-4 px-6 text-gray-500">
                      {new Date(member.createdAt).toLocaleDateString('id-ID', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
