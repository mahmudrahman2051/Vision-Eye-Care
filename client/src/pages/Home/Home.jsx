import React, { useState, useEffect } from 'react';
import HeroSection from '../../components/Home/HeroSection';
import TopCategorySection from '../../components/Home/TopCategorySection';
import FeaturedCollectionsGrid from '../../components/Home/FeaturedCollectionsGrid';
import CategoryPromoBanner from '../../components/Home/CategoryPromoBanner';
import ProductCarousel from '../../components/Home/ProductCarousel';
import LowerPromoBanner from '../../components/Home/LowerPromoBanner';
import bannerService from '../../services/bannerService';
import { useBootstrap } from '../../context/BootstrapContext';

const DEFAULT_CAROUSELS = [
  {
    id: 'new-arrivals',
    title: 'New Arrivals',
    subtitle: 'Handcrafted Precision & Minimalist Design',
    filterType: 'new_arrival',
    viewAllLink: '/shop?sort=newest',
    productCount: 10,
    enabled: true,
  },
  {
    id: 'best-sellers',
    title: 'Best Sellers',
    subtitle: 'Handcrafted Precision & Minimalist Design',
    filterType: 'bestseller',
    viewAllLink: '/shop?sort=popular',
    productCount: 10,
    enabled: true,
  },
];

function buildCarouselFetchParams(c) {
  if (c.filterType === 'bestseller') return { bestseller: 'true' };
  if (c.filterType === 'featured') return { featured: 'true' };
  if (c.filterType === 'category' && c.categorySlug) return { category: c.categorySlug };
  if (c.filterType === 'all') return {};
  return { new_arrival: 'true' };
}

export default function Home() {
  const bootstrap = useBootstrap();
  const [carousels, setCarousels] = useState(() =>
    Array.isArray(bootstrap?.banners?.homeCarousels)
      ? bootstrap.banners.homeCarousels
      : DEFAULT_CAROUSELS
  );

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const data = await bannerService.getBanners();
        if (mounted && Array.isArray(data?.homeCarousels)) {
          setCarousels(data.homeCarousels);
        }
      } catch {}
    }

    if (bootstrap?.banners === undefined) {
      load();
    }

    const handleUpdate = (e) => {
      if (Array.isArray(e.detail?.homeCarousels)) {
        setCarousels(e.detail.homeCarousels);
      }
    };
    window.addEventListener('banners-updated', handleUpdate);
    return () => {
      mounted = false;
      window.removeEventListener('banners-updated', handleUpdate);
    };
  }, [bootstrap]);

  const activeCarousels = carousels.filter((c) => c.enabled !== false);
  const firstCarousel = activeCarousels[0];
  const restCarousels = activeCarousels.slice(1);

  return (
    <div className="home-page bg-white min-h-screen">
      {/* 1. Hero Banner */}
      <HeroSection />

      {/* 2. Primary Product Carousel */}
      {firstCarousel && (
        <ProductCarousel
          key={firstCarousel.id || firstCarousel.title}
          title={firstCarousel.title}
          subtitle={firstCarousel.subtitle}
          fetchParams={buildCarouselFetchParams(firstCarousel)}
          viewAllLink={firstCarousel.viewAllLink || '/shop'}
          productCount={firstCarousel.productCount || 10}
        />
      )}

      {/* 3. Shop By Category Cards Grid */}
      <TopCategorySection />

      {/* 4. Secondary & Additional Customizable Product Carousels */}
      {restCarousels.map((c) => (
        <ProductCarousel
          key={c.id || c.title}
          title={c.title}
          subtitle={c.subtitle}
          fetchParams={buildCarouselFetchParams(c)}
          viewAllLink={c.viewAllLink || '/shop'}
          productCount={c.productCount || 10}
        />
      ))}

      {/* 5. Curated Collections Grid */}
      <FeaturedCollectionsGrid />

      {/* 6. Promotional Banners */}
      <CategoryPromoBanner />
      <LowerPromoBanner />
    </div>
  );
}
