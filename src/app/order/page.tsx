'use client';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, Product, ShippingZone } from '@/lib/db';
import Link from 'next/link';

export default function OrderForm() {
  const router = useRouter();
  const [cart, setCart] = useState<{ product: Product; quantity: number } | null>(null);
  const [zones, setZones] = useState<ShippingZone[]>([]);
  
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('delivery');
  const [zoneId, setZoneId] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    // Load dynamic products/zones
    const loadData = async () => {
      const activeZones = await db.getZones();
      setZones(activeZones);
      if (activeZones.length > 0) {
        setZoneId(activeZones[0].id);
      }
    };
    loadData();

    // Prefill if member is logged in
    const member = db.getCurrentMember();
    if (member) {
      setCustomerName(member.name);
      setCustomerPhone(member.phone);
    }

    // Load active cart
    if (typeof window !== 'undefined') {
      const storedCart = localStorage.getItem('rengganis_active_cart');
      if (storedCart) {
        try {
          setCart(JSON.parse(storedCart));
        } catch (e) {
          // fallback
        }
      }
    }
  }, []);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cart) {
      alert('Keranjang belanja kosong! Silakan pilih produk terlebih dahulu.');
      router.push('/');
      return;
    }

    const selectedZone = zones.find(z => z.id === zoneId);
    const shippingCost = fulfillment === 'delivery' ? (selectedZone?.cost || 0) : 0;
    const subtotal = cart.product.price * cart.quantity;
    const totalAmount = subtotal + shippingCost;

    const pendingOrder = {
      customerName,
      customerPhone,
      fulfillmentType: fulfillment,
      deliveryAddress: fulfillment === 'delivery' ? address : '',
      deliveryZone: fulfillment === 'delivery' ? selectedZone?.name : '',
      shippingCost,
      subtotal,
      totalAmount,
      notes,
      items: [
        {
          id: 'item-' + Math.random().toString(36).substr(2, 9),
          productId: cart.product.id,
          productName: cart.product.name,
          productPrice: cart.product.price,
          quantity: cart.quantity,
          subtotal: subtotal
        }
      ]
    };

    localStorage.setItem('rengganis_pending_order', JSON.stringify(pendingOrder));
    router.push('/order/summary');
  };

  if (!cart) {
    return (
      <main className="min-h-screen bg-ivory py-20 px-6 text-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
          <p className="text-gray-500 mb-6 font-light">Kamu belum memilih produk untuk dipesan.</p>
          <Link href="/">
            <Button variant="primary">Lihat Menu</Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-ivory py-10 px-6">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm p-8 border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-serif font-bold text-primaryHover">Detail Pemesanan</h1>
          <Link href="/">
            <span className="text-sm text-gray-500 hover:text-primary transition-colors cursor-pointer">&larr; Beranda</span>
          </Link>
        </div>

        {/* Selected Product Widget */}
        <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-2xl mb-6 border border-gray-100">
          <div className="flex-1">
            <p className="font-semibold text-primary">{cart.product.name}</p>
            <p className="text-sm text-gray-500">Rp {cart.product.price.toLocaleString('id-ID')}</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              type="button"
              className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold hover:bg-gray-100 transition-colors"
              onClick={() => {
                if (cart.quantity > 1) {
                  const updated = { ...cart, quantity: cart.quantity - 1 };
                  setCart(updated);
                  localStorage.setItem('rengganis_active_cart', JSON.stringify(updated));
                }
              }}
            >
              -
            </button>
            <span className="font-semibold w-4 text-center">{cart.quantity}</span>
            <button 
              type="button"
              className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold hover:bg-gray-100 transition-colors"
              onClick={() => {
                const updated = { ...cart, quantity: cart.quantity + 1 };
                setCart(updated);
                localStorage.setItem('rengganis_active_cart', JSON.stringify(updated));
              }}
            >
              +
            </button>
          </div>
        </div>
        
        <form onSubmit={handleNext}>
          <Input 
            label="Nama Lengkap" 
            placeholder="Masukkan nama kamu" 
            required 
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <Input 
            label="Nomor WhatsApp" 
            placeholder="08xx-xxxx-xxxx" 
            required 
            type="tel" 
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
          />
          
          <div className="mb-6">
            <label className="mb-3 block text-sm font-medium text-foreground">Metode Pengambilan</label>
            <div className="grid grid-cols-2 gap-4">
              <button 
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={`py-3 rounded-xl border font-medium ${fulfillment === 'delivery' ? 'bg-primary text-ivory border-primary shadow-sm shadow-primary/20' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'} transition-all`}
              >
                Delivery
              </button>
              <button 
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={`py-3 rounded-xl border font-medium ${fulfillment === 'pickup' ? 'bg-primary text-ivory border-primary shadow-sm shadow-primary/20' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'} transition-all`}
              >
                Pickup
              </button>
            </div>
          </div>

          {fulfillment === 'delivery' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
              <Input 
                label="Alamat Lengkap" 
                placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan..." 
                required 
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              
              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-medium text-foreground">Wilayah Pengiriman (Ongkos Kirim)</label>
                <select 
                  className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm"
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                >
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name} - Rp {zone.cost.toLocaleString('id-ID')}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex flex-col mb-6">
            <label className="mb-2 text-sm font-medium text-foreground">Catatan Pesanan (Opsional)</label>
            <textarea 
              className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm resize-none"
              placeholder="Contoh: Kurangi es batu, santan dipisah, dll."
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="mt-8">
            <Button fullWidth type="submit">Lanjutkan ke Ringkasan</Button>
          </div>
        </form>
      </div>
    </main>
  );
}

