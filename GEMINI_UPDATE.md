# Gemini Feature Updates

## What Was Fixed & Added

### 1. Fixed: Gemini Detection for Delayed Loading

**Problem**: The Gemini/SGE input box loads after the page is rendered, so the initial detection wasn't catching it.

**Solution**:
- Added more comprehensive selectors for Gemini/SGE elements
- Improved container detection with `findGeminiContainer()` function
- The MutationObserver now properly detects Gemini when it appears
- Added selectors for:
  - `div[jsname="yKI6ec"]` - Common Gemini container
  - `[data-attrid*="SGE"]` - Search Generative Experience
  - `[jscontroller*="Eoxlf"]` - SGE controller
  - And more fallback selectors

**Result**: Gemini is now detected and processed automatically when it appears, even if it loads late.

### 2. New Feature: Move Gemini to Right

**What it does**:
- Positions the Gemini AI input box as a fixed panel on the right side of the page
- Makes it look aesthetic with proper styling (shadow, border radius, padding)
- Keeps it accessible while not interfering with regular search results

**How it works**:
- Fixed positioning at `right: 20px`, `top: 100px`
- Width set to `400px`
- White background with subtle shadow
- Z-index of 1000 to keep it on top
- Stores all original styles for restoration

**Toggle Location**:
- In the extension popup dashboard
- Third toggle: "Move Gemini to Right"

## Feature Interaction

The two Gemini features are **mutually exclusive**:

1. **Remove Gemini Input** = Hides Gemini completely (display: none)
2. **Move Gemini to Right** = Repositions Gemini to the right side
3. **Both OFF** = Gemini appears in its original position

**Priority**: If both are enabled, "Remove" takes precedence and Gemini will be hidden.

## Technical Implementation

### New Functions in content.ts

1. **`findGeminiElements()`**
   - Uses all selectors to find Gemini elements
   - Returns array of root containers
   - Handles late-loading elements via MutationObserver

2. **`findGeminiContainer(element)`**
   - Traverses up DOM to find the complete Gemini container
   - Looks for c-wiz tags, jsrenderer attributes, SGE classes
   - Prevents fragmentary element selection

3. **`moveGeminiToRight()`**
   - Positions Gemini as fixed panel on right side
   - Stores original styles for restoration
   - Applies aesthetic styling

4. **`restoreGeminiInput()` (Updated)**
   - Now restores both hidden and moved states
   - Clears all tracking attributes
   - Returns Gemini to original position and visibility

### New Settings

**storage.ts**:
```typescript
export interface ExtensionSettings {
  collapseSponsoredResults: boolean;
  removeGeminiInput: boolean;
  moveGeminiToRight: boolean;  // NEW
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  collapseSponsoredResults: true,
  removeGeminiInput: false,
  moveGeminiToRight: false,  // NEW - OFF by default
};
```

**Popup UI** (Popup.tsx):
- Added third toggle for "Move Gemini to Right"
- Description: "Reposition the Gemini AI box to the right side of the page (disabled if Remove is enabled)"

## How to Use

### Remove Gemini (Hide Completely)

1. Click extension icon in toolbar
2. Toggle ON: "Remove Gemini Input"
3. Gemini will be hidden from Google Search
4. Toggle OFF to restore

### Move Gemini to Right Side

1. Click extension icon in toolbar
2. Make sure "Remove Gemini Input" is OFF
3. Toggle ON: "Move Gemini to Right"
4. Gemini will appear as a fixed panel on the right side
5. Toggle OFF to restore to original position

## Testing the Fix

### Test Delayed Loading (Original Issue)

1. Load the updated extension
2. Go to Google Search: https://www.google.com
3. Perform a search that shows Gemini/SGE
4. **Expected**: Gemini should be automatically hidden/moved even though it loads after the page
5. No need to toggle the setting - it should work immediately on page load

### Test Move to Right

1. Enable "Move Gemini to Right" in popup
2. Go to Google Search and search for something
3. **Expected**: Gemini appears as a white box on the right side of the page
4. It should have:
   - Fixed position (stays in place when scrolling)
   - White background
   - Subtle shadow
   - Rounded corners
   - 400px width

### Test Mutual Exclusivity

1. Enable both "Remove Gemini Input" AND "Move Gemini to Right"
2. **Expected**: Gemini should be hidden (Remove takes precedence)
3. Disable "Remove Gemini Input"
4. **Expected**: Gemini should now appear on the right side

## Troubleshooting

**Gemini still not detected:**
- Google may have changed their markup again
- Open browser console (F12) and look for warnings
- Check the element inspector to find new selectors
- Add new selectors to `GEMINI_SELECTORS` array in content.ts

**Move to Right looks wrong:**
- Adjust positioning values in `moveGeminiToRight()` function
- Modify `right`, `top`, `width` values as needed
- Current values: right: 20px, top: 100px, width: 400px

**Both features enabled but only Remove works:**
- This is expected behavior
- Remove takes priority over Move
- Disable Remove to see Move in action

## Files Modified

1. **src/utils/storage.ts**
   - Added `moveGeminiToRight: boolean` to ExtensionSettings
   - Added to DEFAULT_SETTINGS

2. **src/content/content.ts**
   - Added more Gemini selectors
   - Added `findGeminiElements()` function
   - Added `findGeminiContainer()` function
   - Improved `removeGeminiInput()` function
   - Added `moveGeminiToRight()` function
   - Updated `restoreGeminiInput()` function
   - Updated `processPage()` to handle mutual exclusivity

3. **src/popup/Popup.tsx**
   - Added new toggle for "Move Gemini to Right"
   - Updated initial state to include moveGeminiToRight

4. **src/background/background.ts**
   - Added moveGeminiToRight to default installation settings

## Reload Instructions

After updating the extension:

1. Go to `chrome://extensions/`
2. Find "Google Search Ad Collapser"
3. Click the refresh icon (⟳) on the extension card
4. Reload any open Google Search tabs
5. Test the new features

## Next Steps

If Gemini detection still has issues:
- Inspect the Gemini element in Google Search
- Find new unique selectors (classes, attributes, structure)
- Add them to the `GEMINI_SELECTORS` array
- Rebuild and test

Enjoy your improved Gemini control!
