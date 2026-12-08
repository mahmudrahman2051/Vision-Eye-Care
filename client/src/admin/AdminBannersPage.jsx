import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FiImage,
  FiPlus,
  FiTrash2,
  FiSave,
  FiRotateCcw,
  FiArrowUp,
  FiArrowDown,
  FiClock,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import bannerService from '../services/bannerService';
import ImageUploadBox from '../components/Common/ImageUploadBox';

const DEFAULT_BLOCKS = {
  heroBanners: [
    {
      id: 1,
      src: '/hero_banner_1.png',
      alt: 'Vision Eye Care Atelier Collection',
      title: 'Bespoke Titanium & Japanese Acetate',
      subtitle: 'Engineered for uncompromising visual clarity',
      ctaText: 'Explore Collection',
      ctaLink: '/shop',
    },
    {
      id: 2,
      src: '/hero_banner_2.png',
      alt: 'Polarized Designer Sunglasses',
      title: 'Polarized Architectural Sunglasses',
      subtitle: '100% UV400 protection crafted for Bangladesh sunshine',
      ctaText: 'Shop Sunglasses',
      ctaLink: '/shop?category=sunglasses',
    },
    {
      id: 3,
      src: '/hero_banner_3.png',
      alt: 'Everyday Optical Frames',
      title: 'Featherlight Everyday Frames',
      subtitle: 'Custom CNC lens fitting crafted in Dhaka',
      ctaText: 'Shop Prescription',
      ctaLink: '/shop?category=prescription-glasses',
    },
  ],
  heroInterval: 5000,
  promoBanners: [
    {
      id: 'category-promo',
      title: 'Category Promo Banner',
      placement: 'category',
      image: '/promo_banner.png',
      alt: 'Vision Eye Care Featured Collection',
      link: '/shop?featured=true',
      enabled: true,
    },
    {
      id: 'lower-promo',
      title: 'Lower Promo Banner',
      placement: 'lower',
      image: '/lower_banner.png',
      alt: 'Vision Eye Care Popular Drops',
      link: '/shop?sort=popular',
      enabled: true,
    },
  ],
  topCategoriesEnabled: true,
  topCategoriesTitle: 'Shop By Category',
  topCategoriesSubtitle: 'Find Your Perfect Frame',
  topCategories: [
    {
      id: 'sunglasses',
      title: 'Sunglasses',
      subtitle: '38 Designer Frames',
      link: '/shop?category=sunglasses',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-016/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'prescription-glasses',
      title: 'Prescription Glasses',
      subtitle: '56 Optical Frames',
      link: '/shop?category=prescription-glasses',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-080/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'men-frames',
      title: "Men's Eyewear",
      subtitle: 'Browline & Classic',
      link: '/shop?gender=men',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-040/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'women-frames',
      title: "Women's Eyewear",
      subtitle: 'Cat-Eye & Oval',
      link: '/shop?gender=women',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-093/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'sports-eyewear',
      title: 'Sports Eyewear',
      subtitle: '6 Shield & Wrap Frames',
      link: '/shop?category=sports',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-006/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'kids-eyewear',
      title: 'Kids Eyewear',
      subtitle: '8 Flexible Frames',
      link: '/shop?category=kids',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-101/01.webp',
      fit: 'contain',
      enabled: true,
    },
  ],
  featuredCollectionsEnabled: true,
  featuredCollectionsTitle: 'Curated Collections',
  featuredCollectionsSubtitle: 'Explore By Style & Vision Needs',
  featuredCollections: [
    {
      id: 'polarized-shades',
      title: 'Polarized Sunglasses',
      tagline: '100% UV400 Shield',
      badge: 'POPULAR',
      dotColor: 'bg-amber-500',
      link: '/shop?category=sunglasses',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-022/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'optical-acetate',
      title: 'Optical & Acetate',
      tagline: 'Daily Prescription',
      badge: 'BESTSELLER',
      dotColor: 'bg-emerald-500',
      link: '/shop?category=prescription-glasses',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-030/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'luxury-browline',
      title: 'Browline & Navigator',
      tagline: 'Signature Silhouette',
      badge: 'TRENDING',
      dotColor: 'bg-indigo-500',
      link: '/shop?search=Browline',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-060/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'women-cateye',
      title: "Women's Cat-Eye",
      tagline: 'Handcrafted Elegance',
      badge: 'PREMIUM',
      dotColor: 'bg-rose-500',
      link: '/shop?gender=women',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-093/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'sports-shield',
      title: 'Active & Sports',
      tagline: 'Impact Resistant TR90',
      badge: 'PRO GEAR',
      dotColor: 'bg-sky-500',
      link: '/shop?category=sports',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-010/01.webp',
      fit: 'contain',
      enabled: true,
    },
    {
      id: 'kids-flex',
      title: 'Kids Flexible TR90',
      tagline: 'Safe & Featherlight',
      badge: 'NEW',
      dotColor: 'bg-violet-500',
      link: '/shop?category=kids',
      image: 'https://br-wispy-shadow-b4adn8lq.storage.c-6.us-east-2.aws.neon.tech/products/mrm-103/01.webp',
      fit: 'contain',
      enabled: true,
    },
  ],
  homeCarousels: [
    {
      id: 'new-arrivals',
      title: 'New Arrivals',
      subtitle: 'Latest Curated Arrivals',
      filterType: 'new_arrival',
      categorySlug: '',
      viewAllLink: '/shop?sort=newest',
      productCount: 10,
      enabled: true,
    },
    {
      id: 'best-sellers',
      title: 'Best Sellers',
      subtitle: 'Handcrafted Precision & Minimalist Design',
      filterType: 'bestseller',
      categorySlug: '',
      viewAllLink: '/shop?sort=popular',
      productCount: 10,
      enabled: true,
    },
  ],
  navLinks: [
    { id: 'nav-glasses', label: 'Glasses', to: '/shop?category=prescription-glasses', enabled: true },
    { id: 'nav-sunglasses', label: 'Sunglasses', to: '/shop?category=sunglasses', enabled: true },
    { id: 'nav-sports', label: 'Sports', to: '/shop?category=sports', enabled: true },
    { id: 'nav-kids', label: 'Kids', to: '/shop?category=kids', enabled: true },
    { id: 'nav-all', label: 'All Frames', to: '/shop', enabled: true },
  ],
};

