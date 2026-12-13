import React, { useState, useEffect } from 'react';
import {
  FiSettings,
  FiPhone,
  FiTruck,
  FiShare2,
  FiSave,
  FiRotateCcw,
  FiTarget,
  FiCreditCard,
} from 'react-icons/fi';
import { FaFacebookMessenger } from 'react-icons/fa6';
import toast from 'react-hot-toast';
import settingsService from '../services/settingsService';
import {
  CHECKOUT_SETTING_DEFAULTS,
  resolveMessengerTargetUrl,
  buildMessengerCartMessage,
  toBoolSetting,
} from '../utils/messengerCheckout';

const DEFAULT_SETTINGS = {
  storeName: 'Vision Eye Care',
  tagline: 'VISION EYE CARE Atelier Bangladesh',
  hotlinePhone: '+880 9612-888999',
  whatsappNumber: '+880 1711-000000',
  supportEmail: 'care@VISION EYE CARE.com.bd',
  showroomAddress: 'House 45, Road 11, Block D, Banani, Dhaka-1213, Bangladesh',
  businessHours: 'Sat - Thu: 10:00 AM - 9:00 PM | Fri: 3:00 PM - 9:00 PM',
  insideDhakaFee: 60,
  outsideDhakaFee: 120,
  freeShippingThreshold: 5000,
  currency: 'BDT',
  currencySymbol: '৳',
  facebookPixelId: '',
  pixelEnabled: true,
  metaDomainVerification: '',
  googleAnalyticsId: '',
  ...CHECKOUT_SETTING_DEFAULTS,
  socialLinks: {
    facebook: 'https://facebook.com/visioneyecare',
    instagram: 'https://instagram.com/visioneyecare',
    whatsapp: 'https://wa.me/8801711000000',
    youtube: 'https://youtube.com/@visioneyecare',
    tiktok: 'https://tiktok.com/@visioneyecare',
  },
};

