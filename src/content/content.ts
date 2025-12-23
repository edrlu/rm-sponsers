/**
 * SIMPLE Content Script - No overthinking
 */

import { getSettings, onSettingsChanged, ExtensionSettings } from '../utils/storage';

const DEBUG = true;

function debugLog(...args: any[]) {
  if (DEBUG) {
    console.log('[RMV-SPONSOR]', ...args);
  }
}

let currentSettings: ExtensionSettings;
let checkInterval: number | null = null;

/**
 * Initialize - SIMPLE
 */
async function init() {
  debugLog('Initializing...');
  currentSettings = await getSettings();

  // Start checking every 500ms
  startChecking();

  // Listen for settings changes
  onSettingsChanged((newSettings) => {
    debugLog('Settings changed:', newSettings);
    currentSettings = newSettings;
  });
}

/**
 * Start continuous checking - SIMPLE interval
 */
function startChecking() {
  if (checkInterval) {
    clearInterval(checkInterval);
  }

  checkInterval = window.setInterval(() => {
    if (currentSettings.collapseSponsoredResults) {
      collapseSponsored();
    }
    if (currentSettings.removeGeminiInput) {
      collapseGemini();
    }
  }, 500); // Check every 500ms

  debugLog('Started checking every 500ms');
}

/**
 * Collapse sponsored results - SIMPLE
 */
function collapseSponsored() {
  // Find actual ad containers - NOT restaurant listings
  const ads = document.querySelectorAll('[data-text-ad="1"]');

  if (ads.length === 0) return;

  let container = document.getElementById('rmv-sponsor-ads-container');

  if (!container) {
    container = document.createElement('div');
    container.id = 'rmv-sponsor-ads-container';
    container.style.cssText = 'margin:16px 0;padding:12px;background:#f8f9fa;border:1px solid #dadce0;border-radius:8px;';

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;';

    const text = document.createElement('span');
    text.textContent = 'Sponsored results collapsed';
    text.style.cssText = 'color:#5f6368;font-size:14px;';

    const btn = document.createElement('button');
    btn.textContent = 'Show';
    btn.style.cssText = 'background:#fff;border:1px solid #dadce0;border-radius:4px;color:#1a73e8;cursor:pointer;font-size:14px;padding:6px 16px;';

    const content = document.createElement('div');
    content.id = 'rmv-sponsor-ads-content';
    content.style.display = 'none';
    content.style.cssText = 'margin-top:12px;padding-top:12px;border-top:1px solid #dadce0;';

    btn.onclick = () => {
      const isHidden = content.style.display === 'none';
      content.style.display = isHidden ? 'block' : 'none';
      btn.textContent = isHidden ? 'Hide' : 'Show';

      // Show/hide ads
      const allAds = content.querySelectorAll('[data-rmv-ad]');
      allAds.forEach((ad) => {
        (ad as HTMLElement).style.display = isHidden ? 'block' : 'none';
      });
    };

    header.appendChild(text);
    header.appendChild(btn);
    container.appendChild(header);
    container.appendChild(content);

    // Insert before first ad
    if (ads[0].parentElement) {
      ads[0].parentElement.insertBefore(container, ads[0]);
    }
  }

  const content = document.getElementById('rmv-sponsor-ads-content');
  if (!content) return;

  ads.forEach((ad) => {
    const adEl = ad as HTMLElement;
    if (adEl.hasAttribute('data-rmv-ad')) return; // Already processed

    adEl.setAttribute('data-rmv-ad', 'true');
    adEl.style.display = 'none';
    content.appendChild(adEl);
  });

  // Update count
  const text = container.querySelector('span');
  if (text) {
    text.textContent = `${ads.length} sponsored result${ads.length > 1 ? 's' : ''} collapsed`;
  }
}

/**
 * Collapse Gemini - SIMPLE text search
 */
function collapseGemini() {
  // Find element containing "AI Overview" - that's Gemini
  const allDivs = document.querySelectorAll('div');
  let gemini: HTMLElement | null = null;

  allDivs.forEach((div) => {
    if (gemini) return; // Already found

    const divEl = div as HTMLElement;
    const text = divEl.textContent || '';

    // Must contain AI Overview
    if (text.includes('AI Overview')) {
      const rect = divEl.getBoundingClientRect();

      // Must be substantial size
      if (rect.height > 150 && rect.width > 400 && rect.width < 900) {
        gemini = divEl;
      }
    }
  });

  if (!gemini) return;

  const geminiEl = gemini as HTMLElement;
  if (geminiEl.hasAttribute('data-rmv-gemini')) return; // Already processed

  let container = document.getElementById('rmv-sponsor-gemini-container');

  if (!container) {
    container = document.createElement('div');
    container.id = 'rmv-sponsor-gemini-container';
    container.style.cssText = 'margin:16px 0;padding:12px;background:#f8f9fa;border:1px solid #dadce0;border-radius:8px;';

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;';

    const text = document.createElement('span');
    text.textContent = 'Gemini AI collapsed';
    text.style.cssText = 'color:#5f6368;font-size:14px;';

    const btn = document.createElement('button');
    btn.textContent = 'Show';
    btn.style.cssText = 'background:#fff;border:1px solid #dadce0;border-radius:4px;color:#1a73e8;cursor:pointer;font-size:14px;padding:6px 16px;';

    const content = document.createElement('div');
    content.id = 'rmv-sponsor-gemini-content';
    content.style.display = 'none';
    content.style.cssText = 'margin-top:12px;padding-top:12px;border-top:1px solid #dadce0;';

    btn.onclick = () => {
      const isHidden = content.style.display === 'none';
      content.style.display = isHidden ? 'block' : 'none';
      btn.textContent = isHidden ? 'Hide' : 'Show';

      // Show/hide gemini
      const gem = content.querySelector('[data-rmv-gemini]');
      if (gem) {
        (gem as HTMLElement).style.display = isHidden ? 'block' : 'none';
      }
    };

    header.appendChild(text);
    header.appendChild(btn);
    container.appendChild(header);
    container.appendChild(content);

    // Insert before gemini
    if (geminiEl.parentElement) {
      geminiEl.parentElement.insertBefore(container, geminiEl);
    }
  }

  const content = document.getElementById('rmv-sponsor-gemini-content');
  if (content) {
    geminiEl.setAttribute('data-rmv-gemini', 'true');
    geminiEl.style.display = 'none';
    content.appendChild(geminiEl);
    debugLog('Gemini collapsed');
  }
}

// Start
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
