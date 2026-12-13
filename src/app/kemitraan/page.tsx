import type { Metadata } from 'next';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { C, waLink } from './_components/theme';
import PartnershipHero from './_components/PartnershipHero';
import PartnershipBenefits from './_components/PartnershipBenefits';
import ProductShowcase, { type ShowcaseProduct } from './_components/ProductShowcase';
import PartnershipSteps from './_components/PartnershipSteps';
import CommissionCalculator from './_components/CommissionCalculator';
import PartnerSupport from './_components/PartnerSupport';
import PartnershipCommitment from './_components/PartnershipCommitment';
import PartnershipFAQ from './_components/PartnershipFAQ';
import PartnershipFinalCTA from './_components/PartnershipFinalCTA';
import MobileStickyCTA from './_components/MobileStickyCTA';
import KemitraanForm from './KemitraanForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kemitraan Dawet Rengganis | Peluang Usaha Minuman',
  description:
    'Bergabung menjadi mitra Dawet Rengganis. Kenalkan minuman tradisional dengan sentuhan modern dan dapatkan peluang komisi dengan dukungan produk serta materi promosi.',
  alternates: { canonical: 'https://dawetrengganis.com/kemitraan' },
  openGraph: {
    title: 'Kemitraan Dawet Rengganis | Peluang Usaha Minuman',
    description:
      'Tanpa stok, tanpa produksi, tanpa mengurus kirim. Kenalkan Dawet Rengganis dan dapatkan komisi dari setiap botol terjual.',
    url: 'https://dawetrengganis.com/kemitraan',
    type: 'website',
    images: ['/hero-banner.jpg'],
  },
};

const HERO_IMAGE = '/hero-banner.jpg';

/** Ambil produk nyata yang punya foto asli. Produk tanpa foto sengaja dilewati. */
async function getShowcaseProducts(): Promise<ShowcaseProduct[]> {
  if (!isAdminConfigured()) return [];
  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('id, name, tagline, description, price, image_url, is_available')
      .eq('is_available', true)
      .order('created_at', { ascending: true })
      .limit(5);
    if (error || !data) return [];
    return data
      .filter((p) => typeof p.image_url === 'string' && p.image_url.trim() !== '')
      .map((p) => ({
        id: String(p.id),
        name: String(p.name),
        tagline: p.tagline ? String(p.tagline) : null,
        description: p.description ? String(p.description) : null,
        price: Number(p.price) || 0,
        imageUrl: String(p.image_url),
      }));
  } catch {
    return [];
  }
}

export default async function KemitraanPage() {
  const products = await getShowcaseProducts();
  const finalImage = products[0]?.imageUrl ?? HERO_IMAGE;

  return (
    <main style={{ background: C.ivory }} className="pb-20 lg:pb-0">
      <PartnershipHero heroImage={HERO_IMAGE} />
      <PartnershipBenefits />
      <ProductShowcase products={products} />
      <PartnershipSteps />
      <CommissionCalculator />
      <PartnerSupport />
      <PartnershipCommitment />

      {/* SECTION — Pendaftaran */}
      <section id="daftar" className="max-w-xl mx-auto px-6 py-16 sm:py-20 scroll-mt-4">
        <p className="text-center text-[11px] tracking-[0.3em] uppercase mb-3" style={{ color: C.gold }}>
          Pendaftaran
        </p>
        <h2 className="font-serif text-[1.8rem] sm:text-4xl text-center mb-3" style={{ color: C.forest }}>
          Daftar Jadi Mitra
        </h2>
        <p className="text-center text-[15px] leading-relaxed mb-8" style={{ color: C.brown }}>
          Isi datamu, lalu lanjutkan ke halaman aktivasi. Prosesnya hanya beberapa menit.
        </p>
        <KemitraanForm />
      </section>

      <PartnershipFAQ />
      <PartnershipFinalCTA image={finalImage} />

      <footer className="text-center px-6 py-10" style={{ background: C.brown }}>
        <p className="font-serif text-xl mb-1" style={{ color: C.ivory }}>Dawet Rengganis</p>
        <p className="text-sm mb-4" style={{ color: '#F7F3E999' }}>
          Minuman tradisional Indonesia dengan sentuhan modern.
        </p>
        <div className="flex gap-5 justify-center text-sm">
          <a href="https://instagram.com/dawet.rengganis" target="_blank" rel="noopener noreferrer"
            className="underline" style={{ color: C.gold }}>@dawet.rengganis</a>
          <a href={waLink('Halo admin Dawet Rengganis, saya mau tanya soal kemitraan.')}
            target="_blank" rel="noopener noreferrer" className="underline" style={{ color: C.gold }}>WhatsApp</a>
          <a href="/" className="underline" style={{ color: C.gold }}>Beranda</a>
        </div>
      </footer>

      <MobileStickyCTA />
    </main>
  );
}