const MESSENGER_COLOR_PRESETS = [
  { label: 'Messenger Blue', hex: '#0084FF' },
  { label: 'Atelier Black', hex: '#1A1A1A' },
  { label: 'Warm Bronze', hex: '#8B7355' },
  { label: 'Emerald', hex: '#059669' },
];

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const data = await settingsService.getSettings();
        if (data) {
          setSettings({
            ...DEFAULT_SETTINGS,
            ...data,
            checkoutEnabled: toBoolSetting(data.checkoutEnabled, true),
            messengerCheckoutEnabled: toBoolSetting(data.messengerCheckoutEnabled, true),
            messengerIncludeProductLinks: toBoolSetting(data.messengerIncludeProductLinks, true),
            messengerIncludeCustomerDetails: toBoolSetting(data.messengerIncludeCustomerDetails, true),
            messengerOpenInNewTab: toBoolSetting(data.messengerOpenInNewTab, false),
            enabledPaymentMethods: {
              ...CHECKOUT_SETTING_DEFAULTS.enabledPaymentMethods,
              ...(data.enabledPaymentMethods && typeof data.enabledPaymentMethods === 'object'
                ? data.enabledPaymentMethods
                : {}),
            },
            socialLinks: {
              ...DEFAULT_SETTINGS.socialLinks,
              ...(data.socialLinks && typeof data.socialLinks === 'object'
                ? data.socialLinks
                : {}),
            },
          });
        }
      } catch {
        toast.error('Failed to load store settings, using defaults');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleChange = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handlePaymentMethodToggle = (method, checked) => {
    setSettings((prev) => ({
      ...prev,
      enabledPaymentMethods: {
        ...CHECKOUT_SETTING_DEFAULTS.enabledPaymentMethods,
        ...(prev.enabledPaymentMethods || {}),
        [method]: checked,
      },
    }));
  };

  const handleSocialChange = (platform, value) => {
    setSettings((prev) => ({
      ...prev,
      socialLinks: { ...prev.socialLinks, [platform]: value },
    }));
  };

  const resolvedMessengerTarget = resolveMessengerTargetUrl(
    settings.messengerUrl,
    settings.socialLinks?.facebook
  );

  const sampleMessengerPreview = buildMessengerCartMessage({
    cartItems: [
      {
        name: 'Titanium Heritage Aviator',
        brand: 'VISION EYE CARE',
        product_code: 'MRM-016',
        price: 2450,
        quantity: 1,
        slug: 'titanium-heritage-aviator',
      },
    ],
    subtotal: 2450,
    discountAmount: 0,
    deliveryFee: settings.insideDhakaFee ?? 60,
    finalTotal: 2450 + Number(settings.insideDhakaFee ?? 60),
    customerDetails: {
      shipping_name: 'Tariq Ahmed',
      shipping_phone: '+880 1711-000000',
      shipping_address: 'Banani Road 11',
      shipping_city: 'Dhaka',
    },
    settings,
    origin: typeof window !== 'undefined' ? window.location.origin : 'https://vision-eye-care-sooty.vercel.app',
  });

  const handleSave = async (e) => {
    e?.preventDefault();
    try {
      setSaving(true);
      await settingsService.updateSettings(settings);
      toast.success('Store settings saved successfully!');
      window.dispatchEvent(new CustomEvent('settings-updated', { detail: settings }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed saving settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Reset store settings to factory defaults?')) {
      setSettings(DEFAULT_SETTINGS);
      toast.success('Settings reset. Click Save Changes to publish.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-[#8B7355]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#8B7355]" />
        <span className="ml-3 font-bold text-sm">Loading store settings...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fadeIn pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E8DFD0]">
        <div>
          <h1 className="text-2xl font-black text-[#1A1A1A] tracking-tight">
            Store & Business Settings
          </h1>
          <p className="text-xs text-[#777] mt-1">
            Configure global contact information, delivery fees, free shipping thresholds, and social media channels.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#666] hover:text-[#1A1A1A] hover:bg-[#E8DFD0]/50 transition-colors"
          >
            <FiRotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8B7355] hover:bg-[#6B5840] text-white text-xs font-bold transition-all shadow-md shadow-[#8B7355]/20 disabled:opacity-50"
          >
            <FiSave className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Brand & Identity */}
        <div className="bg-white rounded-2xl border border-[#E8DFD0] p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-black text-[#1A1A1A] flex items-center gap-2">
            <FiSettings className="w-4 h-4 text-[#8B7355]" />
            Brand & General Info
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">Store Name</label>
              <input
                type="text"
                value={settings.storeName}
                onChange={(e) => handleChange('storeName', e.target.value)}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">Tagline</label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) => handleChange('tagline', e.target.value)}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Contact & Customer Care */}
        <div className="bg-white rounded-2xl border border-[#E8DFD0] p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-black text-[#1A1A1A] flex items-center gap-2">
            <FiPhone className="w-4 h-4 text-[#8B7355]" />
            Customer Support & Showroom
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">Hotline / Phone</label>
              <input
                type="text"
                value={settings.hotlinePhone}
                onChange={(e) => handleChange('hotlinePhone', e.target.value)}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) => handleChange('whatsappNumber', e.target.value)}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">Support Email</label>
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => handleChange('supportEmail', e.target.value)}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">Business Hours</label>
              <input
                type="text"
                value={settings.businessHours}
                onChange={(e) => handleChange('businessHours', e.target.value)}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-[#444] block mb-1">Showroom Address</label>
              <textarea
                rows={2}
                value={settings.showroomAddress}
                onChange={(e) => handleChange('showroomAddress', e.target.value)}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Shipping & Delivery Rules */}
        <div className="bg-white rounded-2xl border border-[#E8DFD0] p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-black text-[#1A1A1A] flex items-center gap-2">
            <FiTruck className="w-4 h-4 text-[#8B7355]" />
            Shipping Rates & Free Delivery Threshold
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">
                Inside Dhaka Fee (৳)
              </label>
              <input
                type="number"
                min="0"
                value={settings.insideDhakaFee}
                onChange={(e) => handleChange('insideDhakaFee', Number(e.target.value))}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs font-bold px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
              <span className="text-[10px] text-[#888] mt-1 block">Default: ৳60</span>
            </div>

            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">
                Outside Dhaka Fee (৳)
              </label>
              <input
                type="number"
                min="0"
                value={settings.outsideDhakaFee}
                onChange={(e) => handleChange('outsideDhakaFee', Number(e.target.value))}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs font-bold px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
              <span className="text-[10px] text-[#888] mt-1 block">Default: ৳120</span>
            </div>

            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">
                Free Delivery Above (৳)
              </label>
              <input
                type="number"
                min="0"
                value={settings.freeShippingThreshold}
                onChange={(e) => handleChange('freeShippingThreshold', Number(e.target.value))}
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs font-bold px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
              <span className="text-[10px] text-[#888] mt-1 block">Orders equal or above qualify for ৳0 delivery</span>
            </div>
          </div>
        </div>

        {/* Section 4: Payment Checkout & Facebook Messenger Ordering */}
        <div className="bg-white rounded-2xl border border-[#E8DFD0] p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F5EFE3] pb-3">
            <div>
              <h2 className="text-sm font-black text-[#1A1A1A] flex items-center gap-2">
                <FiCreditCard className="w-4 h-4 text-[#8B7355]" />
                Payment Checkout &amp; Facebook Messenger Orders
              </h2>
              <p className="text-[11px] text-[#777] mt-0.5">
                Enable or disable standard payment checkout and customize the Facebook Messenger redirect button on the checkout page.
              </p>
            </div>
          </div>

          {/* Payment System Checkout Toggle & Methods */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black text-[#1A1A1A] uppercase tracking-wider">
                  Payment System Checkout
                </h3>
                <p className="text-[11px] text-[#666] mt-0.5">
                  When disabled, payment methods and standard order submission are turned off on Checkout and in the API.
                </p>
              </div>
              <label className="inline-flex items-center gap-2.5 text-xs font-bold text-[#1A1A1A] cursor-pointer flex-shrink-0 bg-white px-3.5 py-2 rounded-xl border border-[#E8DFD0]">
                <input
                  type="checkbox"
                  checked={settings.checkoutEnabled !== false}
                  onChange={(e) => handleChange('checkoutEnabled', e.target.checked)}
                  className="w-4 h-4 accent-[#8B7355] rounded"
                />
                <span>
                  {settings.checkoutEnabled !== false ? 'Enabled' : 'Disabled'}
                </span>
              </label>
            </div>

            {settings.checkoutEnabled !== false ? (
              <div className="pt-2 border-t border-[#E8DFD0]">
                <p className="text-[11px] font-bold text-[#555] mb-2">
                  Active Payment Methods on Checkout:
                </p>
                <div className="flex flex-wrap gap-3">
                  {[
                    { id: 'cod', label: 'Cash on Delivery (COD)' },
                    { id: 'bkash', label: 'bKash / Nagad' },
                    { id: 'card', label: 'Debit / Credit Card' },
                  ].map((method) => (
                    <label
                      key={method.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E8DFD0] text-xs font-semibold text-[#1A1A1A] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={settings.enabledPaymentMethods?.[method.id] !== false}
                        onChange={(e) => handlePaymentMethodToggle(method.id, e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#8B7355] rounded"
                      />
                      <span>{method.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="pt-2 border-t border-[#E8DFD0]">
                <label className="text-xs font-bold text-[#444] block mb-1">
                  Notice Shown When Payment Checkout Is Disabled
                </label>
                <input
                  type="text"
                  value={settings.checkoutDisabledMessage || ''}
                  onChange={(e) => handleChange('checkoutDisabledMessage', e.target.value)}
                  placeholder="Direct online payment checkout is currently paused..."
                  className="w-full bg-white text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
                />
              </div>
            )}
          </div>

          {/* Messenger Order Button Customization */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
                  <FaFacebookMessenger className="w-3.5 h-3.5 text-[#0084FF]" />
                  Facebook Messenger Checkout Redirect
                </h3>
                <p className="text-[11px] text-[#666] mt-0.5">
                  Shows a customizable Messenger button on the Checkout page that sends cart product details directly to your Page inbox.
                </p>
              </div>
              <label className="inline-flex items-center gap-2.5 text-xs font-bold text-[#1A1A1A] cursor-pointer flex-shrink-0 bg-white px-3.5 py-2 rounded-xl border border-[#E8DFD0]">
                <input
                  type="checkbox"
                  checked={settings.messengerCheckoutEnabled !== false}
                  onChange={(e) => handleChange('messengerCheckoutEnabled', e.target.checked)}
                  className="w-4 h-4 accent-[#8B7355] rounded"
                />
                <span>
                  {settings.messengerCheckoutEnabled !== false ? 'Enabled' : 'Disabled'}
                </span>
              </label>
            </div>

            {settings.messengerCheckoutEnabled !== false && (
              <div className="space-y-4 pt-2 border-t border-[#E8DFD0]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-[#444] block mb-1">
                      Facebook Page Username, ID, or m.me URL
                    </label>
                    <input
                      type="text"
                      value={settings.messengerUrl || ''}
                      onChange={(e) => handleChange('messengerUrl', e.target.value)}
                      placeholder="Leave blank to use Social Links Facebook URL (or enter m.me/...)"
                      className="w-full bg-white text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
                    />
                    <span className="text-[10px] text-[#777] mt-1 block break-all">
                      Resolved Messenger link:{' '}
                      <strong className="text-[#1A1A1A]">
                        {resolvedMessengerTarget || 'Not configured yet (add URL above or in Facebook URL below)'}
                      </strong>
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#444] block mb-1">
                      Button Text
                    </label>
                    <input
                      type="text"
                      value={settings.messengerButtonText || ''}
                      onChange={(e) => handleChange('messengerButtonText', e.target.value)}
                      placeholder="Order via Facebook Messenger"
                      className="w-full bg-white text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#444] block mb-1">
                      Button Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.messengerButtonColor || '#0084FF'}
                        onChange={(e) => handleChange('messengerButtonColor', e.target.value)}
                        className="w-9 h-9 rounded-lg border border-[#E8DFD0] cursor-pointer bg-white p-0.5"
                      />
                      <input
                        type="text"
                        value={settings.messengerButtonColor || '#0084FF'}
                        onChange={(e) => handleChange('messengerButtonColor', e.target.value)}
                        className="w-28 bg-white text-[#1A1A1A] font-mono text-xs px-2.5 py-2 rounded-lg border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
                      />
                      <div className="flex items-center gap-1.5">
                        {MESSENGER_COLOR_PRESETS.map((preset) => (
                          <button
                            key={preset.hex}
                            type="button"
                            title={preset.label}
                            onClick={() => handleChange('messengerButtonColor', preset.hex)}
                            className={`w-6 h-6 rounded-full border-2 transition-transform ${
                              (settings.messengerButtonColor || '#0084FF').toLowerCase() ===
                              preset.hex.toLowerCase()
                                ? 'border-[#1A1A1A] scale-110'
                                : 'border-white'
                            }`}
                            style={{ backgroundColor: preset.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#444] block mb-1">
                      Helper Text Below Button
                    </label>
                    <input
                      type="text"
                      value={settings.messengerHelperText || ''}
                      onChange={(e) => handleChange('messengerHelperText', e.target.value)}
                      placeholder="Redirects directly to our Facebook Page Messenger..."
                      className="w-full bg-white text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-[#444] block mb-1">
                      Message Greeting Header
                    </label>
                    <input
                      type="text"
                      value={settings.messengerGreeting || ''}
                      onChange={(e) => handleChange('messengerGreeting', e.target.value)}
                      placeholder="Hello! I would like to order the following items from Vision Eye Care:"
                      className="w-full bg-white text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1A1A1A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.messengerIncludeProductLinks !== false}
                      onChange={(e) =>
                        handleChange('messengerIncludeProductLinks', e.target.checked)
                      }
                      className="w-3.5 h-3.5 accent-[#8B7355] rounded"
                    />
                    <span>Include product links in message</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1A1A1A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.messengerIncludeCustomerDetails !== false}
                      onChange={(e) =>
                        handleChange('messengerIncludeCustomerDetails', e.target.checked)
                      }
                      className="w-3.5 h-3.5 accent-[#8B7355] rounded"
                    />
                    <span>Include customer shipping details (if entered)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1A1A1A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.messengerOpenInNewTab)}
                      onChange={(e) =>
                        handleChange('messengerOpenInNewTab', e.target.checked)
                      }
                      className="w-3.5 h-3.5 accent-[#8B7355] rounded"
                    />
                    <span>Open Messenger in new tab</span>
                  </label>
                </div>

                {/* Live Button & Prefill Preview */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[#E8DFD0]">
                  <div className="bg-white rounded-xl border border-[#E8DFD0] p-4 space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#8B7355]">
                      Live Checkout Button Preview
                    </p>
                    <button
                      type="button"
                      disabled
                      className="w-full py-3 px-4 text-white font-bold rounded-xl text-xs uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 opacity-95"
                      style={{ backgroundColor: settings.messengerButtonColor || '#0084FF' }}
                    >
                      <FaFacebookMessenger className="w-4 h-4" />
                      <span>{settings.messengerButtonText || 'Order via Facebook Messenger'}</span>
                    </button>
                    {settings.messengerHelperText && (
                      <p className="text-[10px] text-[#777] text-center">
                        {settings.messengerHelperText}
                      </p>
                    )}
                  </div>

                  <div className="bg-white rounded-xl border border-[#E8DFD0] p-4 space-y-1.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#8B7355]">
                      Sample Pre-Filled Cart Message
                    </p>
                    <pre className="text-[10px] text-[#444] whitespace-pre-wrap font-mono leading-relaxed max-h-36 overflow-y-auto">
                      {sampleMessengerPreview}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 4: Social Media Links */}
        <div className="bg-white rounded-2xl border border-[#E8DFD0] p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-black text-[#1A1A1A] flex items-center gap-2">
            <FiShare2 className="w-4 h-4 text-[#8B7355]" />
            Social Media Channels
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">Facebook URL</label>
              <input
                type="text"
                value={settings.socialLinks?.facebook || ''}
                onChange={(e) => handleSocialChange('facebook', e.target.value)}
                placeholder="https://facebook.com/..."
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">Instagram URL</label>
              <input
                type="text"
                value={settings.socialLinks?.instagram || ''}
                onChange={(e) => handleSocialChange('instagram', e.target.value)}
                placeholder="https://instagram.com/..."
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">WhatsApp Chat Link</label>
              <input
                type="text"
                value={settings.socialLinks?.whatsapp || ''}
                onChange={(e) => handleSocialChange('whatsapp', e.target.value)}
                placeholder="https://wa.me/..."
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">YouTube URL</label>
              <input
                type="text"
                value={settings.socialLinks?.youtube || ''}
                onChange={(e) => handleSocialChange('youtube', e.target.value)}
                placeholder="https://youtube.com/@..."
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">TikTok URL</label>
              <input
                type="text"
                value={settings.socialLinks?.tiktok || ''}
                onChange={(e) => handleSocialChange('tiktok', e.target.value)}
                placeholder="https://tiktok.com/@..."
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
          </div>
        </div>

        {/* Section 5: Marketing, Meta Ads & Facebook Pixel */}
        <div className="bg-white rounded-2xl border border-[#E8DFD0] p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F5EFE3] pb-3">
            <div>
              <h2 className="text-sm font-black text-[#1A1A1A] flex items-center gap-2">
                <FiTarget className="w-4 h-4 text-[#8B7355]" />
                Meta Ads, Facebook Pixel & Domain Verification
              </h2>
              <p className="text-[11px] text-[#777] mt-0.5">
                Connect your Facebook Ads Manager to run conversion campaigns, dynamic retargeting, and track ROAS.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-[#1A1A1A] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.pixelEnabled !== false}
                onChange={(e) => handleChange('pixelEnabled', e.target.checked)}
                className="w-4 h-4 accent-[#8B7355] rounded"
              />
              Enable Meta Pixel
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">
                Facebook Pixel ID
              </label>
              <input
                type="text"
                value={settings.facebookPixelId || ''}
                onChange={(e) => handleChange('facebookPixelId', e.target.value.trim())}
                placeholder="e.g. 123456789012345"
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] font-mono text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
              <span className="text-[10px] text-[#888] mt-1 block">
                Found in Meta Events Manager &gt; Data Sources &gt; Pixel ID
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-[#444] block mb-1">
                Meta Domain Verification Code
              </label>
              <input
                type="text"
                value={settings.metaDomainVerification || ''}
                onChange={(e) => handleChange('metaDomainVerification', e.target.value.trim())}
                placeholder="e.g. abcdef1234567890xyz"
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] font-mono text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
              <span className="text-[10px] text-[#888] mt-1 block">
                For Meta Business Suite domain verification tag
              </span>
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-[#444] block mb-1">
                Google Analytics 4 Measurement ID (Optional)
              </label>
              <input
                type="text"
                value={settings.googleAnalyticsId || ''}
                onChange={(e) => handleChange('googleAnalyticsId', e.target.value.trim())}
                placeholder="e.g. G-XXXXXXXXXX"
                className="w-full bg-[#FAF7F2] text-[#1A1A1A] font-mono text-xs px-3.5 py-2.5 rounded-xl border border-[#E8DFD0] focus:outline-none focus:border-[#8B7355]"
              />
            </div>
          </div>

          {/* Pixel Event Helper Info Box */}
          <div className="bg-[#FAF7F2] rounded-xl p-3.5 border border-[#E8DFD0] text-xs space-y-1.5 text-[#555]">
            <p className="font-bold text-[#1A1A1A] flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
              ⚡ Standard Conversion Events Automatically Tracked:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              <span className="flex items-center gap-1">✅ <strong>PageView</strong> (All pages)</span>
              <span className="flex items-center gap-1">✅ <strong>ViewContent</strong> (Frames)</span>
              <span className="flex items-center gap-1">✅ <strong>AddToCart</strong> (Bag)</span>
              <span className="flex items-center gap-1">✅ <strong>AddToWishlist</strong> (Favorites)</span>
              <span className="flex items-center gap-1">✅ <strong>InitiateCheckout</strong> (Checkout)</span>
              <span className="flex items-center gap-1">✅ <strong>Purchase</strong> (Confirmed orders)</span>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-8 py-3 rounded-xl bg-[#8B7355] hover:bg-[#6B5840] text-white text-xs font-bold transition-all shadow-md shadow-[#8B7355]/20 disabled:opacity-50"
          >
            <FiSave className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save & Publish Store Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
