import jsPDF from 'jspdf';
import type { Penjualan } from './mitra-pos';

/**
 * Nota pelanggan dari satu penjualan yang sudah dicatat di mini POS.
 *
 * Dibuat dari baris yang sudah ada, bukan dari form terpisah, supaya
 * mitra tidak mengetik barang yang sama dua kali — dan supaya nota tidak
 * pernah berbeda isi dari catatan penjualannya sendiri.
 *
 * Harga pokok TIDAK pernah ikut tercetak. Nota ini dibaca pelanggan.
 */

const rupiah = (n: number) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');

function tanggalPanjang(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  if (!y || !m || !d) return iso;
  return `${d} ${bulan[m - 1]} ${y}`;
}

export function generateNotaMitra(
  jual: Penjualan,
  mitra: { nama: string; noHp: string; kota?: string | null },
): void {
  // A6 tegak: cukup untuk 10 baris barang, hemat kertas, dan muat di
  // layar ponsel pelanggan saat dikirim lewat chat.
  const doc = new jsPDF({ unit: 'mm', format: [105, 148] });
  const lebar = 105;
  const tepi = 10;
  const isi = lebar - tepi * 2;
  let y = 14;

  const hijau: [number, number, number] = [23, 63, 50];
  const emas: [number, number, number] = [180, 140, 50];
  const abu: [number, number, number] = [120, 120, 120];

  doc.setTextColor(...hijau);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Dawet Rengganis', tepi, y);

  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...abu);
  doc.text(`${mitra.nama}${mitra.kota ? ` · ${mitra.kota}` : ''}`, tepi, y);
  y += 3.6;
  doc.text(mitra.noHp, tepi, y);

  y += 5;
  doc.setDrawColor(...emas);
  doc.setLineWidth(0.4);
  doc.line(tepi, y, lebar - tepi, y);

  y += 6;
  doc.setTextColor(40, 40, 40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('NOTA PEMBAYARAN', tepi, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(jual.kode, lebar - tepi, y, { align: 'right' });

  y += 4.5;
  doc.setTextColor(...abu);
  doc.text(tanggalPanjang(jual.tanggal), tepi, y);
  if (jual.pelanggan) doc.text(jual.pelanggan, lebar - tepi, y, { align: 'right' });

  y += 5;
  doc.setDrawColor(220, 215, 205);
  doc.setLineWidth(0.2);
  doc.line(tepi, y, lebar - tepi, y);

  y += 5;
  doc.setTextColor(40, 40, 40);
  for (const i of jual.items) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${i.nama} ${i.ukuran} ml`, tepi, y);
    doc.text(rupiah(i.qty * i.hargaJual), lebar - tepi, y, { align: 'right' });
    y += 3.6;
    doc.setTextColor(...abu);
    doc.setFontSize(7);
    doc.text(`${i.qty} × ${rupiah(i.hargaJual)}`, tepi + 1, y);
    doc.setTextColor(40, 40, 40);
    y += 5;
    if (y > 118) break;      // sisakan ruang untuk total dan penutup
  }

  doc.setDrawColor(220, 215, 205);
  doc.line(tepi, y, lebar - tepi, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...hijau);
  doc.text('Total', tepi, y);
  doc.text(rupiah(jual.omzet), lebar - tepi, y, { align: 'right' });

  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...abu);
  doc.text(`${jual.totalBotol} botol`, tepi, y);

  if (jual.catatan) {
    y += 5;
    doc.setFontSize(7);
    doc.text(doc.splitTextToSize(jual.catatan, isi) as string[], tepi, y);
  }

  doc.setFontSize(7);
  doc.setTextColor(...abu);
  doc.text('Terima kasih sudah memesan Dawet Rengganis.', lebar / 2, 140, { align: 'center' });

  doc.save(`Nota ${jual.kode}.pdf`);
}
