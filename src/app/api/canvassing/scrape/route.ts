import { NextResponse } from 'next/server';
import { db, Lead } from '@/lib/db';

// High-quality local leads data pool for realistic simulation
const LEADS_DATA_POOL = [
  // WEDDING ORGANIZERS
  {
    name: 'Dazzle Wedding Planner & Organizer',
    category: 'wedding_organizer',
    address: 'Jl. Raya Darmo No.110, Darmo, Wonokromo, Surabaya',
    city: 'Surabaya',
    phone: '081234568010',
    instagram: 'dazzle.wo.sby',
    email: 'hello@dazzlewedding.com',
    notes: 'Klien WO kelas menengah ke atas di Surabaya. Sangat pas untuk gubukan Dawet Rengganis.'
  },
  {
    name: 'Majesty Wedding Organizer',
    category: 'wedding_organizer',
    address: 'Jl. Manyar Kertoarjo No.45, Mojo, Gubeng, Surabaya',
    city: 'Surabaya',
    phone: '085698761234',
    instagram: 'majesty.wedding',
    email: 'info@majestyorganizer.com',
    notes: 'Sering menangani event wedding di Grand City & Dyandra Surabaya.'
  },
  {
    name: 'Jasmine Wedding Organizer Sidoarjo',
    category: 'wedding_organizer',
    address: 'Jl. Pahlawan No.28, Sidokumpul, Sidoarjo',
    city: 'Sidoarjo',
    phone: '082134567899',
    instagram: 'jasmine.wo.sda',
    email: 'jasmine.wo@gmail.com',
    notes: 'Sangat aktif di wilayah Sidoarjo, berminat untuk kemitraan menu pondokan.'
  },
  {
    name: 'Sekar Arum Wedding Planner',
    category: 'wedding_organizer',
    address: 'Jl. Gajah Mada No.142, Magersari, Sidoarjo',
    city: 'Sidoarjo',
    phone: '081987654321',
    instagram: 'sekararum.wo',
    email: 'sekararum.wo@yahoo.com',
    notes: 'Spesialisasi dekorasi adat Jawa and tedak siten.'
  },
  {
    name: 'Mahkota WO Gresik',
    category: 'wedding_organizer',
    address: 'Jl. Dr. Sutomo No.88, Gresik',
    city: 'Gresik',
    phone: '085234561234',
    instagram: 'mahkota.wo.gresik',
    email: 'contact@mahkotagresik.com',
    notes: 'Grup WO terbesar di Gresik, menangani ratusan event wedding per tahun.'
  },
  {
    name: 'Zahra Wedding Service',
    category: 'wedding_organizer',
    address: 'Jl. Kartini No.54, Sidomoro, Kebomas, Gresik',
    city: 'Gresik',
    phone: '087812345678',
    instagram: 'zahra.wedding',
    email: 'zahra.wedding@gmail.com',
    notes: 'Menyediakan paket wedding lengkap rumahan & gedung di area Gresik.'
  },

  // GOVERNMENT AGENCIES
  {
    name: 'Dinas Kesehatan Kota Surabaya',
    category: 'dinas_government',
    address: 'Jl. Jemursari No.197, Kendangsari, Tenggilis Mejoyo, Surabaya',
    city: 'Surabaya',
    phone: '081330999901',
    instagram: 'dinkes.surabaya',
    email: 'dinkes@surabaya.go.id',
    notes: 'Sering mengadakan rapat dinas eksternal and butuh catering penyegar snack box / gubukan.'
  },
  {
    name: 'Dinas Pendidikan Provinsi Jawa Timur',
    category: 'dinas_government',
    address: 'Jl. Gentengkali No.33, Genteng, Surabaya',
    city: 'Surabaya',
    phone: '081230888802',
    instagram: 'dindik.jatim',
    email: 'dindik@jatimprov.go.id',
    notes: 'Potensial untuk kegiatan seminar besar guru/kepala sekolah se-Jawa Timur.'
  },
  {
    name: 'Dinas Kepemudaan, Olahraga & Pariwisata Sidoarjo',
    category: 'dinas_government',
    address: 'Jl. Sultan Agung No.34, Magersari, Sidoarjo',
    city: 'Sidoarjo',
    phone: '085730777703',
    instagram: 'disporapar.sidoarjo',
    email: 'disporapar@sidoarjo.go.id',
    notes: 'Penyelenggara event pariwisata daerah Sidoarjo. Cocok memperkenalkan hidangan khas lokal.'
  },
  {
    name: 'Pemkab Sidoarjo (Bagian Humas & Protokol)',
    category: 'dinas_government',
    address: 'Jl. A. Yani No.4, Sidokumpul, Sidoarjo',
    city: 'Sidoarjo',
    phone: '081230666604',
    instagram: 'pemkab.sidoarjo',
    email: 'humas@sidoarjokab.go.id',
    notes: 'Protokoler bupati, sering mengadakan penyambutan tamu dinas kementerian.'
  },
  {
    name: 'Dinas Pariwisata & Kebudayaan Kabupaten Gresik',
    category: 'dinas_government',
    address: 'Jl. Wahidin Sudirohusodo No.245, Gresik',
    city: 'Gresik',
    phone: '081130555505',
    instagram: 'disparbud.gresik',
    email: 'disparbud@gresikkab.go.id',
    notes: 'Event budaya and festival kuliner Gresik.'
  },
  {
    name: 'Bappeda Kabupaten Gresik',
    category: 'dinas_government',
    address: 'Jl. Dr. Wahidin S.H. No.237, Kebomas, Gresik',
    city: 'Gresik',
    phone: '082230444406',
    instagram: 'bappeda.gresik',
    email: 'bappeda@gresikkab.go.id',
    notes: 'Penyelenggara musyawarah perencanaan pembangunan (musrenbang).'
  },

  // CORPORATES
  {
    name: 'PT Bank Jatim Tbk (Divisi Umum & GA)',
    category: 'corporate',
    address: 'Jl. Basuki Rahmat No.98-104, Genteng, Surabaya',
    city: 'Surabaya',
    phone: '08113400010',
    instagram: 'bankjatim',
    email: 'ga.division@bankjatim.co.id',
    notes: 'Rapat pemegang saham, event ulang tahun cabang, & gathering karyawan.'
  },
  {
    name: 'PT PAL Indonesia (Persero)',
    category: 'corporate',
    address: 'Jl. Ujung, Semampir, Ujung, Semampir, Surabaya',
    city: 'Surabaya',
    phone: '08123400020',
    instagram: 'pal_indonesia',
    email: 'humas@pal.co.id',
    notes: 'Event peluncuran kapal baru, seremonial kenegaraan, catering skala raksasa.'
  },
  {
    name: 'PT Maspion I Sidoarjo',
    category: 'corporate',
    address: 'Kawasan Industri Maspion, Jl. Raya Aloha, Sidoarjo',
    city: 'Sidoarjo',
    phone: '08193400030',
    instagram: 'maspion.group',
    email: 'corp.relation@maspion.com',
    notes: 'Event syukuran divisi, serikat pekerja, and kunjungan mitra internasional.'
  },
  {
    name: 'PT Integra Indocabinet Tbk',
    category: 'corporate',
    address: 'Jl. Raya Betro No.678, Sedati, Sidoarjo',
    city: 'Sidoarjo',
    phone: '08573400040',
    instagram: 'integrafurniture',
    email: 'hrd@integra-indocabinet.com',
    notes: 'Salah satu industri furnitur terbesar di Sidoarjo. Gathering tahunan karyawan.'
  },
  {
    name: 'PT Smelting Gresik (GA Department)',
    category: 'corporate',
    address: 'Jl. Raya Manyar Km.11, Manyar Sidomukti, Manyar, Gresik',
    city: 'Gresik',
    phone: '08213400050',
    instagram: 'ptsmelting',
    email: 'ga@ptsmelting.com',
    notes: 'Pabrik pemurnian tembaga kelas dunia. Pertemuan dewan direksi multinasional.'
  },
  {
    name: 'PT Nippon Paint Indonesia (Gresik)',
    category: 'corporate',
    address: 'Jl. Veteran No.258, Gresik',
    city: 'Gresik',
    phone: '08133400060',
    instagram: 'nipponpaintindo',
    email: 'branch.gresik@nipponpaint.co.id',
    notes: 'Pertemuan distributor cat sewilayah Jatim.'
  },

  // SCHOOLS & UNIVERSITIES
  {
    name: 'SMA Negeri 5 Surabaya (OSIS/Humas)',
    category: 'school',
    address: 'Jl. Wijaya Kusuma No.48, Ketabang, Genteng, Surabaya',
    city: 'Surabaya',
    phone: '08123500010',
    instagram: 'sman5surabaya',
    email: 'info@sman5surabaya.sch.id',
    notes: 'Event pentas seni (Pensi) tahunan skala besar and wisuda kelulusan.'
  },
  {
    name: 'Surabaya Intercultural School',
    category: 'school',
    address: 'Jl. Citra Raya Utama, Lakarsantri, Sambikerep, Surabaya',
    city: 'Surabaya',
    phone: '08133500020',
    instagram: 'surabayainterculturalschool',
    email: 'admission@sis.sch.id',
    notes: 'Sekolah internasional. Butuh catering premium & higienis untuk event multikultural.'
  },
  {
    name: 'SMA Negeri 1 Sidoarjo (Wakasek Humas)',
    category: 'school',
    address: 'Jl. Jenggolo No.1, Pucang, Sidoarjo',
    city: 'Sidoarjo',
    phone: '08563500030',
    instagram: 'sman1sidoarjo',
    email: 'humas@sman1sda.sch.id',
    notes: 'Event Dies Natalis and festival seni antar-pelajar Sidoarjo.'
  },
  {
    name: 'Al-Wildan Islamic School Sidoarjo',
    category: 'school',
    address: 'Jl. KH. Mukmin No.10, Sidokare, Sidoarjo',
    city: 'Sidoarjo',
    phone: '08113500040',
    instagram: 'alwildan.sidoarjo',
    email: 'sidoarjo@alwildan.sch.id',
    notes: 'Sekolah islam premium. Wisuda tahfidz and open house tahunan.'
  },
  {
    name: 'SMA Negeri 1 Gresik (OSIS)',
    category: 'school',
    address: 'Jl. A. Yani No.39, Gresik',
    city: 'Gresik',
    phone: '08123500050',
    instagram: 'sman1gresik',
    email: 'smansagres@yahoo.com',
    notes: 'Kegiatan bulan bahasa, wisuda kelas XII, and rapat wali murid.'
  },
  {
    name: 'SD Muhammadiyah 1 GKB Gresik',
    category: 'school',
    address: 'Perumahan GKB, Jl. Berlin No.1, Gresik',
    city: 'Gresik',
    phone: '08213500060',
    instagram: 'sdmulyogkb',
    email: 'info@sdm1gkb.sch.id',
    notes: 'Sekolah dasar swasta favorit di Gresik. Sering mengadakan festival parenting.'
  }
];

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { city, category } = body;

    if (!city || !category) {
      return NextResponse.json(
        { success: false, error: 'City and category parameters are required.' },
        { status: 400 }
      );
    }

    // Filter leads matching the criteria
    const filteredPool = LEADS_DATA_POOL.filter(
      lead => lead.city === city && lead.category === category
    );

    if (filteredPool.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No new leads found for this criteria in the database pool.',
        count: 0,
        data: []
      });
    }

    // Artificial delay to simulate active web scraping API (very premium user experience)
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // Get current leads to prevent duplicates
    const currentLeads = await db.getLeads();
    const existingPhones = new Set(currentLeads.map(l => l.phone));

    const newlyAddedLeads: Lead[] = [];

    for (const leadData of filteredPool) {
      if (!existingPhones.has(leadData.phone)) {
        const added = await db.addLead({
          name: leadData.name,
          category: leadData.category as any,
          address: leadData.address,
          city: leadData.city as any,
          phone: leadData.phone,
          instagram: leadData.instagram,
          email: leadData.email,
          notes: leadData.notes
        });
        newlyAddedLeads.push(added);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Scraping completed! Successfully found and imported ${newlyAddedLeads.length} new prospects.`,
      count: newlyAddedLeads.length,
      data: newlyAddedLeads
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Scraping simulation failed' },
      { status: 500 }
    );
  }
}