const DOT_COLORS = [
  { label: 'Emerald Green', value: 'bg-emerald-500' },
  { label: 'Amber Gold', value: 'bg-amber-500' },
  { label: 'Indigo Blue', value: 'bg-indigo-500' },
  { label: 'Rose Pink', value: 'bg-rose-500' },
  { label: 'Sky Cyan', value: 'bg-sky-500' },
  { label: 'Violet Purple', value: 'bg-violet-500' },
];

const VALID_TABS = new Set(['hero', 'top-categories', 'promos', 'collections', 'carousels', 'nav']);

export default function AdminBannersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = VALID_TABS.has(searchParams.get('tab')) ? searchParams.get('tab') : 'top-categories';
  const [data, setData] = useState(DEFAULT_BLOCKS);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (VALID_TABS.has(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await bannerService.getBanners();
        if (res) {
          setData({
            ...DEFAULT_BLOCKS,
            ...res,
            heroBanners: Array.isArray(res.heroBanners) ? res.heroBanners : DEFAULT_BLOCKS.heroBanners,
            promoBanners: Array.isArray(res.promoBanners) ? res.promoBanners : DEFAULT_BLOCKS.promoBanners,
            topCategories: Array.isArray(res.topCategories) ? res.topCategories : DEFAULT_BLOCKS.topCategories,
            featuredCollections: Array.isArray(res.featuredCollections)
              ? res.featuredCollections
              : DEFAULT_BLOCKS.featuredCollections,
            homeCarousels: Array.isArray(res.homeCarousels) ? res.homeCarousels : DEFAULT_BLOCKS.homeCarousels,
            navLinks: Array.isArray(res.navLinks) ? res.navLinks : DEFAULT_BLOCKS.navLinks,
          });
        }
      } catch {
        toast.error('Failed loading storefront blocks from database');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async (e) => {
    e?.preventDefault();
    try {
      setSaving(true);
      await bannerService.updateBanners(data);
      toast.success('All storefront sections saved and published!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed saving storefront configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Reset all banners, category cards, carousels, and navigation to defaults?')) {
      setData(DEFAULT_BLOCKS);
      toast.success('Reset to template defaults. Click Save Changes to publish.');
    }
  };

  // Generic list helper for any editable card/link/carousel array
  const updateListField = (listKey, index, field, value) => {
    setData((prev) => {
      const nextList = [...(prev[listKey] || [])];
      nextList[index] = { ...nextList[index], [field]: value };
      return { ...prev, [listKey]: nextList };
    });
  };

  const moveListItem = (listKey, index, dir) => {
    setData((prev) => {
      const list = [...(prev[listKey] || [])];
      const target = index + dir;
      if (target < 0 || target >= list.length) return prev;
      const tmp = list[index];
      list[index] = list[target];
      list[target] = tmp;
      return { ...prev, [listKey]: list };
    });
  };

  const removeListItem = (listKey, index) => {
    setData((prev) => ({
      ...prev,
      [listKey]: (prev[listKey] || []).filter((_, i) => i !== index),
    }));
  };

  const addListItem = (listKey, template) => {
    setData((prev) => ({
      ...prev,
      [listKey]: [...(prev[listKey] || []), { ...template, id: `${listKey}-${Date.now()}` }],
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-black">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
        <span className="ml-3 font-bold text-sm">Loading storefront blocks...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fadeIn pb-16 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
        <div>
          <h1 className="text-2xl font-black text-black tracking-tight uppercase">
            Homepage Content, Category Cards &amp; Navigation
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Every section on the storefront is customizable here: Hero Slider, Shop By Category cards, Promo Banners, Curated Collections, Product Carousels, and Header Links.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-none text-xs font-bold uppercase tracking-wider text-neutral-600 hover:text-black hover:bg-neutral-100 transition-colors cursor-pointer border border-neutral-200"
          >
            <FiRotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-none bg-black hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-50 cursor-pointer shadow-sm"
          >
            <FiSave className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-200 pb-2 flex-wrap">
        {[
          { id: 'top-categories', label: `Shop By Category (${data.topCategories.length})` },
          { id: 'hero', label: `Hero Slider (${data.heroBanners.length})` },
          { id: 'promos', label: `Promo Banners (${data.promoBanners.length})` },
          { id: 'collections', label: `Curated Collections (${data.featuredCollections.length})` },
          { id: 'carousels', label: `Product Carousels (${data.homeCarousels.length})` },
          { id: 'nav', label: `Header Nav Links (${data.navLinks.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => switchTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-black text-white shadow-sm'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-black'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: SHOP BY CATEGORY CARDS */}
      {activeTab === 'top-categories' && (
        <div className="space-y-6">
          <div className="bg-white border border-neutral-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-100">
              <span className="text-xs font-black uppercase tracking-wider text-black">
                Section Header &amp; Visibility
              </span>
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.topCategoriesEnabled !== false}
                  onChange={(e) => setData((p) => ({ ...p, topCategoriesEnabled: e.target.checked }))}
                />
                Show Shop By Category on Homepage
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider block mb-1">
                  Section Title
                </label>
                <input
                  type="text"
                  value={data.topCategoriesTitle || ''}
                  onChange={(e) => setData((p) => ({ ...p, topCategoriesTitle: e.target.value }))}
                  className="w-full bg-white text-xs px-3 py-2 border border-neutral-300 focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider block mb-1">
                  Section Subtitle
                </label>
                <input
                  type="text"
                  value={data.topCategoriesSubtitle || ''}
                  onChange={(e) => setData((p) => ({ ...p, topCategoriesSubtitle: e.target.value }))}
                  className="w-full bg-white text-xs px-3 py-2 border border-neutral-300 focus:border-black focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-xs text-neutral-500">
              Add, edit, reorder, or hide any category card rendered in Shop By Category on the homepage.
            </p>
            <button
              type="button"
              onClick={() =>
                addListItem('topCategories', {
                  title: 'New Eyewear Category',
                  subtitle: 'Explore Frames',
                  link: '/shop',
                  image: '',
                  fit: 'contain',
                  enabled: true,
                })
              }
              className="flex items-center gap-1.5 px-4 py-2 bg-black hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <FiPlus className="w-3.5 h-3.5" /> Add Category Card
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.topCategories.map((card, index) => (
              <div
                key={card.id || index}
                className={`bg-white border p-5 space-y-4 ${
                  card.enabled !== false ? 'border-neutral-200' : 'border-neutral-200 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 bg-black text-white text-xs font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="text-xs font-black uppercase text-black">{card.title}</span>
                    <button
                      type="button"
                      onClick={() => updateListField('topCategories', index, 'enabled', card.enabled === false)}
                      className={`text-[10px] font-bold px-2 py-0.5 border cursor-pointer ${
                        card.enabled !== false
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                      }`}
                    >
                      {card.enabled !== false ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveListItem('topCategories', index, -1)}
                      disabled={index === 0}
                      className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                    >
                      <FiArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveListItem('topCategories', index, 1)}
                      disabled={index === data.topCategories.length - 1}
                      className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                    >
                      <FiArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeListItem('topCategories', index)}
                      className="p-1 text-red-500 hover:text-red-700 ml-1 cursor-pointer"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider block mb-1">
                      Card Title *
                    </label>
                    <input
                      type="text"
                      value={card.title || ''}
                      onChange={(e) => updateListField('topCategories', index, 'title', e.target.value)}
                      className="w-full bg-white text-xs font-semibold px-3 py-2 border border-neutral-300 focus:border-black focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider block mb-1">
                      Subtitle / Item Count
                    </label>
                    <input
                      type="text"
                      value={card.subtitle || ''}
                      onChange={(e) => updateListField('topCategories', index, 'subtitle', e.target.value)}
                      placeholder="e.g. 38 Designer Frames"
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300 focus:border-black focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider block mb-1">
                      Destination URL
                    </label>
                    <input
                      type="text"
                      value={card.link || ''}
                      onChange={(e) => updateListField('topCategories', index, 'link', e.target.value)}
                      placeholder="/shop?category=sunglasses"
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300 focus:border-black focus:outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider block mb-1">
                      Image Fit
                    </label>
                    <select
                      value={card.fit || 'contain'}
                      onChange={(e) => updateListField('topCategories', index, 'fit', e.target.value)}
                      className="w-full bg-white text-xs px-2.5 py-2 border border-neutral-300 focus:border-black focus:outline-none"
                    >
                      <option value="contain">Studio Frame (Uncropped)</option>
                      <option value="cover">Full Lifestyle Cover</option>
                    </select>
                  </div>
                </div>

                <ImageUploadBox
                  value={card.image}
                  onChange={(url) => updateListField('topCategories', index, 'image', url)}
                  label="Category Card Photo"
                  helpText="Upload a crisp frame photo or paste a Neon Storage image URL."
                  aspectRatio="square"
                  maxWidth={900}
                  maxHeight={900}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: HERO BANNER SLIDER */}
      {activeTab === 'hero' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-neutral-700 flex items-center gap-1.5 uppercase tracking-wider">
                <FiClock className="w-3.5 h-3.5 text-black" /> Slide Interval:
              </label>
              <select
                value={data.heroInterval}
                onChange={(e) => setData((prev) => ({ ...prev, heroInterval: Number(e.target.value) }))}
                className="bg-neutral-50 text-xs font-bold px-3 py-1.5 border border-neutral-300 focus:outline-none focus:border-black"
              >
                <option value={3000}>3 Seconds</option>
                <option value={5000}>5 Seconds (Recommended)</option>
                <option value={7000}>7 Seconds</option>
                <option value={10000}>10 Seconds</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                addListItem('heroBanners', {
                  src: '/hero_banner_1.png',
                  alt: 'Seasonal Eyewear Campaign',
                  title: 'New Season Frames',
                  subtitle: 'Handcrafted titanium and acetate eyewear',
                  ctaText: 'Shop Now',
                  ctaLink: '/shop',
                })
              }
              className="flex items-center gap-1.5 px-4 py-2 bg-black text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 cursor-pointer"
            >
              <FiPlus className="w-3.5 h-3.5" /> Add Slide
            </button>
          </div>

          <div className="space-y-4">
            {data.heroBanners.map((slide, index) => (
              <div key={slide.id || index} className="bg-white border border-neutral-200 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                  <span className="text-xs font-bold text-black uppercase tracking-wider">
                    Slide #{index + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveListItem('heroBanners', index, -1)}
                      disabled={index === 0}
                      className="p-1.5 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                    >
                      <FiArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveListItem('heroBanners', index, 1)}
                      disabled={index === data.heroBanners.length - 1}
                      className="p-1.5 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                    >
                      <FiArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeListItem('heroBanners', index)}
                      className="p-1.5 text-red-500 hover:text-red-700 ml-2 cursor-pointer"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <ImageUploadBox
                  value={slide.src}
                  onChange={(url) => updateListField('heroBanners', index, 'src', url)}
                  label="Hero Slide Banner Image"
                  aspectRatio="banner"
                  maxWidth={1920}
                  maxHeight={900}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-100">
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider block mb-1">
                      Headline
                    </label>
                    <input
                      type="text"
                      value={slide.title || ''}
                      onChange={(e) => updateListField('heroBanners', index, 'title', e.target.value)}
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300 focus:border-black focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider block mb-1">
                      Alt Text
                    </label>
                    <input
                      type="text"
                      value={slide.alt || ''}
                      onChange={(e) => updateListField('heroBanners', index, 'alt', e.target.value)}
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300 focus:border-black focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider block mb-1">
                      Destination Link
                    </label>
                    <input
                      type="text"
                      value={slide.ctaLink || ''}
                      onChange={(e) => updateListField('heroBanners', index, 'ctaLink', e.target.value)}
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300 focus:border-black focus:outline-none font-mono"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: PROMO BANNERS */}
      {activeTab === 'promos' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-xs text-neutral-500">
              Add, reorder, toggle, or delete promotional banners displayed between homepage sections.
            </p>
            <button
              type="button"
              onClick={() =>
                addListItem('promoBanners', {
                  title: `Promotional Banner #${data.promoBanners.length + 1}`,
                  image: '/promo_banner.png',
                  alt: 'Special Eyewear Promotion',
                  link: '/shop',
                  enabled: true,
                })
              }
              className="flex items-center gap-1.5 px-4 py-2 bg-black text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <FiPlus className="w-4 h-4" /> Add Promotional Banner
            </button>
          </div>

          {data.promoBanners.length === 0 ? (
            <div className="bg-white border border-neutral-200 p-10 text-center space-y-2">
              <FiImage className="w-8 h-8 text-neutral-300 mx-auto" />
              <p className="text-xs text-neutral-500">No promotional banners configured.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.promoBanners.map((banner, index) => (
                <div
                  key={banner.id || index}
                  className={`bg-white border p-5 space-y-4 ${
                    banner.enabled !== false ? 'border-neutral-200' : 'border-neutral-200 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase">{banner.title || `Banner #${index + 1}`}</span>
                      <button
                        type="button"
                        onClick={() => updateListField('promoBanners', index, 'enabled', banner.enabled === false)}
                        className={`text-[10px] font-bold px-2 py-0.5 border cursor-pointer ${
                          banner.enabled !== false
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                        }`}
                      >
                        {banner.enabled !== false ? 'Active' : 'Hidden'}
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveListItem('promoBanners', index, -1)}
                        disabled={index === 0}
                        className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                      >
                        <FiArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveListItem('promoBanners', index, 1)}
                        disabled={index === data.promoBanners.length - 1}
                        className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                      >
                        <FiArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeListItem('promoBanners', index)}
                        className="p-1 text-red-500 hover:text-red-700 ml-2 cursor-pointer"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <ImageUploadBox
                    value={banner.image}
                    onChange={(url) => updateListField('promoBanners', index, 'image', url)}
                    label="Promotional Banner Image"
                    aspectRatio="banner"
                    maxWidth={1600}
                    maxHeight={600}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-100">
                    <input
                      type="text"
                      value={banner.title || ''}
                      onChange={(e) => updateListField('promoBanners', index, 'title', e.target.value)}
                      placeholder="Banner Title"
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300"
                    />
                    <input
                      type="text"
                      value={banner.alt || ''}
                      onChange={(e) => updateListField('promoBanners', index, 'alt', e.target.value)}
                      placeholder="Alt text"
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300"
                    />
                    <input
                      type="text"
                      value={banner.link || ''}
                      onChange={(e) => updateListField('promoBanners', index, 'link', e.target.value)}
                      placeholder="/shop"
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300 font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: FEATURED COLLECTIONS GRID */}
      {activeTab === 'collections' && (
        <div className="space-y-6">
          <div className="bg-white border border-neutral-200 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <span className="text-xs font-black uppercase tracking-wider text-black">
                Curated Collections Header &amp; Visibility
              </span>
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.featuredCollectionsEnabled !== false}
                  onChange={(e) => setData((p) => ({ ...p, featuredCollectionsEnabled: e.target.checked }))}
                />
                Show Curated Collections on Homepage
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={data.featuredCollectionsTitle || ''}
                onChange={(e) => setData((p) => ({ ...p, featuredCollectionsTitle: e.target.value }))}
                placeholder="Section Title"
                className="w-full bg-white text-xs px-3 py-2 border border-neutral-300"
              />
              <input
                type="text"
                value={data.featuredCollectionsSubtitle || ''}
                onChange={(e) => setData((p) => ({ ...p, featuredCollectionsSubtitle: e.target.value }))}
                placeholder="Section Subtitle"
                className="w-full bg-white text-xs px-3 py-2 border border-neutral-300"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                addListItem('featuredCollections', {
                  title: 'New Collection',
                  tagline: 'Shop Curated Frames',
                  badge: 'NEW',
                  dotColor: 'bg-amber-500',
                  link: '/shop',
                  image: '',
                  fit: 'contain',
                  enabled: true,
                })
              }
              className="flex items-center gap-1.5 px-4 py-2 bg-black text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <FiPlus className="w-3.5 h-3.5" /> Add Collection Card
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.featuredCollections.map((card, index) => (
              <div
                key={card.id || index}
                className={`bg-white border p-5 space-y-3 ${
                  card.enabled !== false ? 'border-neutral-200' : 'border-neutral-200 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase">#{index + 1}: {card.title}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateListField('featuredCollections', index, 'enabled', card.enabled === false)
                      }
                      className={`text-[10px] font-bold px-2 py-0.5 border cursor-pointer ${
                        card.enabled !== false
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                      }`}
                    >
                      {card.enabled !== false ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveListItem('featuredCollections', index, -1)}
                      disabled={index === 0}
                      className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                    >
                      <FiArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveListItem('featuredCollections', index, 1)}
                      disabled={index === data.featuredCollections.length - 1}
                      className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                    >
                      <FiArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeListItem('featuredCollections', index)}
                      className="p-1 text-red-500 hover:text-red-700 ml-1 cursor-pointer"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={card.title || ''}
                    onChange={(e) => updateListField('featuredCollections', index, 'title', e.target.value)}
                    placeholder="Title"
                    className="w-full bg-white text-xs font-semibold px-2.5 py-1.5 border border-neutral-300"
                  />
                  <input
                    type="text"
                    value={card.tagline || ''}
                    onChange={(e) => updateListField('featuredCollections', index, 'tagline', e.target.value)}
                    placeholder="Tagline"
                    className="w-full bg-white text-xs px-2.5 py-1.5 border border-neutral-300"
                  />
                  <input
                    type="text"
                    value={card.badge || ''}
                    onChange={(e) => updateListField('featuredCollections', index, 'badge', e.target.value.toUpperCase())}
                    placeholder="Badge"
                    className="w-full bg-white text-xs font-bold px-2.5 py-1.5 border border-neutral-300 uppercase"
                  />
                  <select
                    value={card.dotColor || 'bg-amber-500'}
                    onChange={(e) => updateListField('featuredCollections', index, 'dotColor', e.target.value)}
                    className="w-full bg-white text-xs font-bold px-2 py-1.5 border border-neutral-300"
                  >
                    {DOT_COLORS.map((col) => (
                      <option key={col.value} value={col.value}>
                        {col.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={card.link || ''}
                    onChange={(e) => updateListField('featuredCollections', index, 'link', e.target.value)}
                    placeholder="/shop"
                    className="col-span-2 bg-white text-xs px-2.5 py-1.5 border border-neutral-300 font-mono"
                  />
                  <select
                    value={card.fit || 'contain'}
                    onChange={(e) => updateListField('featuredCollections', index, 'fit', e.target.value)}
                    className="bg-white text-xs px-2 py-1.5 border border-neutral-300"
                  >
                    <option value="contain">Studio Contain</option>
                    <option value="cover">Full Cover</option>
                  </select>
                </div>

                <ImageUploadBox
                  value={card.image}
                  onChange={(url) => updateListField('featuredCollections', index, 'image', url)}
                  label="Card Image"
                  aspectRatio="square"
                  maxWidth={800}
                  maxHeight={800}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: HOMEPAGE PRODUCT CAROUSELS */}
      {activeTab === 'carousels' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-xs text-neutral-500">
              Customize which product carousels appear on the homepage, their headings, filtering, and item limits.
            </p>
            <button
              type="button"
              onClick={() =>
                addListItem('homeCarousels', {
                  title: 'Featured Frames',
                  subtitle: 'Curated For You',
                  filterType: 'featured',
                  categorySlug: '',
                  viewAllLink: '/shop',
                  productCount: 10,
                  enabled: true,
                })
              }
              className="flex items-center gap-1.5 px-4 py-2 bg-black text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <FiPlus className="w-3.5 h-3.5" /> Add Carousel
            </button>
          </div>

          <div className="space-y-4">
            {data.homeCarousels.map((c, index) => (
              <div
                key={c.id || index}
                className={`bg-white border p-5 space-y-4 ${
                  c.enabled !== false ? 'border-neutral-200' : 'border-neutral-200 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase">{c.title}</span>
                    <button
                      type="button"
                      onClick={() => updateListField('homeCarousels', index, 'enabled', c.enabled === false)}
                      className={`text-[10px] font-bold px-2 py-0.5 border cursor-pointer ${
                        c.enabled !== false
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                      }`}
                    >
                      {c.enabled !== false ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveListItem('homeCarousels', index, -1)}
                      disabled={index === 0}
                      className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                    >
                      <FiArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveListItem('homeCarousels', index, 1)}
                      disabled={index === data.homeCarousels.length - 1}
                      className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                    >
                      <FiArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeListItem('homeCarousels', index)}
                      className="p-1 text-red-500 hover:text-red-700 ml-1 cursor-pointer"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase block mb-1">Title</label>
                    <input
                      type="text"
                      value={c.title || ''}
                      onChange={(e) => updateListField('homeCarousels', index, 'title', e.target.value)}
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase block mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={c.subtitle || ''}
                      onChange={(e) => updateListField('homeCarousels', index, 'subtitle', e.target.value)}
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase block mb-1">Filter Source</label>
                    <select
                      value={c.filterType || 'new_arrival'}
                      onChange={(e) => updateListField('homeCarousels', index, 'filterType', e.target.value)}
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300"
                    >
                      <option value="new_arrival">New Arrivals</option>
                      <option value="bestseller">Best Sellers</option>
                      <option value="featured">Featured Products</option>
                      <option value="category">Specific Category Slug</option>
                      <option value="all">All Catalog</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase block mb-1">
                      Category Slug / View All
                    </label>
                    <input
                      type="text"
                      value={c.filterType === 'category' ? (c.categorySlug || '') : (c.viewAllLink || '')}
                      onChange={(e) =>
                        updateListField(
                          'homeCarousels',
                          index,
                          c.filterType === 'category' ? 'categorySlug' : 'viewAllLink',
                          e.target.value
                        )
                      }
                      placeholder={c.filterType === 'category' ? 'sunglasses' : '/shop'}
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-neutral-600 uppercase block mb-1">Items Count</label>
                    <input
                      type="number"
                      min={2}
                      max={30}
                      value={c.productCount || 10}
                      onChange={(e) => updateListField('homeCarousels', index, 'productCount', Number(e.target.value))}
                      className="w-full bg-white text-xs px-3 py-2 border border-neutral-300"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: HEADER NAVIGATION LINKS */}
      {activeTab === 'nav' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-xs text-neutral-500">
              Customize the desktop header &amp; mobile drawer navigation menu items and destination URLs.
            </p>
            <button
              type="button"
              onClick={() =>
                addListItem('navLinks', {
                  label: 'New Link',
                  to: '/shop',
                  enabled: true,
                })
              }
              className="flex items-center gap-1.5 px-4 py-2 bg-black text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <FiPlus className="w-3.5 h-3.5" /> Add Menu Link
            </button>
          </div>

          <div className="space-y-3">
            {data.navLinks.map((nav, index) => (
              <div
                key={nav.id || index}
                className={`bg-white border p-4 flex flex-wrap items-center gap-3 ${
                  nav.enabled !== false ? 'border-neutral-200' : 'border-neutral-200 opacity-60'
                }`}
              >
                <span className="w-6 h-6 bg-black text-white text-xs font-bold flex items-center justify-center">
                  {index + 1}
                </span>
                <input
                  type="text"
                  value={nav.label || ''}
                  onChange={(e) => updateListField('navLinks', index, 'label', e.target.value)}
                  placeholder="Menu Label (e.g. Sunglasses)"
                  className="flex-1 min-w-[140px] bg-white text-xs font-semibold px-3 py-2 border border-neutral-300"
                />
                <input
                  type="text"
                  value={nav.to || ''}
                  onChange={(e) => updateListField('navLinks', index, 'to', e.target.value)}
                  placeholder="/shop?category=sunglasses"
                  className="flex-1 min-w-[200px] bg-white text-xs px-3 py-2 border border-neutral-300 font-mono"
                />
                <button
                  type="button"
                  onClick={() => updateListField('navLinks', index, 'enabled', nav.enabled === false)}
                  className={`text-[10px] font-bold px-2.5 py-1.5 border cursor-pointer ${
                    nav.enabled !== false
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                  }`}
                >
                  {nav.enabled !== false ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => moveListItem('navLinks', index, -1)}
                  disabled={index === 0}
                  className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                >
                  <FiArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveListItem('navLinks', index, 1)}
                  disabled={index === data.navLinks.length - 1}
                  className="p-1 text-neutral-400 hover:text-black disabled:opacity-20 cursor-pointer"
                >
                  <FiArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeListItem('navLinks', index)}
                  className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save Button Bar */}
      <div className="flex justify-end pt-4 border-t border-neutral-200">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-8 py-3 rounded-none bg-black hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest transition-all shadow-sm disabled:opacity-50 cursor-pointer"
        >
          <FiSave className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save & Publish Storefront Content'}</span>
        </button>
      </div>
    </div>
  );
}
