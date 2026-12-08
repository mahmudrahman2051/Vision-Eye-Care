import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import settingsService from '../services/settingsService';
import { useBootstrap } from './BootstrapContext';

function normalizeSettings(raw = {}) {
  if (!raw || typeof raw !== 'object') return {};
  const waNum = raw.whatsappNumber || raw.contact_whatsapp || '';
  return {
    ...raw,
    storeName: raw.storeName ?? raw.site_name ?? '',
    tagline: raw.tagline ?? raw.site_tagline ?? '',
    hotlinePhone: raw.hotlinePhone ?? raw.contact_phone ?? '',
    whatsappNumber: waNum,
    supportEmail: raw.supportEmail ?? raw.contact_email ?? '',
    showroomAddress: raw.showroomAddress ?? raw.contact_address ?? '',
    businessHours: raw.businessHours ?? raw.business_hours ?? '',
    insideDhakaFee: Number(raw.insideDhakaFee ?? raw.shipping_fee_dhaka ?? 60),
    outsideDhakaFee: Number(raw.outsideDhakaFee ?? raw.shipping_fee_outside ?? 120),
    freeShippingThreshold: Number(raw.freeShippingThreshold ?? raw.free_shipping_threshold ?? 5000),
    currency: raw.currency ?? 'BDT',
    currencySymbol: raw.currencySymbol ?? '৳',
    socialLinks: raw.socialLinks || {
      facebook: raw.social_facebook || '',
      instagram: raw.social_instagram || '',
      whatsapp: waNum ? `https://wa.me/${String(waNum).replace(/\D/g, '')}` : '',
      youtube: raw.social_youtube || '',
      tiktok: raw.social_tiktok || '',
    },
  };
}

const SettingsContext = createContext({
  settings: {},
  loading: false,
  refreshSettings: () => {},
});

export function SettingsProvider({ children }) {
  const bootstrap = useBootstrap();
  const [settings, setSettings] = useState(() => normalizeSettings(bootstrap?.settings));
  const [loading, setLoading] = useState(!bootstrap?.settings);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const data = await settingsService.getSettings();
      if (data) {
        setSettings(normalizeSettings(data));
      }
    } catch {
      // Keep current DB settings without injecting mock values
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!bootstrap?.settings) {
      fetchSettings();
    }

    const handleUpdate = (e) => {
      if (e.detail) {
        setSettings(normalizeSettings(e.detail));
      }
    };
    window.addEventListener('settings-updated', handleUpdate);
    return () => window.removeEventListener('settings-updated', handleUpdate);
  }, [bootstrap, fetchSettings]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loading,
        refreshSettings: fetchSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}

export default SettingsContext;
