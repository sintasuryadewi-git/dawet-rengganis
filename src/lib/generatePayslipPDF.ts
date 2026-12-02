import jsPDF from 'jspdf';
import type { PayrollResult } from './payroll';

const rp = (n: number): string => `Rp ${Math.round(n || 0).toLocaleString('id-ID')}`;

/**
 * Hasilkan slip gaji PDF (A5) dari hasil perhitungan payroll.
 * Menonjolkan desain aman: Upah Dasar (dilindungi) terpisah dari Komponen
 * Variabel (kinerja). Dipanggil dari client (memicu unduhan).
 */
export function generatePayslipPDF(
  r: PayrollResult,
  periode: string,
  perusahaan = 'Dawet Rengganis'
): void {
  const doc = new jsPDF({ unit: 'mm', format: [148.5, 210] }); // A5
  const pageW = 148.5;
  const margin = 12;
  const right = pageW - margin;
  const green: [number, number, number] = [11, 91, 59];
  const red: [number, number, number] = [209, 67, 31];
  const gray: [number, number, number] = [120, 120, 120];
  const dark: [number, number, number] = [36, 53, 40];
  let y = 16;

  doc.setTextColor(...green);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(perusahaan, margin, y);
  doc.setFontSize(9);
  doc.setTextColor(...gray);
  doc.setFont('helvetica', 'normal');
  doc.text(`Slip Gaji · ${periode}`, margin, y + 5);
  doc.text(r.nama, right, y, { align: 'right' });
  doc.text(`Basis: ${r.basis}`, right, y + 5, { align: 'right' });
  y += 11;
  doc.setDrawColor(...green);
  doc.setLineWidth(0.5);
  doc.line(margin, y, right, y);
  y += 7;

  const row = (label: string, val: number, neg = false) => {
    doc.setTextColor(...(neg ? red : dark));
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(label, margin, y);
    doc.text((neg ? '- ' : '') + rp(val), right, y, { align: 'right' });
    y += 5.2;
  };
  const sub = (t: string) => {
    doc.setTextColor(...gray);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(t.toUpperCase(), margin, y);
    y += 4.5;
  };
  const total = (label: string, val: number, color = dark) => {
    doc.setDrawColor(220, 210, 190);
    doc.line(margin, y - 1.5, right, y - 1.5);
    doc.setTextColor(...color);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(label, margin, y + 2);
    doc.text(rp(val), right, y + 2, { align: 'right' });
    y += 8;
  };

  sub('Upah Dasar (dilindungi)');
  if (r.basis === 'Bulanan') {
    row('Gaji Pokok', r.gajiPokok);
    if (r.tunjJabatan) row('Tunjangan Jabatan', r.tunjJabatan);
  }
  if (r.basis === 'Harian') row(`Upah Harian (${r.hadir} sesi)`, r.upahHarianTotal);
  if (r.basis === 'Per Jam') row(`Upah per Jam (${r.totalJamKerja.toFixed(1)} jam)`, r.upahJamTotal);
  row(`Tunj. Makan (${r.hadir} hari)`, r.tunjMakan);
  row(`Tunj. Transport (${r.hadir} hari)`, r.tunjTransport);
  row(`Lembur (${r.totalLembur.toFixed(1)} jam)`, r.lembur);
  if (r.penyesuaianAlpha) row(`Tidak masuk/alpha (${r.alpha} hari)`, r.penyesuaianAlpha, true);
  total('Sub-total Upah Dasar', r.upahDasar);

  sub('Komponen Variabel (Kinerja)');
  row(`Tunjangan Kinerja (maks ${rp(r.tkMaks)})`, r.tunjKinerja);
  if (r.erosiTelat) row(`  terkikis telat (${r.totalTelatMenit} mnt)`, r.erosiTelat, true);
  if (r.erosiSOP) row(`  terkikis SOP (${r.sopMissTotal} item)`, r.erosiSOP, true);
  row('Bonus Disiplin', r.bonusDisiplin);
  total('Total Bruto', r.bruto);

  if (r.bpjs) {
    sub('Potongan Statutori');
    row('BPJS', r.bpjs, true);
  }

  y += 2;
  doc.setFillColor(237, 226, 204);
  doc.rect(margin, y, right - margin, 11, 'F');
  doc.setTextColor(...green);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('GAJI BERSIH', margin + 3, y + 7);
  doc.text(rp(r.netto), right - 3, y + 7, { align: 'right' });
  y += 16;

  doc.setTextColor(...gray);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    `Kehadiran: ${r.hadir} hadir · ${r.telat} telat · ${r.alpha} alpha dari ${r.hariJadwal} hari kerja.`,
    margin, y
  );
  doc.text('Upah dasar dilindungi; telat & SOP hanya mengurangi tunjangan kinerja.', margin, y + 4);

  doc.save(`slip_${r.nama.replace(/\s+/g, '_')}_${periode}.pdf`);
}
