/**
 * Storage utility for managing Chrome extension preferences
 * Uses Chrome Storage API for persistent user settings
 */

export interface ExtensionSettings {
  collapseSponsoredResults: boolean;
  removeGeminiInput: boolean;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  collapseSponsoredResults: true,
  removeGeminiInput: false,
};

/**
 * Retrieves extension settings from Chrome storage
 */
export async function getSettings(): Promise<ExtensionSettings> {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
      resolve(items as ExtensionSettings);
    });
  });
}

/**
 * Saves extension settings to Chrome storage
 */
export async function saveSettings(settings: Partial<ExtensionSettings>): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.sync.set(settings, () => {
      resolve();
    });
  });
}

/**
 * Listens for changes in storage settings
 */
export function onSettingsChanged(
  callback: (settings: ExtensionSettings) => void
): void {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync') {
      getSettings().then(callback);
    }
  });
}
