import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import bannerService from '../../services/bannerService';
import { useBootstrap } from '../../context/BootstrapContext';

function pickLowerPromos(data) {
  if (!data) return [];
  if (Array.isArray(data.promoBanners)) {
    const active = data.promoBanners.filter((b) => b.enabled !== false && b.image);
    return active.slice(1);
  }
  if (data.lowerPromoBanner && data.lowerPromoBanner.enabled !== false && data.lowerPromoBanner.image) {
    return [data.lowerPromoBanner];
  }
  return [];
}

const LowerPromoBanner = () => {
  const bootstrap = useBootstrap();
  const [banners, setBanners] = useState(() => pickLowerPromos(bootstrap?.banners));

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const data = await bannerService.getBanners();
        if (isMounted) setBanners(pickLowerPromos(data));
      } catch {}
    }

    if (bootstrap?.banners === undefined) {
      load();
    }

    const handleUpdate = (e) => {
      if (e.detail) {
        setBanners(pickLowerPromos(e.detail));
      }
    };
    window.addEventListener('banners-updated', handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('banners-updated', handleUpdate);
    };
  }, [bootstrap]);

  if (!banners || banners.length === 0) {
    return null;
  }

  return (
    <section className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-white space-y-6" id="lower-promo-section">
      {banners.map((banner, idx) => (
        <div key={banner.id || idx} className="max-w-7xl mx-auto overflow-hidden border border-neutral-200 hover:border-black transition-colors duration-300">
          <Link to={banner.link || '/shop'} className="block relative group overflow-hidden">
            <img
              src={banner.image}
              alt={banner.alt || 'Exclusive Offer Banner'}
              loading="lazy"
              decoding="async"
              className="w-full h-auto max-h-[360px] object-cover object-center group-hover:scale-[1.01] transition-transform duration-500"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/hero_banner_2.png';
              }}
            />
          </Link>
        </div>
      ))}
    </section>
  );
};

export default LowerPromoBanner;
