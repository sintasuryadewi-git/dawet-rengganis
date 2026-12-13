import type { Metadata } from 'next';
import { getSupabaseAdmin, isAdminConfigured } from '@/lib/supabaseAdmin';
import { C, waLink } from './_components/theme';
import HeroLede from './_components/HeroLede';
import ProductGallery, { type GalleryProduct } from './_components/ProductGallery';
import BenefitsSplit from './_components/BenefitsSplit';
import CalculatorWidget from './_components/CalculatorWidget';
import StepsTimeline from './_components/StepsTimeline';
import InfoFaq from './_components/InfoFaq';
import FinalCtaForm from './_components/FinalCtaForm';
import MobileStickyCTA from './_components/MobileStickyCTA';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kemitraan Dawet Rengganis | Peluang Usaha Minuman',
  description:
    'Jual Dawet Rengganis tanpa stok dan tanpa produksi sendiri. Dapatkan komisi dari setiap penjualan, dengan katalog dan materi promosi yang kami siapkan.',
  alternates: { canonical: 'https://dawetrengganis.com/kemitraan' },
  openGraph: {
    title: 'Kemitraan Dawet Rengganis | Peluang Usaha Minuman',
    description: 'Jual Dawet Rengganis. Kami bantu urus sisanya.',
    url: 'https://dawetrengganis.com/kemitraan',
    type: 'website',
    images: ['/hero-banner.jpg'],
  },
};

const FALLBACK_IMAGE = '/hero-banner.jpg';

/** Produk nyata yang punya foto asli; yang tanpa foto sengaja dilewati. */
async function getProducts(): Promise<GalleryProduct[]> {
  if (!isAdminConfigured()) return [];
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('products')
      .select('id, name, tagline, description, price, image_url, is_available')
      .eq('is_available', true)
      .order('created_at', { ascending: true })
      .limit(8);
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
  const products = await getProducts();
  const heroImage = products[0]?.imageUrl ?? FALLBACK_IMAGE;
  const benefitImage = products[1]?.imageUrl ?? FALLBACK_IMAGE;
  const ctaImage = products[2]?.imageUrl ?? FALLBACK_IMAGE;

  return (
    <main style={{ background: C.ivory }} className="pb-20 lg:pb-0">
      <HeroLede image={heroImage} />
      <ProductGallery products={products} />
      <BenefitsSplit image={benefitImage} />
      <CalculatorWidget />
      <StepsTimeline />
      <InfoFaq />
      <FinalCtaForm image={ctaImage} />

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
