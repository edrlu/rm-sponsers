/**
 * Background Service Worker for Google Search Ad Collapser
 *
 * Handles extension lifecycle events and can be extended for
 * future features like analytics or cross-tab communication
 */

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Google Search Ad Collapser installed');

    // Set default settings on first install
    chrome.storage.sync.set({
      collapseSponsoredResults: true,
      removeGeminiInput: false,
    });
  } else if (details.reason === 'update') {
    console.log('Google Search Ad Collapser updated');
  }
});

// Keep service worker alive if needed
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Can be extended for message passing between content scripts and popup
  return false;
});
