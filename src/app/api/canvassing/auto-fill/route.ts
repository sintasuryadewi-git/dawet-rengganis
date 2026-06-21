import { NextResponse } from 'next/server';

function extractPlaceName(gmapsUrl: string): string {
  try {
    const placeRegex = /\/maps\/(?:place|search)\/([^/@\?]+)/;
    const match = gmapsUrl.match(placeRegex);
    if (match && match[1]) {
      return decodeURIComponent(match[1]).replace(/\+/g, ' ');
    }
    const urlObj = new URL(gmapsUrl);
    const query = urlObj.searchParams.get('q') || urlObj.searchParams.get('query');
    if (query) return query;
  } catch (e) {
    // ignore
  }
  return '';
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url) {
      return NextResponse.json(
        { success: false, error: 'URL is required' },
        { status: 400 }
      );
    }

    let targetUrl = url;
    
    // Follow redirect if short url
    if (url.includes('maps.app.goo.gl') || url.includes('goo.gl/maps')) {
      try {
        const redirectRes = await fetch(url, {
          method: 'HEAD',
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          }
        });
        targetUrl = redirectRes.url;
      } catch (err) {
        console.warn('Failed to follow redirect, using original URL:', err);
      }
    }

    const name = extractPlaceName(targetUrl);
    if (!name) {
      return NextResponse.json(
        { success: false, error: 'Could not extract place name from Google Maps URL' },
        { status: 400 }
      );
    }

    // Default response structure
    const resultData = {
      name: name,
      phone: '',
      instagram: '',
      email: '',
      address: '',
      city: 'Surabaya' as const, // default fallback
      category: 'wedding_organizer' as const, // default fallback
      notes: 'Diekstrak dari Google Maps.',
      aiUsed: false,
      message: 'Nama prospek berhasil diekstrak dari tautan! Lengkapi detail kontak lainnya secara manual.'
    };

    // If Gemini key is present, let's use search grounding to populate other fields
    if (process.env.GEMINI_API_KEY) {
      try {
        const promptText = `Temukan detail kontak terbaru untuk bisnis/instansi berikut dengan melakukan pencarian Google:
Nama Bisnis: "${name}"

Carilah informasi berikut secara akurat:
1. Nomor WhatsApp / Telepon aktif (wajib berformat Indonesia seperti 08xxxxxxxxxx atau +62xxxxxxxxxx, tanpa spasi/strip).
2. Akun Instagram resmi (username saja tanpa '@', contoh: 'lovestrings.organizer').
3. Email resmi bisnis (misal: info@lovestrings.com).
4. Alamat lengkap tempat tersebut.
5. Kota wilayah (pilih salah satu dari tiga ini: 'Surabaya', 'Sidoarjo', atau 'Gresik').
6. Kategori bisnis (pilih salah satu dari empat ini: 'wedding_organizer', 'dinas_government', 'corporate', 'school').
7. Catatan singkat tentang bisnis tersebut (misal: spesialis dekorasi pesta, dll).

Anda WAJIB memberikan respon dalam format JSON objek dengan key berikut:
{
  "name": "Nama Bisnis Terlengkap",
  "phone": "Nomor WhatsApp/Telepon",
  "instagram": "Username Instagram saja",
  "email": "Email Resmi",
  "address": "Alamat Lengkap",
  "city": "Surabaya / Sidoarjo / Gresik",
  "category": "wedding_organizer / dinas_government / corporate / school",
  "notes": "Catatan singkat"
}

Jika ada informasi yang tidak ditemukan, berikan string kosong (""). Jangan mengarang informasi.`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: promptText
                    }
                  ]
                }
              ],
              tools: [
                {
                  google_search: {}
                }
              ],
              generationConfig: {
                temperature: 0.2,
                responseMimeType: 'application/json'
              }
            })
          }
        );

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (text) {
          const parsed = JSON.parse(text.trim());
          
          if (parsed.name) resultData.name = parsed.name;
          if (parsed.phone) resultData.phone = parsed.phone.replace(/[\s-]/g, ''); // sanitize phone formatting
          if (parsed.instagram) resultData.instagram = parsed.instagram.replace(/^@/, ''); // remove @ prefix
          if (parsed.email) resultData.email = parsed.email;
          if (parsed.address) resultData.address = parsed.address;
          
          if (parsed.city && ['Surabaya', 'Sidoarjo', 'Gresik'].includes(parsed.city)) {
            resultData.city = parsed.city;
          }
          if (parsed.category && ['wedding_organizer', 'dinas_government', 'corporate', 'school'].includes(parsed.category)) {
            resultData.category = parsed.category;
          }
          if (parsed.notes) resultData.notes = parsed.notes;
          
          resultData.aiUsed = true;
          resultData.message = 'Detail kontak prospek berhasil dicari dan diisi otomatis menggunakan AI!';
        }
      } catch (err) {
        console.warn('AI search lookup failed, falling back to name extraction only:', err);
        resultData.notes = 'Nama diekstrak dari Google Maps. Pencarian kontak AI gagal atau tidak lengkap.';
      }
    } else {
      resultData.message = 'Nama berhasil diekstrak! Tambahkan GEMINI_API_KEY di .env.local untuk mengaktifkan pengisian kontak otomatis via AI.';
    }

    return NextResponse.json({ success: true, data: resultData });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Auto-fill process failed' },
      { status: 500 }
    );
  }
}
