import { useState, useEffect } from 'react';
import { AppSettings, Site } from '../types';

const defaultSettings: AppSettings = {
  sites: [],
  theme: 'system',
  autoScroll: true,
  maxLines: 1000,
  notifications: true,
  filterLevel: 'ALL'
};

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      if (window.electronAPI) {
        const savedSettings = await window.electronAPI.getSettings();
        setSettings({ ...defaultSettings, ...savedSettings });
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async (newSettings: Partial<AppSettings>) => {
    const updatedSettings = { ...settings, ...newSettings };
    setSettings(updatedSettings);
    
    try {
      if (window.electronAPI) {
        await window.electronAPI.saveSettings(updatedSettings);
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      // Revert on error
      setSettings(settings);
      throw error;
    }
  };

  const addSite = async (site: Omit<Site, 'id' | 'created'>) => {
    const newSite: Site = {
      ...site,
      id: generateSiteId(),
      created: Date.now(),
      isActive: true
    };

    await saveSettings({
      sites: [...settings.sites, newSite]
    });

    return newSite;
  };

  const updateSite = async (siteId: string, updates: Partial<Site>) => {
    const updatedSites = settings.sites.map(site =>
      site.id === siteId ? { ...site, ...updates } : site
    );

    await saveSettings({ sites: updatedSites });
  };

  const removeSite = async (siteId: string) => {
    const updatedSites = settings.sites.filter(site => site.id !== siteId);
    await saveSettings({ sites: updatedSites });
  };

  const getSite = (siteId: string): Site | undefined => {
    return settings.sites.find(site => site.id === siteId);
  };

  return {
    settings,
    isLoading,
    saveSettings,
    addSite,
    updateSite,
    removeSite,
    getSite,
    reload: loadSettings
  };
}

function generateSiteId(): string {
  return `site_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
