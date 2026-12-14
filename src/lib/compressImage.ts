/**
 * Memperkecil gambar di sisi klien sebelum diunggah (browser-only).
 * Dipakai untuk bukti transfer: foto ponsel bisa 4-8 MB, sementara yang
 * dibutuhkan admin hanya cukup terbaca.
 */
export function compressImage(
  file: File,
  maxWidth = 1400,
  maxHeight = 1400,
  quality = 0.82,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Berkas bukan gambar yang bisa dibaca.'));
      img.onload = () => {
        let { width, height } = img;
        const rasio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * rasio);
        height = Math.round(height * rasio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('Browser tidak mendukung pemrosesan gambar.')); return; }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(e.target?.result || '');
    };
    reader.readAsDataURL(file);
  });
}
