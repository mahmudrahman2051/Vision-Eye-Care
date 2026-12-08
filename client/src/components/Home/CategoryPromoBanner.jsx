import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import bannerService from '../../services/bannerService';
import { useBootstrap } from '../../context/BootstrapContext';

function pickCategoryPromo(data) {
  if (!data) return null;
  if (Array.isArray(data.promoBanners)) {
    const active = data.promoBanners.filter((b) => b.enabled !== false && b.image);
    return active.length > 0 ? active[0] : null;
  }
  if (data.categoryPromoBanner && data.categoryPromoBanner.enabled !== false && data.categoryPromoBanner.image) {
    return data.categoryPromoBanner;
  }
  return null;
}

const CategoryPromoBanner = () => {
  const bootstrap = useBootstrap();
  const [banner, setBanner] = useState(() => pickCategoryPromo(bootstrap?.banners));

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const data = await bannerService.getBanners();
        if (isMounted) setBanner(pickCategoryPromo(data));
      } catch {}
    }

    if (bootstrap?.banners === undefined) {
      load();
    }

    const handleUpdate = (e) => {
      if (e.detail) {
        setBanner(pickCategoryPromo(e.detail));
      }
    };
    window.addEventListener('banners-updated', handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('banners-updated', handleUpdate);
    };
  }, [bootstrap]);

  if (!banner || banner.enabled === false || !banner.image) {
    return null;
  }

  return (
    <section className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-white" id="category-promo-section">
      <div className="max-w-7xl mx-auto overflow-hidden border border-neutral-200 hover:border-black transition-colors duration-300">
        <Link to={banner.link || '/shop'} className="block relative group overflow-hidden">
          <img
            src={banner.image}
            alt={banner.alt || 'Promotional Banner'}
            loading="lazy"
            decoding="async"
            className="w-full h-auto max-h-[360px] object-cover object-center group-hover:scale-[1.01] transition-transform duration-500"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = '/hero_banner_1.png';
            }}
          />
        </Link>
      </div>
    </section>
  );
};

export default CategoryPromoBanner;
