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
    const index = allZones.findIndex(z => z.id === editingId);
    if (index !== -1) {
      allZones[index] = {
        ...allZones[index],
        name: zoneName,
        description: zoneDesc,
        cost: costNum
      };
      await db.saveZones(allZones);
      await loadZones();
      setEditingId(null);
      showToast('Tarif zona pengiriman berhasil diperbarui!');
    }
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
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
            <h3 className="text-lg font-serif font-bold text-primaryHover mb-4">Zona Pengiriman Terdaftar</h3>
            <p className="text-xs text-gray-500 font-light mb-6">
              Biaya pengiriman akan otomatis dikenakan kepada pelanggan berdasarkan zona kecamatan yang mereka pilih saat checkout.
            </p>

            <div className="space-y-4">
              {zones.map((zone) => (
                <div 
                  key={zone.id} 
                  className={`p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    editingId === zone.id 
                      ? 'border-gold bg-gold/5 shadow-md shadow-gold/5' 
                      : 'border-gray-100 bg-gray-50/50 hover:bg-gray-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-primary">{zone.name}</h4>
                      <span className="text-[10px] font-mono bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-bold">
                        {zone.id.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 font-light mt-1">{zone.description}</p>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
                    <p className="text-lg font-bold text-goldHover">Rp {zone.cost.toLocaleString('id-ID')}</p>
                    <button
                      onClick={() => handleEdit(zone)}
                      disabled={editingId !== null && editingId !== zone.id}
                      className="px-4 py-2 bg-white hover:bg-primary hover:text-ivory text-primary border border-gray-200 text-xs rounded-xl font-medium transition-all shadow-sm"
                    >
                      ⚙️ Atur Tarif
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Edit Panel (Right, 1 col) */}
        <div>
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm sticky top-24">
            <h3 className="text-lg font-serif font-bold text-primaryHover mb-4">
              Pengaturan Tarif Zona
            </h3>

            {editingId ? (
              <form onSubmit={handleSave} className="space-y-4">
                <div className="bg-gold/5 border border-gold/20 p-3 rounded-xl mb-4">
                  <p className="text-[10px] text-goldHover font-semibold uppercase tracking-wider">Sedang Diatur:</p>
                  <p className="text-xs font-semibold text-primary mt-0.5">{zoneName}</p>
                </div>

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
                    placeholder="Deskripsi wilayah radius..."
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
                  <Button type="button" variant="outline" className="w-1/3 text-xs" onClick={() => setEditingId(null)}>
                    Batal
                  </Button>
                  <Button type="submit" variant="primary" className="w-2/3 text-xs">
                    Simpan Biaya
                  </Button>
                </div>
              </form>
            ) : (
              <div className="text-center py-8 text-gray-400 font-light text-xs leading-relaxed">
                ℹ️ Silakan klik tombol <strong>&ldquo;Atur Tarif&rdquo;</strong> di samping kiri untuk mengubah wilayah jangkauan dan biaya kirim outlet Dawet Rengganis.
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
