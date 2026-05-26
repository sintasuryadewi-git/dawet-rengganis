'use client';
import { Button } from '@/components/Button';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface PendingOrder {
  customerName: string;
  customerPhone: string;
  fulfillmentType: 'pickup' | 'delivery';
  deliveryAddress?: string;
  deliveryZone?: string;
  shippingCost: number;
  subtotal: number;
  totalAmount: number;
  notes?: string;
  couponCode?: string;
  couponDiscount?: number;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    productPrice: number;
    quantity: number;
    subtotal: number;
    freeQuantity?: number;
  }>;
}

export default function OrderSummary() {
  const router = useRouter();
  const [order, setOrder] = useState<PendingOrder | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('rengganis_pending_order');
      if (stored) {
        try {
          setOrder(JSON.parse(stored));
        } catch (e) {
          // fallback
        }
      }
    }
  }, []);

  if (!order) {
    return (
      <main className="min-h-screen bg-ivory py-20 px-6 text-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
          <p className="text-gray-500 mb-6 font-light">Detail pesanan tidak ditemukan.</p>
          <Link href="/order">
            <Button variant="primary">Kembali ke Form</Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-ivory py-10 px-6">
      <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm p-8 border border-gray-100">
        <h1 className="text-2xl font-serif font-bold text-primaryHover mb-6">Ringkasan Pesanan</h1>
        
        <div className="bg-gray-50 rounded-2xl p-6 mb-6 border border-gray-100">
          <div className="mb-4 pb-4 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Informasi Pelanggan</h3>
            <p className="font-medium text-foreground">{order.customerName} ({order.customerPhone})</p>
            <p className="text-sm text-gray-600 mt-1">
              Metode: <strong className="text-primary capitalize">{order.fulfillmentType}</strong>
            </p>
            {order.fulfillmentType === 'delivery' && (
              <p className="text-sm text-gray-600 mt-1">
                Alamat: <span className="font-light">{order.deliveryAddress}</span> ({order.deliveryZone})
              </p>
            )}
            {order.notes && (
              <p className="text-xs text-gray-500 mt-2 italic bg-white p-2 rounded border border-gray-100">
                Catatan: &ldquo;{order.notes}&rdquo;
              </p>
            )}
          </div>

          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Item Pesanan</h3>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between items-center mb-4 pb-4 border-b border-gray-100 last:border-0 last:mb-0 last:pb-0">
              <div>
                <p className="font-semibold text-foreground">{item.productName}</p>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-0.5">
                  <span className="text-sm text-gray-500">Rp {item.productPrice.toLocaleString('id-ID')} x {item.quantity}</span>
                  {item.freeQuantity && item.freeQuantity > 0 ? (
                    <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md font-bold w-fit">
                      🎁 Dapat Bonus: +{item.freeQuantity} Cup Gratis! (Total: {item.quantity + item.freeQuantity} cup)
                    </span>
                  ) : null}
                </div>
              </div>
              <p className="font-medium text-foreground">Rp {item.subtotal.toLocaleString('id-ID')}</p>
            </div>
          ))}
          
          <div className="pt-4 mt-4 border-t border-gray-200 text-sm space-y-2">
            <div className="flex justify-between items-center text-gray-600">
              <p>Subtotal</p>
              <p className="font-medium">Rp {order.subtotal.toLocaleString('id-ID')}</p>
            </div>
            
            {order.couponCode && (
              <div className="flex justify-between items-center text-emerald-600 font-medium">
                <p>Diskon Kupon ({order.couponCode})</p>
                <p>- Rp {order.couponDiscount?.toLocaleString('id-ID')}</p>
              </div>
            )}

            <div className="flex justify-between items-center text-gray-600">
              <p>Ongkos Kirim {order.fulfillmentType === 'delivery' ? `(${order.deliveryZone})` : '(Pickup)'}</p>
              <p className="font-medium">Rp {order.shippingCost.toLocaleString('id-ID')}</p>
            </div>
            
            <div className="flex justify-between items-center pt-4 border-t border-gray-200">
              <p className="font-semibold text-foreground">Total Pembayaran</p>
              <p className="font-bold text-goldHover text-xl">Rp {order.totalAmount.toLocaleString('id-ID')}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="w-1/3">
            <Link href="/order">
               <Button fullWidth variant="outline" type="button">Kembali</Button>
            </Link>
          </div>
          <div className="w-2/3">
            <Link href="/order/payment">
               <Button fullWidth variant="primary" type="button">Lanjut Bayar</Button>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

