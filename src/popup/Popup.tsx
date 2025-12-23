/**
 * Main Popup Component
 *
 * Provides a clean dashboard for controlling extension features:
 * - Toggle for collapsing sponsored results
 * - Toggle for removing Gemini input
 *
 * Uses Chrome Storage API for persistence
 */

import React, { useState, useEffect } from 'react';
import { getSettings, saveSettings, ExtensionSettings } from '../utils/storage';

interface ToggleProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const Toggle: React.FC<ToggleProps> = ({ id, label, description, checked, onChange }) => {
  return (
    <div className="toggle-container">
      <div className="toggle-info">
        <label htmlFor={id} className="toggle-label">
          {label}
        </label>
        <p className="toggle-description">{description}</p>
      </div>
      <div className="toggle-switch-wrapper">
        <input
          type="checkbox"
          id={id}
          className="toggle-input"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <label htmlFor={id} className="toggle-switch">
          <span className="toggle-slider"></span>
        </label>
      </div>
    </div>
  );
};

const Popup: React.FC = () => {
  const [settings, setSettings] = useState<ExtensionSettings>({
    collapseSponsoredResults: true,
    removeGeminiInput: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<string>('');

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const loadedSettings = await getSettings();
      setSettings(loadedSettings);
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = async (key: keyof ExtensionSettings, value: boolean) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);

    try {
      await saveSettings({ [key]: value });
      setSaveStatus('Saved!');
      setTimeout(() => setSaveStatus(''), 2000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSaveStatus('Error saving');
      setTimeout(() => setSaveStatus(''), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="popup-container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="popup-container">
      <header className="popup-header">
        <h1 className="popup-title">Google Search Ad Collapser</h1>
        {saveStatus && <span className="save-status">{saveStatus}</span>}
      </header>

      <main className="popup-content">
        <Toggle
          id="collapse-sponsored"
          label="Collapse Sponsored Results"
          description="Automatically collapse sponsored search results into a compact, expandable container"
          checked={settings.collapseSponsoredResults}
          onChange={(checked) => handleToggle('collapseSponsoredResults', checked)}
        />

        <Toggle
          id="remove-gemini"
          label="Collapse Gemini AI"
          description="Collapse Gemini/AI Overview into a compact, expandable container"
          checked={settings.removeGeminiInput}
          onChange={(checked) => handleToggle('removeGeminiInput', checked)}
        />
      </main>

      <footer className="popup-footer">
        <p className="footer-text">
          Changes apply immediately on Google Search pages
        </p>
      </footer>
    </div>
  );
};

export default Popup;
