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

  const getDeliveryEstimation = () => {
    const hour = new Date().getHours();
    if (hour >= 8 && hour < 18) {
      return 'Estimasi tiba 60–90 menit setelah order dikonfirmasi (Pengiriman via GoSend/Grab).';
    } else if (hour >= 18 && hour < 19) {
      return 'Cut-off delivery jam 19.00. Order sekarang untuk pengiriman hari ini!';
    } else {
      return 'Delivery tersedia mulai jam 08.00. Order sekarang untuk pengiriman besok pagi.';
    }
  };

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

  const selectedZone = zones.find(z => z.id === zoneId);

  return (
    <main className="min-h-screen bg-ivory py-6 px-4 pb-20">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm p-6 sm:p-8 border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-serif font-bold text-primaryHover">Detail Pemesanan</h1>
          <Link href="/">
            <span className="text-sm text-gray-500 hover:text-primary transition-colors cursor-pointer">&larr; Beranda</span>
          </Link>
        </div>

        {/* Sticky Mini Order Summary Widget */}
        <div className="sticky top-2 z-40 bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center gap-4 mb-8">
          <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-gray-100 border shrink-0">
            {cart.product.imageUrl ? (
              <Image 
                src={cart.product.imageUrl} 
                alt={cart.product.name} 
                fill 
                className="object-cover" 
                unoptimized
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-200 text-[10px] text-gray-400">No Image</div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-primary truncate text-sm">{cart.product.name.replace('Dawet Rengganis ', '')}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-gray-400">Rp {cart.product.price.toLocaleString('id-ID')} × {cart.quantity}</span>
            </div>
            <div className="text-xs font-semibold text-goldHover mt-1">
              Subtotal: Rp {(cart.product.price * cart.quantity).toLocaleString('id-ID')}
              {fulfillment === 'delivery' && selectedZone && (
                <span className="text-gray-400 font-light"> (+ Ongkir Rp {selectedZone.cost.toLocaleString('id-ID')})</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-full p-1 shrink-0">
            <button 
              type="button"
              className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold text-sm hover:bg-gray-100 transition-colors"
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
            <span className="font-semibold text-sm w-4 text-center text-primary">{cart.quantity}</span>
            <button 
              type="button"
              className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold text-sm hover:bg-gray-100 transition-colors"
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
            label="Nama kamu" 
            placeholder="Contoh: Budi Santoso" 
            required 
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <Input 
            label="Nomor WhatsApp aktif" 
            placeholder="Contoh: 08123456789" 
            required 
            type="tel" 
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
          />
          
          <div className="mb-4">
            <label className="mb-3 block text-sm font-medium text-foreground">Mau diambil atau dikirim?</label>
            <div className="grid grid-cols-2 gap-4">
              <button 
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={`py-3 rounded-xl border font-medium ${fulfillment === 'delivery' ? 'bg-primary text-ivory border-primary shadow-sm shadow-primary/20' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'} transition-all`}
              >
                🛵 Dikirim (Delivery)
              </button>
              <button 
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={`py-3 rounded-xl border font-medium ${fulfillment === 'pickup' ? 'bg-primary text-ivory border-primary shadow-sm shadow-primary/20' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'} transition-all`}
              >
                🏪 Diambil (Pickup)
              </button>
            </div>
          </div>

          {fulfillment === 'delivery' && (
            <div className="mb-4 p-3.5 bg-[#EAF4EE] border-l-4 border-primary rounded-r-xl text-xs text-gray-600 font-light flex items-center gap-2 animate-in fade-in duration-200">
              🕐 {getDeliveryEstimation()}
            </div>
          )}
 
          {fulfillment === 'delivery' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
              <Input 
                label="Alamat pengiriman" 
                placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan..." 
                required 
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              
              <div className="flex flex-col mb-4">
                <label className="mb-2 text-sm font-medium text-foreground">Pilih area kamu</label>
                <select 
                  className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm"
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                >
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
                {selectedZone && (
                  <div className="mt-3 p-3.5 bg-[#EAF4EE] border border-primary/10 rounded-xl flex justify-between items-center animate-in fade-in duration-200">
                    <span className="text-xs text-gray-500 font-light flex items-center gap-1">🛵 Ongkos kirim area kamu:</span>
                    <span className="font-bold text-primary text-sm">
                      Rp {selectedZone.cost.toLocaleString('id-ID')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col mb-6">
            <label className="mb-2 text-sm font-medium text-foreground">Ada catatan khusus?</label>
            <textarea 
              className="px-4 py-3 rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent border-gray-200 text-sm resize-none"
              placeholder="Contoh: Es batu dipisah, kurangi gula, dll."
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="mt-8">
            <Button fullWidth type="submit">Lihat Ringkasan & Bayar &rarr;</Button>
          </div>
        </form>
      </div>
    </main>
  );
}

