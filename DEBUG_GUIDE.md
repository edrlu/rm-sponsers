# Gemini Detection - Debug Guide

## Major Updates & Fixes

I've completely rewritten the Gemini detection system with comprehensive debugging and multiple fallback strategies.

### What Was Fixed

1. **Debug Logging System**
   - All Gemini detection steps now log to the console
   - You can see exactly what's being found (or not found)
   - Tracks every selector attempt and result

2. **Enhanced Selectors**
   - Added 15+ different selectors for Gemini/SGE detection
   - Ordered from most specific to most general
   - Includes SGE (Search Generative Experience) selectors
   - Case-insensitive matching for better reliability

3. **Text-Based Fallback**
   - If all selectors fail, searches for text like "AI Overview", "Generative AI", etc.
   - More resilient to Google's UI changes

4. **Retry Mechanism**
   - Automatically retries for up to 10 seconds if Gemini isn't found initially
   - Retries every 1 second
   - Perfect for handling delayed loading

5. **Better Container Detection**
   - More lenient container finding algorithm
   - Looks for c-wiz, jsrenderer, jscontroller attributes
   - Checks element size to avoid false positives

## How to Debug

### Step 1: Reload the Extension

1. Go to `chrome://extensions/`
2. Find "Google Search Ad Collapser"
3. Click the **refresh icon (⟳)**
4. **Important**: Reload any open Google Search tabs

### Step 2: Open Browser Console

