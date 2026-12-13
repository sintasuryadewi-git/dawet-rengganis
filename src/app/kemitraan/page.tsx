import type { Metadata } from 'next';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { C, waLink } from './_components/theme';
import StickyNav from './_components/StickyNav';
import HeroModels from './_components/HeroModels';
import ModelSelector from './_components/ModelSelector';
import ProductExperience from './_components/ProductExperience';
import DashboardShowcase from './_components/DashboardShowcase';
import CommissionSim from './_components/CommissionSim';
import JourneyTimeline from './_components/JourneyTimeline';
import SupportSection from './_components/SupportSection';
import FaqSection from './_components/FaqSection';
import FinalCta from './_components/FinalCta';
import MobileStickyCTA from './_components/MobileStickyCTA';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kemitraan Dawet Rengganis | Dropshipper & Stockist',
  description:
    'Jual Dawet Rengganis sebagai Dropshipper tanpa stok, atau Stockist dengan komisi Rp2.000 per botol mulai 25 botol per transaksi. Lima rasa, dua ukuran botol.',
  alternates: { canonical: 'https://dawetrengganis.com/kemitraan' },
  openGraph: {
    title: 'Kemitraan Dawet Rengganis | Dropshipper & Stockist',
    description: 'Satu produk, dua cara berbisnis. Pilih model yang paling cocok untukmu.',
    url: 'https://dawetrengganis.com/kemitraan',
    type: 'website',
    images: ['/hero-banner.jpg'],
  },
};

const FALLBACK_IMAGE = '/hero-banner.jpg';

/** Foto sajian asli dari katalog, dipakai sebagai konteks rasa (bukan foto botol). */
async function getFotoSajian(): Promise<string[]> {
  if (!isAdminConfigured()) return [];
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('products')
      .select('image_url, is_available')
      .eq('is_available', true)
      .order('created_at', { ascending: true })
      .limit(20);
    if (error || !data) return [];
    return data
      .map((p) => (typeof p.image_url === 'string' ? p.image_url.trim() : ''))
      .filter((u) => u !== '');
  } catch {
    return [];
  }
}

export default async function KemitraanPage() {
  const foto = await getFotoSajian();
  const heroImage = foto[0] ?? FALLBACK_IMAGE;
  const fotoRasa = foto[1] ?? foto[0] ?? null;

  return (
    <main style={{ background: C.ivory }} className="pb-20 lg:pb-0">
      <StickyNav />
      <HeroModels image={heroImage} />
      <ModelSelector />
      <ProductExperience fotoSajian={fotoRasa} />
      <DashboardShowcase />
      <CommissionSim />
      <JourneyTimeline />
      <SupportSection />
      <FaqSection />
      <FinalCta />

      <footer className="text-center px-6 py-10" style={{ background: C.brown }}>
        <p className="font-serif text-xl mb-1" style={{ color: C.ivory }}>Dawet Rengganis</p>
        <p className="text-sm mb-4" style={{ color: '#F7F3E999' }}>
          Minuman tradisional Indonesia dengan sentuhan modern.
        </p>
        <div className="flex gap-5 justify-center text-sm">
          <a href="https://instagram.com/dawet.rengganis" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: C.gold }}>@dawet.rengganis</a>
          <a href={waLink('Halo admin Dawet Rengganis, saya mau tanya soal kemitraan.')} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: C.gold }}>WhatsApp</a>
          <a href="/" className="underline" style={{ color: C.gold }}>Beranda</a>
        </div>
      </footer>

      <MobileStickyCTA />
    </main>
  );
}
