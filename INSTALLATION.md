# Installation & Testing Guide

## Extension is Ready!

All required files have been created and the extension is ready to be loaded into Chrome.

## What Was Fixed

1. **Created missing icon files** - Generated icon16.png, icon48.png, and icon128.png with a simple "no ads" design
2. **Updated manifest.json** - Added support for multiple Google domains (google.co.uk, google.ca, google.de, etc.)
3. **Built the extension** - All TypeScript files compiled successfully, React popup built, all assets copied

## Load the Extension in Chrome

1. **Open Chrome** and navigate to: `chrome://extensions/`

2. **Enable Developer Mode**
   - Toggle the switch in the top-right corner

3. **Load the Extension**
   - Click "Load unpacked"
   - Navigate to and select the `dist` folder in this project
   - The folder path is: `C:\Users\edwar\projects\rmv_sponsor\dist`

4. **Verify Installation**
   - You should see "Google Search Ad Collapser" in your extensions list
   - The extension icon (blue circle with slash) should appear in your toolbar

## Test the Extension

1. **Open Google Search**: Go to https://www.google.com

2. **Search for something with ads**: Try searches like:
   - "buy laptop"
   - "best insurance"
   - "credit cards"
   - "vpn service"

3. **Verify Ad Collapsing**:
   - Sponsored results should be collapsed into a gray container
   - Click "Show" to expand and see the ads
   - Click "Hide" to collapse them again

4. **Test the Popup Dashboard**:
   - Click the extension icon in Chrome's toolbar
   - Toggle "Collapse Sponsored Results" on/off
   - Toggle "Remove Gemini Input" on/off
   - Changes apply immediately to open Google Search tabs

5. **Test on Different Google Domains**:
   - Try google.co.uk, google.ca, google.de, etc.
   - Extension should work on all supported domains

## Expected Behavior

### When "Collapse Sponsored Results" is ON:
- Sponsored/ad results are moved into a collapsible container
- Container shows count: "X sponsored result(s) collapsed"
- Click "Show" to view ads, "Hide" to collapse again
- Ads are not deleted, just hidden in a container

### When "Remove Gemini Input" is ON:
- The Gemini AI input box (if present) is hidden from Google Search
- Can be toggled back on at any time

## Troubleshooting

**Extension not appearing:**
- Make sure you selected the `dist` folder, not the project root
- Check that Developer Mode is enabled
- Try clicking the refresh button on the extension card

**Ads not being collapsed:**
- Make sure "Collapse Sponsored Results" is enabled in the popup
- Refresh the Google Search page
- Check the browser console (F12) for any errors

**Changes not applying:**
- After toggling settings, refresh the Google Search page
- Or close and reopen the tab

## File Structure in dist/

```
dist/
├── manifest.json          # Extension configuration
├── popup.html             # Popup dashboard HTML
├── popup.js               # React popup code (minified)
├── content.js             # Content script for Google Search
├── content.css            # Styles for collapsed container
├── background.js          # Service worker
└── icons/
    ├── icon16.png         # 16x16 icon
    ├── icon48.png         # 48x48 icon
    └── icon128.png        # 128x128 icon
```

## Making Changes

If you want to modify the extension:

1. **Edit source files** in the `src/` directory
2. **Rebuild**: Run `npm run build`
3. **Reload extension**: Go to `chrome://extensions/` and click the refresh icon on the extension card

## Development Mode

For active development with auto-rebuild:

```bash
npm run dev
```

This watches for file changes and rebuilds automatically. You'll still need to manually refresh the extension in Chrome.

## Supported Google Domains

The extension works on:
- google.com
- google.co.uk
- google.ca
- google.de
- google.fr
- google.es
- google.it
- google.nl
- google.com.au
- google.co.in
- google.co.jp

## Next Steps

1. Load the extension using the steps above
2. Test it on Google Search
3. Report any issues or bugs
4. Customize the icons if desired (replace files in public/icons/)
5. Adjust selectors if Google changes their HTML structure

Enjoy your ad-free Google Search experience!