1. Go to Google Search (https://www.google.com)
2. Press **F12** to open Developer Tools
3. Click the **Console** tab
4. Search for something that might show Gemini (try: "what is AI", "explain quantum physics", "how does photosynthesis work")

### Step 3: Read the Debug Logs

Look for messages prefixed with **`[RMV-SPONSOR]`**:

```
[RMV-SPONSOR] Initializing extension...
[RMV-SPONSOR] Current settings: {collapseSponsoredResults: true, removeGeminiInput: true, moveGeminiToRight: false}
[RMV-SPONSOR] processPage called
[RMV-SPONSOR] Removing Gemini input
[RMV-SPONSOR] Starting Gemini element search...
[RMV-SPONSOR] Selector ".yp1CPe" found 1 elements
[RMV-SPONSOR] Potential container at level 2: C-WIZ yp1CPe
[RMV-SPONSOR] Selected container: C-WIZ yp1CPe
[RMV-SPONSOR] Found valid Gemini container: <c-wiz class="yp1CPe">
[RMV-SPONSOR] Total Gemini elements found: 1
[RMV-SPONSOR] Hiding 1 Gemini element(s)
[RMV-SPONSOR] Gemini element hidden: <c-wiz>
[RMV-SPONSOR] Stopping Gemini retry mechanism
```

### Step 4: Interpret the Logs

#### ✅ Success Pattern
```
[RMV-SPONSOR] Total Gemini elements found: 1
[RMV-SPONSOR] Hiding 1 Gemini element(s)
[RMV-SPONSOR] Gemini element hidden: <element>
```
**Meaning**: Gemini was detected and hidden successfully!

#### ⚠️ Retry Pattern
```
[RMV-SPONSOR] Total Gemini elements found: 0
[RMV-SPONSOR] No Gemini elements found, will retry...
[RMV-SPONSOR] Starting Gemini retry for action: remove
[RMV-SPONSOR] Gemini retry attempt 1/10
[RMV-SPONSOR] Gemini retry attempt 2/10
...
[RMV-SPONSOR] Total Gemini elements found: 1
[RMV-SPONSOR] Gemini element hidden: <element>
```
**Meaning**: Gemini loaded late, retry mechanism found it!

#### ❌ Failure Pattern
```
[RMV-SPONSOR] Total Gemini elements found: 0
[RMV-SPONSOR] No Gemini found via selectors, trying text-based search...
[RMV-SPONSOR] Searching for Gemini by text content...
[RMV-SPONSOR] Total Gemini elements found: 0
[RMV-SPONSOR] Starting Gemini retry...
...
[RMV-SPONSOR] Max Gemini retries reached, giving up
```
**Meaning**: Gemini wasn't detected. Need to inspect the page manually.

### Step 5: Manual Inspection (If Detection Fails)

If the extension can't find Gemini automatically:

1. **Inspect the Gemini element**:
   - Right-click on the Gemini/AI Overview box
   - Select "Inspect" or "Inspect Element"
   - Look at the element and its parents in the Elements tab

2. **Find unique identifiers**:
   - Look for unique classes, IDs, or attributes
   - Check `data-*` attributes
   - Look for `jsname`, `jscontroller`, `aria-label` attributes
   - Note the element structure (c-wiz, div, etc.)

3. **Share the findings**:
   - Copy the outer HTML of the Gemini container
   - Share the classes and attributes you found
   - I can add new selectors based on this information

## Testing Different Scenarios

### Test 1: Remove Gemini Input

1. Open popup, toggle **ON**: "Remove Gemini Input"
2. Go to Google Search, search for: "explain artificial intelligence"
3. Check console for logs
4. **Expected**: Gemini should be hidden

### Test 2: Move Gemini to Right

1. Open popup, toggle **OFF**: "Remove Gemini Input"
2. Toggle **ON**: "Move Gemini to Right"
3. Go to Google Search, search for: "how does the internet work"
4. Check console for logs
5. **Expected**: Gemini should appear as a white box on the right side

### Test 3: Delayed Loading

1. Enable "Remove Gemini Input"
2. Open Google Search
3. Search for something
4. Watch the console logs for retry attempts
5. **Expected**: Should retry and eventually find Gemini

### Test 4: Different Google Domains

Try on multiple domains to see which ones work:
- google.com
- google.co.uk
- google.ca
- google.de

## Common Issues & Solutions

### Issue: "Total Gemini elements found: 0"

**Possible Causes**:
1. Google changed their HTML structure
2. Your search doesn't trigger Gemini/SGE
3. Gemini is disabled in your Google account settings
4. You're in a region where Gemini isn't available

**Solutions**:
1. Try different search queries (questions work best)
2. Check if Gemini appears on the page at all (when extension is disabled)
3. Manually inspect the Gemini element and share the HTML structure

### Issue: "Selector X found 0 elements" for all selectors

**Meaning**: None of the current selectors match Google's HTML

**Solution**:
1. Inspect the Gemini element manually (see Step 5 above)
2. Find unique selectors
3. Add them to `GEMINI_SELECTORS` array in content.ts

### Issue: Elements found but not hidden

**Possible Causes**:
1. Container detection found the wrong parent
2. Element has inline styles that override display:none

**Check the logs**:
```
[RMV-SPONSOR] Potential container at level X: TAG_NAME class
[RMV-SPONSOR] Selected container: TAG_NAME class
```

### Issue: "Skipping small element"

**Meaning**: Found an element but it's too small (< 50px height)

**This is normal**: We skip small elements to avoid false positives

## Adding New Selectors

If you find selectors that work, edit `src/content/content.ts`:

```typescript
const GEMINI_SELECTORS = [
  // Add your selector here
  '.your-new-selector',
  '[data-your-attribute="value"]',

  // Existing selectors...
  '.yp1CPe',
  '.ULSxyf',
  // ...
];
```

Then rebuild:
```bash
npm run build
```

## Turn Off Debug Logging

Once everything works, you can disable debug logging:

Edit `src/content/content.ts`:
```typescript
const DEBUG = false; // Change from true to false
```

Then rebuild:
```bash
npm run build
```

## What to Share If It Still Doesn't Work

1. **Console logs**: Copy all `[RMV-SPONSOR]` logs
2. **Gemini HTML**: Right-click Gemini → Inspect → Copy outerHTML of the container
3. **Search query**: What did you search for?
4. **Google domain**: Which Google site? (google.com, google.co.uk, etc.)
5. **Screenshots**: Show what Gemini looks like on the page

## Technical Details

### Selector Priority Order

1. **SGE-specific classes**: `.yp1CPe`, `.ULSxyf`
2. **Data attributes**: `[data-attrid*="sge"]`, `[data-attrid*="SGE"]`
3. **JS controllers**: `[jscontroller*="Eoxlf"]`
4. **Gemini attributes**: `div[jsname="yKI6ec"]`, `[jsname*="gemini"]`
5. **ARIA labels**: `[aria-label*="AI Overview"]`, `[aria-label*="Gemini"]`
6. **Generic**: `c-wiz[data-node-index]` (with filtering)

### Text-Based Fallback Searches For

- "AI Overview"
- "Generative AI"
- "Ask follow-up"
- "Sources included"
- "AI is experimental"

### Container Detection Logic

Traverses up to 20 levels looking for:
- `c-wiz` tags
- Elements with `jsrenderer` or `jscontroller`
- SGE classes (`.yp1CPe`, `.ULSxyf`)
- Google result classes (`.g`)
- Large elements (> 200px height, > 400px width)
- Direct children of `#rso`, `#search`, `#rcnt`

### Retry Mechanism

- **Interval**: 1 second
- **Max attempts**: 10
- **Total time**: ~10 seconds
- **Triggers when**: Initial search finds 0 Gemini elements
- **Stops when**: Elements found OR max retries reached

## Quick Checklist

- [ ] Extension reloaded in chrome://extensions/
- [ ] Google Search tab refreshed
- [ ] F12 Developer Tools open (Console tab)
- [ ] Searched for a question that might trigger Gemini
- [ ] Checked for `[RMV-SPONSOR]` logs in console
- [ ] Read the "Total Gemini elements found" message
- [ ] If 0 found: Inspected Gemini element manually
- [ ] Shared findings for further debugging

Good luck! The debug logs should tell you exactly what's happening.
