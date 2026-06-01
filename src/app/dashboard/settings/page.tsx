'use client';
import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, ShippingZone } from '@/lib/db';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

export default function ShippingSettings() {
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [zoneName, setZoneName] = useState('');
  const [zoneDesc, setZoneDesc] = useState('');
  const [zoneCost, setZoneCost] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    loadZones();
  }, []);

  const loadZones = async () => {
    setZones(await db.getZones());
  };

  const handleEdit = (zone: ShippingZone) => {
    setEditingId(zone.id);
    setZoneName(zone.name);
    setZoneDesc(zone.description);
    setZoneCost(zone.cost.toString());
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setZoneName('');
    setZoneDesc('');
    setZoneCost('');
  };

  const handleDelete = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus zona pengiriman ini?')) {
      const allZones = await db.getZones();
      const filtered = allZones.filter(z => z.id !== id);
      await db.saveZones(filtered);
      await loadZones();
      showToast('Zona pengiriman berhasil dihapus!');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!zoneName || !zoneDesc || !zoneCost) {
      alert('Semua data wajib diisi.');
      return;
    }

    const costNum = parseInt(zoneCost);
    if (isNaN(costNum) || costNum < 0) {
      alert('Tarif biaya kirim harus berupa angka non-negatif.');
      return;
    }

    const allZones = await db.getZones();
    
    if (editingId) {
      // Editing Mode
      const index = allZones.findIndex(z => z.id === editingId);
      if (index !== -1) {
        allZones[index] = {
          ...allZones[index],
          name: zoneName,
          description: zoneDesc,
          cost: costNum
        };
        await db.saveZones(allZones);
        showToast('Tarif zona pengiriman berhasil diperbarui!');
      }
    } else {
      // Adding Mode
      const newZone: ShippingZone = {
        id: 'zona-' + Math.random().toString(36).substr(2, 9),
        name: zoneName,
        description: zoneDesc,
        cost: costNum
      };
      allZones.push(newZone);
      await db.saveZones(allZones);
      showToast('Zona pengiriman baru berhasil ditambahkan!');
    }

    await loadZones();
    setEditingId(null);
    setZoneName('');
    setZoneDesc('');
    setZoneCost('');
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <AdminLayout title="Biaya & Jangkauan Pengiriman">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-primary text-ivory border border-gold px-6 py-3 rounded-2xl shadow-xl text-sm font-medium">
          ✨ {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Zones List (Left, 2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-6.5 border border-gray-150 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-serif font-black text-[#04342C]">Zona Pengiriman Terdaftar</h3>
              <button 
                onClick={handleOpenAdd}
                className="bg-primary hover:bg-primaryHover text-white font-bold text-sm px-5 py-2.5 rounded-xl transition-all"
              >
                ➕ Tambah Zona Baru
              </button>
            </div>
            <p className="text-sm text-gray-600 font-normal mb-6">
              Biaya pengiriman akan otomatis dikenakan kepada pelanggan berdasarkan zona kecamatan yang mereka pilih saat checkout.
            </p>
 
            <div className="space-y-4">
              {zones.map((zone) => (
                <div 
                  key={zone.id} 
                  className={`p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    editingId === zone.id 
                      ? 'border-gold bg-gold/5 shadow-md shadow-gold/5' 
                      : 'border-gray-150 bg-gray-50/50 hover:bg-gray-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-primary text-base">{zone.name}</h4>
                      <span className="text-xs font-mono bg-gray-150 text-gray-550 px-2 py-0.5 rounded-full font-bold">
                        {zone.id.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-550 font-normal mt-1">{zone.description}</p>
                  </div>
 
                  <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
                    <p className="text-xl font-extrabold text-goldHover">Rp {zone.cost.toLocaleString('id-ID')}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(zone)}
                        disabled={editingId !== null && editingId !== zone.id}
                        className="px-3.5 py-2 bg-white hover:bg-primary hover:text-ivory text-primary border border-gray-250 text-sm rounded-xl font-bold transition-all shadow-sm"
                      >
                        ⚙️ Edit
                      </button>
                      <button
                        onClick={() => handleDelete(zone.id)}
                        disabled={editingId !== null}
                        className="px-3.5 py-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-150 text-sm rounded-xl font-bold transition-all shadow-sm"
                      >
                        🗑️ Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
 
        {/* Add/Edit Panel (Right, 1 col) */}
        <div>
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm sticky top-24">
            <h3 className="text-lg font-serif font-bold text-primaryHover mb-4">
              {editingId ? '⚙️ Pengaturan Tarif Zona' : '➕ Tambah Zona Baru'}
            </h3>
 
            <form onSubmit={handleSave} className="space-y-4">
              {editingId && (
                <div className="bg-gold/5 border border-gold/20 p-3 rounded-xl mb-4">
                  <p className="text-[10px] text-goldHover font-semibold uppercase tracking-wider">Sedang Diatur:</p>
                  <p className="text-xs font-semibold text-primary mt-0.5">{zoneName}</p>
                </div>
              )}
 
              <Input
                label="Nama Wilayah (Kecamatan)"
                required
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
              />
 
              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-medium text-foreground">Keterangan / Radius</label>
                <textarea
                  className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-xs resize-none"
                  placeholder="Deskripsi wilayah radius, misal: Radius <10km dari outlet"
                  rows={2}
                  required
                  value={zoneDesc}
                  onChange={(e) => setZoneDesc(e.target.value)}
                />
              </div>
 
              <Input
                label="Tarif Biaya Kirim (Rp)"
                required
                type="number"
                value={zoneCost}
                onChange={(e) => setZoneCost(e.target.value)}
              />
 
              <div className="flex gap-2 pt-2">
                {editingId && (
                  <Button type="button" variant="outline" className="w-1/3 text-xs" onClick={() => setEditingId(null)}>
                    Batal
                  </Button>
                )}
                <Button type="submit" variant="primary" className={editingId ? "w-2/3 text-xs" : "w-full text-xs"}>
                  {editingId ? 'Simpan Biaya' : 'Tambah Zona'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
