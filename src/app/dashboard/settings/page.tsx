'use client';

import { AdminLayout } from '@/components/AdminLayout';
import { useEffect, useState } from 'react';
import { db, DeliveryConfig } from '@/lib/db';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import dynamic from 'next/dynamic';

const DeliveryMap = dynamic(() => import('@/components/DeliveryMap'), { ssr: false });

export default function ShippingSettings() {
  const [config, setConfig] = useState<DeliveryConfig | null>(null);
  const [storeLat, setStoreLat] = useState<number>(-7.2905);
  const [storeLng, setStoreLng] = useState<number>(112.7565);
  const [storeAddress, setStoreAddress] = useState<string>('');
  const [costPerKm, setCostPerKm] = useState<string>('3000');
  const [minDeliveryCost, setMinDeliveryCost] = useState<string>('5000');
  const [maxDistanceKm, setMaxDistanceKm] = useState<string>('25');
  const [whatsappNumber, setWhatsappNumber] = useState<string>('6285231954540');
  const [isActive, setIsActive] = useState<boolean>(true);

  // Simulator States
  const [simDistance, setSimDistance] = useState<string>('5');
  const [simCost, setSimCost] = useState<number>(15000);

  const [toast, setToast] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    const deliveryCfg = db.getDeliveryConfig();
    const branding = db.getBranding();
    
    setConfig(deliveryCfg);
    setStoreLat(deliveryCfg.storeLat);
    setStoreLng(deliveryCfg.storeLng);
    setStoreAddress(branding.address || deliveryCfg.storeAddress);
    setCostPerKm(deliveryCfg.costPerKm.toString());
    setMinDeliveryCost(deliveryCfg.minDeliveryCost.toString());
    setMaxDistanceKm(deliveryCfg.maxDistanceKm.toString());
    setWhatsappNumber(deliveryCfg.whatsappNumber || '6285231954540');
    setIsActive(deliveryCfg.isActive);
  };

  // Recalculate simulation fee when inputs change
  useEffect(() => {
    const dist = parseFloat(simDistance) || 0;
    const rate = parseInt(costPerKm) || 0;
    const minCost = parseInt(minDeliveryCost) || 0;
    const cost = Math.ceil(dist) * rate;
    setSimCost(Math.max(minCost, cost));
  }, [simDistance, costPerKm, minDeliveryCost]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const costPerKmNum = parseInt(costPerKm);
    const minDeliveryCostNum = parseInt(minDeliveryCost);
    const maxDistanceKmNum = parseFloat(maxDistanceKm);

    if (isNaN(costPerKmNum) || costPerKmNum < 0) {
      alert('Tarif biaya kirim per KM harus berupa angka valid.');
      setIsSaving(false);
      return;
    }
    if (isNaN(minDeliveryCostNum) || minDeliveryCostNum < 0) {
      alert('Minimum ongkir harus berupa angka valid.');
      setIsSaving(false);
      return;
    }
    if (isNaN(maxDistanceKmNum) || maxDistanceKmNum < 0) {
      alert('Maksimum jarak delivery harus berupa angka valid.');
      setIsSaving(false);
      return;
    }

    const updatedConfig: DeliveryConfig = {
      storeLat,
      storeLng,
      storeAddress,
      costPerKm: costPerKmNum,
      minDeliveryCost: minDeliveryCostNum,
      maxDistanceKm: maxDistanceKmNum,
      isActive,
      whatsappNumber
    };

    // Save to delivery config
    await db.saveDeliveryConfig(updatedConfig);

    // Save address in branding config to keep synced
    const branding = db.getBranding();
    branding.address = storeAddress;
    await db.saveBranding(branding);

    showToast('Pengaturan pengiriman berhasil disimpan!');
    setIsSaving(false);
  };

  const useDefaultLocation = () => {
    setStoreLat(-7.2905);
    setStoreLng(112.7565);
    setStoreAddress('Jl Bratang Gede No.30, Surabaya');
    showToast('Lokasi kedai direset ke default Bratang!');
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <AdminLayout title="Biaya & Pengaturan Pengiriman">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#04342C] text-[#FAF9F6] border border-[#D4AF37] px-6 py-3 rounded-2xl shadow-xl text-sm font-medium">
          ✨ {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Settings Form (Left, 2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-150 shadow-sm space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-serif font-black text-[#04342C]">Sistem Tarif Jarak</h3>
                <p className="text-xs text-gray-500 mt-1 font-light">
                  Kalkulasi biaya otomatis berdasarkan GPS lintasan lurus dari kedai ke pembeli.
                </p>
              </div>
              
              {/* Delivery Toggle Switch */}
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 font-semibold uppercase">Layanan Delivery</span>
                <button
                  type="button"
                  onClick={() => setIsActive(!isActive)}
                  className={`w-12 h-6.5 rounded-full p-1 transition-all duration-300 ${
                    isActive ? 'bg-[#04342C]' : 'bg-gray-300'
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-white transition-all duration-300 transform ${
                      isActive ? 'translate-x-5.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Coordinates and Address Block */}
            <div className="space-y-4">
              <h4 className="font-bold text-[#04342C] text-sm uppercase tracking-wider">📍 Lokasi Sumber (Kedai)</h4>
              
              <Input
                label="Alamat Kedai"
                required
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                placeholder="Alamat kedai yang tampil saat struk"
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Latitude"
                  required
                  type="number"
                  step="any"
                  value={storeLat}
                  onChange={(e) => setStoreLat(parseFloat(e.target.value) || 0)}
                />
                <Input
                  label="Longitude"
                  required
                  type="number"
                  step="any"
                  value={storeLng}
                  onChange={(e) => setStoreLng(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={useDefaultLocation}
                  className="text-xs text-[#04342C] hover:text-[#064e42] font-semibold border-b border-[#04342C]/20 pb-0.5"
                >
                  📍 Gunakan Bratang Gede default
                </button>
              </div>
            </div>

            {/* Rates Configuration */}
            <div className="space-y-4 pt-4 border-t border-gray-100">
              <h4 className="font-bold text-[#04342C] text-sm uppercase tracking-wider">💰 Tarif & Batasan Pengiriman</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Tarif per KM (Rp)"
                  required
                  type="number"
                  value={costPerKm}
                  onChange={(e) => setCostPerKm(e.target.value)}
                  placeholder="3000"
                />
                <Input
                  label="Minimum Ongkir (Rp)"
                  required
                  type="number"
                  value={minDeliveryCost}
                  onChange={(e) => setMinDeliveryCost(e.target.value)}
                  placeholder="5000"
                />
                <Input
                  label="Maksimum Jarak (KM)"
                  required
                  type="number"
                  value={maxDistanceKm}
                  onChange={(e) => setMaxDistanceKm(e.target.value)}
                  placeholder="25"
                  helper="Isi 0 untuk tidak membatasi jarak pengiriman"
                />
              </div>

              <Input
                label="Nomor WhatsApp Admin (Untuk Manual Order)"
                required
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="6285231954540"
                helper="Gunakan awalan kode negara tanpa tanda tambah (+), misal 628..."
              />
            </div>

            <div className="pt-4 flex gap-3">
              <Button 
                type="submit" 
                variant="primary" 
                className="w-full text-sm font-bold shadow-md shadow-emerald-700/10 py-3.5 rounded-2xl"
                disabled={isSaving}
              >
                {isSaving ? 'Menyimpan...' : '💾 Simpan Konfigurasi Pengiriman'}
              </Button>
            </div>
          </form>
        </div>

        {/* Map Picker and Simulator (Right, 1 col) */}
        <div className="space-y-6">
          {/* Map Preview Location Picker */}
          <div className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm space-y-4">
            <h4 className="font-bold text-[#04342C] text-sm uppercase tracking-wider">🗺️ Pratinjau Peta</h4>
            <p className="text-xs text-gray-500 font-light leading-relaxed">
              Klik atau geser pin pada peta untuk menyesuaikan letak koordinat kedai secara presisi.
            </p>

            <div className="h-64 rounded-xl overflow-hidden border border-gray-100 z-10 relative">
              <DeliveryMap
                storeLat={storeLat}
                storeLng={storeLng}
                customerLat={storeLat}
                customerLng={storeLng}
                onChange={(lat, lng) => {
                  setStoreLat(lat);
                  setStoreLng(lng);
                }}
                height="100%"
              />
            </div>
            <div className="bg-[#04342C]/5 border border-[#04342C]/10 p-3 rounded-xl text-[10px] text-gray-600 text-center">
              🏡 Koordinat Kedai: <span className="font-mono font-bold text-gray-800">{storeLat.toFixed(6)}, {storeLng.toFixed(6)}</span>
            </div>
          </div>

          {/* Ongkir Simulator */}
          <div className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm space-y-4">
            <h4 className="font-bold text-[#04342C] text-sm uppercase tracking-wider">🔬 Simulator Ongkos Kirim</h4>
            <p className="text-xs text-gray-500 font-light leading-relaxed">
              Gunakan simulator ini untuk menguji kalkulasi biaya kirim berdasarkan tarif aktif.
            </p>

            <div className="space-y-3">
              <label className="text-xs font-semibold text-gray-700 block">Geser Jarak Simulasi (KM):</label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0.1"
                  max="35"
                  step="0.1"
                  value={simDistance}
                  onChange={(e) => setSimDistance(e.target.value)}
                  className="flex-1 accent-[#04342C] h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <span className="font-mono font-black text-sm bg-gray-100 px-2 py-1 rounded-lg text-[#04342C] shrink-0">
                  {parseFloat(simDistance).toFixed(1)} KM
                </span>
              </div>

              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex justify-between items-center">
                <span className="text-xs text-gray-500 font-light">Estimasi Ongkir:</span>
                <span className="text-lg font-black text-[#D4AF37]">
                  Rp {simCost.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
