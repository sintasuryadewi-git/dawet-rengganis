import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { leadId, campaignType, customBrief } = body;

    if (!leadId || !campaignType) {
      return NextResponse.json(
        { success: false, error: 'Lead ID and campaign type are required' },
        { status: 400 }
      );
    }

    const leads = await db.getLeads();
    const lead = leads.find(l => l.id === leadId);

    if (!lead) {
      return NextResponse.json(
        { success: false, error: 'Lead not found in database' },
        { status: 404 }
      );
    }

    // Dynamic Copywriting Template Generator (Guarantees instantly beautiful Indonesian pitches)
    let generatedText = '';

    const categoryNames: Record<string, string> = {
      wedding_organizer: 'Wedding Organizer',
      event_organizer: 'Event Organizer',
      dinas_government: 'Instansi Pemerintahan',
      corporate: 'Perusahaan / Corporate',
      school: 'Sekolah & Universitas',
      family: 'Keluarga'
    };

    if (campaignType === 'kemitraan_wo' || lead.category === 'wedding_organizer' || lead.category === 'event_organizer') {
      generatedText = `Halo Kak *${lead.name}*! 👋😊

Salam kenal dari tim *Dawet Rengganis ${lead.city}*. Kami mengagumi karya dan portofolio event luar biasa yang Kakak kelola selama ini.

Kami ingin mengajukan kerja sama kemitraan kuliner tradisional premium. Dawet Rengganis menyajikan dawet aren murni resep keraton dengan standar higienis modern yang sangat disukai para tamu undangan. Menu gubukan/stall dawet kami terbukti menjadi primadona dan antrean terpanjang di berbagai wedding!

*Spesial Penawaran Kemitraan WO & EO:*
1. *Special Partnership Commission* menarik untuk setiap deal paket stall wedding/event.
2. *Paket Tester Gratis* yang dikirimkan langsung ke kantor Kakak untuk dicoba bersama tim.
3. Booth / stall dengan dekorasi tradisional estetik berbalut nuansa modern yang memperindah dekorasi pesta.

Apakah minggu ini ada waktu luang, Kak? Kami ingin mengirimkan brosur paket kemitraan lengkap serta mengirimkan tester dawet segar gratis untuk Kakak & tim.

Ditunggu kabar baiknya ya, Kak. Terima kasih! 🙏✨`;
    } 
    else if (campaignType === 'catering_kantor' || lead.category === 'dinas_government') {
      const formattedName = lead.name.startsWith('Dinas') || lead.name.startsWith('Pemkab') || lead.name.startsWith('Bappeda')
        ? lead.name 
        : `Instansi ${lead.name}`;

      generatedText = `Selamat pagi/siang Bapak/Ibu Bagian Umum & Humas di *${formattedName}* Bapak/Ibu. 🙏

Perkenalkan kami dari *Dawet Rengganis ${lead.city}*, penyedia kuliner dawet tradisional premium dengan resep murni keraton yang diolah secara higienis dan profesional.

Kami memahami bahwa agenda rapat kedinasan, seminar, serah terima jabatan, hingga event penyambutan tamu kehormatan di lingkungan *${lead.name}* membutuhkan konsumsi terbaik yang segar, praktis, dan representatif. Untuk itu, kami menawarkan paket catering gubukan premium dan snack box Dawet Rengganis.

*Mengapa Dawet Rengganis cocok untuk agenda Bapak/Ibu?*
1. *100% Bahan Alami:* Gula aren murni dan santan kelapa segar kelapa pilihan, tanpa pemanis buatan.
2. *Profesional & Higienis:* Pengemasan premium dalam bentuk cup tertutup rapat (leak-proof) yang sangat praktis disajikan di ruang rapat.
3. *Dokumen Lengkap:* Kami melayani pembayaran resmi, pembuatan invoice, faktur pajak, dan legalitas usaha lengkap.

Sebagai perkenalan, kami sangat senang jika diperkenankan mengirimkan *Paket Tester Cicip Gratis* sebanyak 5 cup dawet signature kami langsung ke kantor Bapak/Ibu agar dapat dirasakan kualitas rasanya terlebih dahulu.

Jika berkenan, ke nomor mana kami dapat mengirimkan proposal paket catering lengkap kami?

Terima kasih atas perhatian Bapak/Ibu. Semoga instansi Bapak/Ibu senantiasa sukses dalam pelayanan publik. 🙏🇮🇩`;
    } 
    else if (campaignType === 'gathering_corporate' || lead.category === 'corporate') {
      generatedText = `Selamat pagi/siang rekan HRD & GA di *${lead.name}* Surabaya Raya! 👋🏢

Semoga sukses selalu untuk bisnis dan operasional perusahaan.

Perkenalkan kami dari *Dawet Rengganis*, penyedia minuman tradisional legendaris Indonesia yang dikemas secara modern dan premium. Kami berlokasi dekat dengan wilayah operasional Bapak/Ibu di ${lead.city}.

Apakah perusahaan sedang merencanakan agenda *Company Gathering, Syukuran Divisi, Rapat RUPS,* atau *Employee Appreciation Day* dalam waktu dekat?

Dawet Rengganis siap memeriahkan suasana kantor dengan paket catering gubukan / stall dawet aren segar yang manis, legit, dan super gurih! Sangat cocok sebagai "booster" semangat karyawan di sela kesibukan kerja.

*Benefit Khusus Layanan B2B Corporate kami:*
- *Kemudahan Pembayaran:* Sistem TOP (Term of Payment) / Invoice korporat resmi.
- *Branding Kustom:* Opsi kustomisasi stiker logo perusahaan Anda pada kemasan cup dawet.
- *Layanan On-Site:* Kru penyaji profesional kami siap melayani pembagian dawet di lokasi kantor Anda menggunakan booth estetik.

Kami ingin menawarkan pengiriman *Sample Box / Tester Gratis* ke kantor *${lead.name}* agar rekan GA/HRD bisa mencicipi langsung kesegaran Dawet Rengganis. 

Kira-kira, kapan kami bisa mengirimkan sampel gratis dan proposal penawarannya? 

Terima kasih banyak, ditunggu kolaborasinya! 🤝✨`;
    } 
    else {
      // Default / School / Family Category
      generatedText = `Halo Kak *${lead.name}*! 👋😊

Salam hangat dari *Dawet Rengganis ${lead.city}*.

Apakah dalam waktu dekat di sekolah/kampus atau komunitas Kakak akan mengadakan event seperti *Wisuda, Dies Natalis, Festival Seni (Pensi),* atau *Pertemuan Wali Murid*?

Kami ingin menawarkan kerja sama penyediaan minuman Dawet Rengganis Premium untuk memeriahkan acara tersebut. Dengan bulir dawet pandan suji alami yang kenyal segar, kuah santan gurih, dan gula aren murni premium, Dawet Rengganis akan menjadi sajian terfavorit bagi seluruh peserta acara!

*Keunggulan untuk Event Sekolah/Komunitas:*
- *Harga Khusus:* Potongan harga (diskon khusus) untuk pemesanan massal di atas 100 cup.
- *Praktis & Bersih:* Kemasan cup kedap udara anti bocor, sangat mudah dibagikan kepada murid/peserta.
- *Sponsorship & Kemitraan:* Kami terbuka untuk kolaborasi sponsor event OSIS/BEM.

Jika Kakak tertarik, kami dengan senang hati mengirimkan proposal resmi serta paket tester cicip gratis untuk dicoba bersama panitia lainnya.

Boleh kami minta alamat pengiriman testernya, Kak? Terima kasih! 🙏✨`;
    }

    if (customBrief) {
      generatedText += `\n\n*(Catatan Kustom Admin: ${customBrief})*`;
    }

    // Connect to Gemini API here if process.env.GEMINI_API_KEY is configured
    if (process.env.GEMINI_API_KEY) {
      try {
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
                      text: `You are an expert sales copywriter in Indonesia.
Write a highly personalized WhatsApp B2B marketing message to convert cold leads for catering sales.
Here is the lead information:
- Name: ${lead.name}
- Category: ${categoryNames[lead.category] || lead.category}
- City: ${lead.city}
- Campaign target type: ${campaignType}
${customBrief ? `- IMPORTANT CUSTOM BRIEF / EXTRA INSTRUCTIONS FROM ADMIN: ${customBrief}\n(You must strictly incorporate this custom brief into the sales copywriting!)` : ''}

Brand information:
- Brand name: Dawet Rengganis
- Products: Traditional Javanese Dawet with premium coconut milk and pure palm sugar (gula aren murni resep keraton). 100% natural, hygienic packaging (cups).
- Offer options: Stall catering (gubukan), customized snack box, free tasting samples, commissions for wedding organizers.

Requirements for the message:
1. Speak natural, engaging, and professional Indonesian. Use local business tones (very polite/hormat for government and corporates; warm, energetic, and partnership-driven for Wedding Organizers).
2. Highlight a FREE sample tasting box (paket tester cicip gratis) for the PIC.
3. Structure with emojis, bold highlights, and clear call-to-actions.
4. Keep it concise enough for easy reading on WhatsApp.
5. Do NOT include markdown styling like headings (#) or blockquotes, only WhatsApp styling (bold: *bold*, italic: _italic_, strikethrough: ~strikethrough~).
6. Do NOT write placeholder bracket text, write a fully finished copy.`
                    }
                  ]
                }
              ],
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 800
              }
            })
          }
        );
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          generatedText = text.trim();
        }
      } catch (err) {
        console.warn('Gemini API call failed, falling back to default high-quality template:', err);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        leadId: lead.id,
        leadName: lead.name,
        campaignType,
        message: generatedText
      }
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'AI generation failed' },
      { status: 500 }
    );
  }
}
