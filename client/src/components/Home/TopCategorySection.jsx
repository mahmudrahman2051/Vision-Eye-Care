import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import bannerService from '../../services/bannerService';
import { useBootstrap } from '../../context/BootstrapContext';

function buildTopCategoryState(bannerData, dbCategories = []) {
  if (bannerData) {
    const enabled = bannerData.topCategoriesEnabled !== false;
    const title = bannerData.topCategoriesTitle || 'Shop By Category';
    const subtitle = bannerData.topCategoriesSubtitle || 'Find Your Perfect Frame';
    if (Array.isArray(bannerData.topCategories)) {
      return {
        enabled,
        title,
        subtitle,
        items: bannerData.topCategories.filter((c) => c.enabled !== false),
      };
    }
  }

  // Secondary fallback strictly from active DB categories with images (no hardcoded placeholders)
  const items = (Array.isArray(dbCategories) ? dbCategories : [])
    .filter((c) => c.image_url)
    .slice(0, 6)
    .map((c) => ({
      id: c.id,
      title: c.name,
      subtitle: c.product_count ? `${c.product_count} Frames` : c.description || '',
      link: `/shop?category=${c.slug || c.id}`,
      image: c.image_url,
      fit: c.image_url.includes('.webp') ? 'contain' : 'cover',
    }));

  return {
    enabled: items.length > 0,
    title: 'Shop By Category',
    subtitle: 'Find Your Perfect Frame',
    items,
  };
}

const TopCategorySection = () => {
  const bootstrap = useBootstrap();
  const [section, setSection] = useState(() =>
    buildTopCategoryState(bootstrap?.banners, bootstrap?.categories)
  );

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const data = await bannerService.getBanners();
        if (mounted && data) {
          setSection(buildTopCategoryState(data, bootstrap?.categories));
        }
      } catch {}
    }

    if (bootstrap?.banners === undefined) {
      load();
    }

    const handleUpdate = (e) => {
      if (e.detail) {
        setSection(buildTopCategoryState(e.detail, bootstrap?.categories));
      }
    };
    window.addEventListener('banners-updated', handleUpdate);
    return () => {
      mounted = false;
      window.removeEventListener('banners-updated', handleUpdate);
    };
  }, [bootstrap]);

  if (!section.enabled || !section.items || section.items.length === 0) {
    return null;
  }

  const gridColsClass =
    section.items.length >= 6
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
      : section.items.length === 4
      ? 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';

  return (
    <section className="py-10 sm:py-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-neutral-100">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-8 sm:mb-10">
          <h2 className="text-xl sm:text-3xl font-extrabold text-black tracking-tight uppercase">
            {section.title}
          </h2>
          {section.subtitle && (
            <p className="text-[10px] sm:text-xs text-neutral-400 font-medium tracking-widest uppercase mt-1.5">
              {section.subtitle}
            </p>
          )}
        </div>

        {/* Category Cards Grid */}
        <div className={`grid ${gridColsClass} gap-4 sm:gap-5`}>
          {section.items.map((cat) => {
            const fitMode = cat.fit || (cat.image?.includes('.webp') ? 'contain' : 'cover');
            return (
              <Link
                key={cat.id || cat.title}
                to={cat.link || '/shop'}
                className="group flex flex-col items-center text-center"
              >
                <div
                  className={`w-full aspect-[4/5] overflow-hidden relative border border-neutral-200 group-hover:border-black transition-colors duration-300 ${
                    fitMode === 'contain' ? 'bg-[#F8F7F4] flex items-center justify-center p-4' : 'bg-neutral-100'
                  }`}
                >
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.title}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full object-center group-hover:scale-105 transition-transform duration-700 ease-out ${
                        fitMode === 'contain' ? 'object-contain' : 'object-cover'
                      }`}
                    />
                  ) : (
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                      {cat.title}
                    </span>
                  )}
                </div>

                <div className="mt-3.5 space-y-0.5">
                  <div className="flex items-center justify-center gap-1.5">
                    <span className="text-[11px] sm:text-xs font-bold text-black uppercase tracking-wider group-hover:underline">
                      {cat.title}
                    </span>
                    <span className="text-xs text-black group-hover:translate-x-1 transition-transform">
                      →
                    </span>
                  </div>
                  {cat.subtitle && (
                    <p className="text-[10px] text-neutral-500 font-medium tracking-wide">
                      {cat.subtitle}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TopCategorySection;
