import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import bannerService from '../../services/bannerService';
import { useBootstrap } from '../../context/BootstrapContext';

function pickCollectionsState(data) {
  if (!data) {
    return { enabled: false, title: 'Curated Collections', subtitle: '', items: [] };
  }
  const enabled = data.featuredCollectionsEnabled !== false;
  const title = data.featuredCollectionsTitle || 'Curated Collections';
  const subtitle = data.featuredCollectionsSubtitle || 'Explore By Style & Vision Needs';
  const items = Array.isArray(data.featuredCollections)
    ? data.featuredCollections.filter((c) => c.enabled !== false)
    : [];
  return { enabled, title, subtitle, items };
}

const FeaturedCollectionsGrid = () => {
  const bootstrap = useBootstrap();
  const [state, setState] = useState(() => pickCollectionsState(bootstrap?.banners));

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const data = await bannerService.getBanners();
        if (isMounted) {
          setState(pickCollectionsState(data));
        }
      } catch {}
    }

    if (bootstrap?.banners === undefined) {
      load();
    }

    const handleUpdate = (e) => {
      if (e.detail) {
        setState(pickCollectionsState(e.detail));
      }
    };
    window.addEventListener('banners-updated', handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('banners-updated', handleUpdate);
    };
  }, [bootstrap]);

  if (!state.enabled || !state.items || state.items.length === 0) {
    return null;
  }

  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-neutral-100">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-8 sm:mb-10">
          <h2 className="text-xl sm:text-3xl font-extrabold text-black tracking-tight uppercase">
            {state.title}
          </h2>
          {state.subtitle && (
            <p className="text-[10px] sm:text-xs text-neutral-400 font-medium tracking-widest uppercase mt-1.5">
              {state.subtitle}
            </p>
          )}
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {state.items.map((item) => {
            const fitMode = item.fit || (item.image?.includes('.webp') ? 'contain' : 'cover');
            return (
              <Link
                key={item.id || item.title}
                to={item.link || '/shop'}
                className={`group relative aspect-square overflow-hidden border border-neutral-200 hover:border-black transition-all duration-300 block ${
                  fitMode === 'contain' ? 'bg-[#F8F7F4]' : 'bg-neutral-100'
                }`}
              >
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full object-center group-hover:scale-105 transition-transform duration-700 ease-out ${
                      fitMode === 'contain' ? 'object-contain p-4 pb-12' : 'object-cover'
                    }`}
                  />
                )}

                <div
                  className={`absolute inset-0 transition-colors duration-300 ${
                    fitMode === 'contain'
                      ? 'bg-gradient-to-t from-black/80 via-black/15 to-transparent group-hover:from-black/85'
                      : 'bg-gradient-to-t from-black/85 via-black/30 to-transparent group-hover:from-black/90'
                  }`}
                />

                {item.badge && (
                  <div className="absolute top-2.5 left-2.5 z-10">
                    <span className="px-2 py-0.5 text-[8px] sm:text-[9px] font-bold bg-black text-white tracking-widest uppercase">
                      {item.badge}
                    </span>
                  </div>
                )}

                <div className="absolute bottom-0 left-0 right-0 p-3 z-10 flex flex-col justify-end">
                  {item.tagline && (
                    <p className="text-[9px] sm:text-[10px] font-medium text-neutral-300 uppercase tracking-widest mb-0.5">
                      {item.tagline}
                    </p>
                  )}
                  <h3 className="text-xs sm:text-sm font-bold text-white leading-tight">
                    {item.title}
                  </h3>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-white group-hover:underline flex items-center gap-1 uppercase tracking-wider">
                      Explore <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturedCollectionsGrid;
