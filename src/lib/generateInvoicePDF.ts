import { Order, BrandingSettings } from './db';
import jsPDF from 'jspdf';

const formatRupiah = (n: number): string => `Rp ${n.toLocaleString('id-ID')}`;

export async function generateInvoicePDF(order: Order, branding: BrandingSettings): Promise<void> {
  const doc = new jsPDF({ unit: 'mm', format: [148.5, 210] }); // A5 portrait
  const pageW = 148.5;
  const margin = 12;
  const contentW = pageW - margin * 2;
  let y = 14;

  // Colors
  const green = [30, 90, 50] as const;
  const gold = [180, 140, 50] as const;
  const gray = [120, 120, 120] as const;
  const darkText = [30, 30, 30] as const;

  // ========== WATERMARK ==========
  doc.saveGraphicsState();
  if (order.paymentStatus === 'paid') {
    doc.setTextColor(30, 150, 60);
    doc.setFontSize(52);
    doc.setFont('helvetica', 'bold');
    // @ts-ignore - jsPDF GState
    doc.setGState(new (doc as any).GState({ opacity: 0.07 }));
    doc.text('LUNAS', pageW / 2, 120, { angle: -30, align: 'center' });
  } else {
    doc.setTextColor(200, 50, 50);
    doc.setFontSize(32);
    doc.setFont('helvetica', 'bold');
    // @ts-ignore
    doc.setGState(new (doc as any).GState({ opacity: 0.07 }));
    doc.text('MENUNGGU BAYAR', pageW / 2, 120, { angle: -30, align: 'center' });
  }
  doc.restoreGraphicsState();

  // ========== HEADER ==========
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...green);
  doc.text('Dawet Rengganis', pageW / 2, y, { align: 'center' });
  y += 5;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(...gold);
  doc.text('Dawet No.1 di Surabaya - Lebih Dari Minuman, Ini Warisan!', pageW / 2, y, { align: 'center' });
  y += 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...gray);
  doc.text(branding.address || 'Jl Bratang Gede No.30, Surabaya', pageW / 2, y, { align: 'center' });
  y += 3;
  doc.text(`Jam Buka: ${branding.hours || '08.00 - 21.00'}`, pageW / 2, y, { align: 'center' });
  y += 4;

  // Separator
  doc.setDrawColor(...green);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageW - margin, y);
  y += 5;

  // ========== ORDER & CUSTOMER INFO ==========
  const colMid = pageW / 2 + 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...darkText);

  // Left column
  doc.text('NOTA PESANAN', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...gray);
  y += 4;
  doc.text(`No. Nota  : ${order.orderNumber}`, margin, y);
  y += 3.5;

  const dateObj = new Date(order.createdAt);
  const dateStr = dateObj.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = dateObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
  doc.text(`Tanggal    : ${dateStr} ${timeStr}`, margin, y);
  y += 3.5;

  const payMethodStr = order.paymentMethod === 'wallet' ? 'Rengganis Wallet' : 'QRIS / Transfer';
  doc.text(`Pembayaran : ${payMethodStr}`, margin, y);
  y += 3.5;
  doc.text(`Pengiriman : ${order.fulfillmentType === 'delivery' ? 'Delivery' : 'Ambil di Toko'}`, margin, y);

  // Right column (customer info)
  let yr = y - 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...darkText);
  doc.text('INFO PELANGGAN', colMid, yr);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...gray);
  yr += 4;
  doc.text(`Nama : ${order.customerName}`, colMid, yr);
  yr += 3.5;
  doc.text(`WA    : ${order.customerPhone}`, colMid, yr);
  yr += 3.5;
  const addr = order.deliveryAddress || 'Ambil di Toko';
  const addrLines = doc.splitTextToSize(addr, contentW / 2 - 4);
  doc.text(`Alamat:`, colMid, yr);
  yr += 3.5;
  if (addrLines.length > 0) {
    doc.text(addrLines, colMid, yr);
  }

  y += 7;

  // Separator
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(margin, y, pageW - margin, y);
  doc.setLineDashPattern([], 0);
  y += 5;

  // ========== ITEMS TABLE ==========
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...darkText);

  // Table headers
  const colProduk = margin;
  const colHarga = margin + contentW * 0.45;
  const colQty = margin + contentW * 0.65;
  const colSubtotal = margin + contentW * 0.80;

  doc.text('PRODUK', colProduk, y);
  doc.text('HARGA', colHarga, y);
  doc.text('QTY', colQty, y);
  doc.text('SUBTOTAL', colSubtotal, y);
  y += 2;

  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageW - margin, y);
  y += 4;

  // Table rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...darkText);

  for (const item of order.items) {
    let itemName = item.productName;
    if (item.freeQuantity && item.freeQuantity > 0) {
      itemName += ` (+${item.freeQuantity} GRATIS)`;
    }

    // Wrap long product names
    const nameLines = doc.splitTextToSize(itemName, contentW * 0.42);
    doc.text(nameLines, colProduk, y);
    doc.text(formatRupiah(item.productPrice), colHarga, y);
    doc.text(String(item.quantity), colQty, y);
    doc.text(formatRupiah(item.subtotal), colSubtotal, y);

    y += nameLines.length * 3.5 + 2;
  }

  // Table bottom line
  doc.setDrawColor(180, 180, 180);
  doc.line(margin, y, pageW - margin, y);
  y += 5;

  // ========== PRICING SUMMARY ==========
  const labelX = margin + contentW * 0.45;
  const valueX = pageW - margin;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...gray);

  // Subtotal
  doc.text('Subtotal Pesanan:', labelX, y);
  doc.text(formatRupiah(order.subtotal), valueX, y, { align: 'right' });
  y += 4;

  // Coupon discount
  if (order.couponDiscount && order.couponDiscount > 0) {
    doc.setTextColor(30, 150, 80);
    const couponLabel = order.couponCode ? `Diskon Kupon (${order.couponCode}):` : 'Diskon Kupon:';
    doc.text(couponLabel, labelX, y);
    doc.text(`-${formatRupiah(order.couponDiscount)}`, valueX, y, { align: 'right' });
    y += 4;
  }

  // Shipping cost (gross)
  if (order.fulfillmentType === 'delivery') {
    doc.setTextColor(...gray);
    const grossShipping = order.shippingCost + (order.shippingDiscountAmount || 0);
    doc.text('Biaya Pengiriman:', labelX, y);
    doc.text(formatRupiah(grossShipping), valueX, y, { align: 'right' });
    y += 4;

    // Shipping discount
    if (order.shippingDiscountAmount && order.shippingDiscountAmount > 0) {
      doc.setTextColor(30, 150, 80);
      doc.text('Diskon Ongkir Member:', labelX, y);
      doc.text(`-${formatRupiah(order.shippingDiscountAmount)}`, valueX, y, { align: 'right' });
      y += 4;
    }
  }

  // Separator before total
  y += 1;
  doc.setDrawColor(...green);
  doc.setLineWidth(0.4);
  doc.line(labelX, y, pageW - margin, y);
  y += 5;

  // TOTAL
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...green);
  doc.text('TOTAL AKHIR:', labelX, y);
  doc.text(formatRupiah(order.totalAmount), valueX, y, { align: 'right' });
  y += 4;

  // Payment status badge
  doc.setFontSize(6.5);
  if (order.paymentStatus === 'paid') {
    doc.setTextColor(30, 150, 60);
    doc.text('✓ PEMBAYARAN LUNAS', valueX, y, { align: 'right' });
  } else {
    doc.setTextColor(200, 80, 50);
    doc.text('⏳ MENUNGGU PEMBAYARAN', valueX, y, { align: 'right' });
  }
  y += 10;

  // ========== FOOTER ==========
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(margin, y, pageW - margin, y);
  doc.setLineDashPattern([], 0);
  y += 5;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(...gold);
  doc.text('Matur Nuwun — Terima kasih telah memesan Dawet Rengganis!', pageW / 2, y, { align: 'center' });
  y += 4;
  doc.setFontSize(5.5);
  doc.setTextColor(...gray);
  doc.text('Dawet No.1 di Surabaya - Lebih Dari Minuman, Ini Warisan!', pageW / 2, y, { align: 'center' });

  // ========== SAVE ==========
  doc.save(`Nota-Rengganis-${order.orderNumber}.pdf`);
}
