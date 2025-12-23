# Complete Rewrite - Gemini Detection Fixed

## What I Changed

### 1. ✅ REMOVED "Move Gemini to Right" Feature Completely
**Reason**: Too ambitious, causing issues. Removed from:
- `src/utils/storage.ts` - Removed from ExtensionSettings interface
- `src/popup/Popup.tsx` - Removed toggle from UI
- `src/background/background.ts` - Removed from defaults
- `src/content/content.ts` - Removed all moveGeminiToRight code

### 2. ✅ FIXED Gemini Detection - Now VERY Specific

**Problem**: Extension was collapsing images and other random divs that happened to have similar class names.

**Solution**: Complete rewrite with TEXT-BASED VALIDATION

#### New `isActuallyGemini()` Function
```typescript
function isActuallyGemini(element: HTMLElement): boolean {
  const text = element.textContent || '';

  // MUST contain one of these Gemini-specific texts
  const geminiTexts = [
    'AI Overview',
    'Generative AI is experimental',
    'Learn more about AI Overview',
    'AI-generated answer',
    'Sources included',
  ];

  const hasGeminiText = geminiTexts.some(keyword => text.includes(keyword));

  if (!hasGeminiText) {
    return false; // NOT Gemini
  }

  // Must be substantial in size (not just a small badge/icon)
  const rect = element.getBoundingClientRect();
  if (rect.height < 100 || rect.width < 300) {
    return false; // Too small
  }

  // Must NOT be too large (not the whole page)
  if (rect.width > 900 || rect.height > 800) {
    return false; // Too large
  }

  return true; // ✓ This IS Gemini!
}
```

#### New Detection Strategy
1. **Text-first approach**: Searches for "AI Overview", "Generative AI", etc.
2. **Size validation**: Must be 100-800px height, 300-900px width
3. **Double validation**: Both the element AND its container must pass validation
4. **Skip processed elements**: Won't re-detect elements already collapsed
5. **Skip own containers**: Won't detect our own collapsed container

### 3. ✅ Sponsored Results Don't Get Deleted

**What it does now**:
- Sponsored results stay in the collapsed container
- When you click "Show", they appear
- When you toggle off the collapse, they restore to original position
- They are NEVER deleted, just moved

### 4. ✅ Simplified Code

**Removed**:
- `findGeminiByText()` - Integrated into main detection
- `moveGeminiToRight()` - Feature removed
- Complex retry logic for multiple actions - Now just one action (collapse)

**Renamed**:
- `removeGeminiInput()` → `collapseGemini()` (clearer name)
- `restoreGeminiInput()` → `restoreGemini()` (clearer name)

**Updated**:
- Popup label: "Remove Gemini Input" → "Collapse Gemini AI"
- More descriptive: "Collapse Gemini/AI Overview into a compact, expandable container"

## How Gemini Detection Works Now

### Step 1: Quick Text Check
```typescript
// Quick check: Must contain "AI Overview" or similar
if (!text.includes('AI Overview') &&
    !text.includes('Generative AI') &&
    !text.includes('AI-generated')) {
  return; // Skip this element
}
```

### Step 2: Full Validation
```typescript
if (isActuallyGemini(div)) {
  // This IS Gemini
}
```

### Step 3: Find Container
```typescript
const container = findGeminiContainer(div);
if (container && isActuallyGemini(container)) {
  // Container is also valid Gemini
  geminiElements.add(container);
}
```

### Step 4: Collapse
- Creates gray container: "Gemini AI collapsed [Show]"
- Moves Gemini into container (doesn't delete it)
- Hides Gemini element with display:none
- Click "Show" to expand

## What Won't Be Collapsed Anymore

✅ Images with similar div names
✅ Random page elements
✅ Small badges or icons
✅ The entire page container
✅ Our own collapsed container

## What WILL Be Collapsed

✓ Actual Gemini/AI Overview boxes
✓ Elements containing "AI Overview" text
✓ Elements containing "Generative AI is experimental"
✓ SGE (Search Generative Experience) elements
✓ Elements between 100-800px tall, 300-900px wide

## Debug Logs to Look For

### Good Detection:
```
[RMV-SPONSOR] Starting Gemini element search...
[RMV-SPONSOR] Searching through 523 divs for Gemini...
[RMV-SPONSOR] ✓ Validated as actual Gemini: "AI Overview Learn more..."
[RMV-SPONSOR] Added Gemini container: <div class="yp1CPe">
[RMV-SPONSOR] Total Gemini elements found: 1
[RMV-SPONSOR] Collapsing 1 Gemini element(s)
[RMV-SPONSOR] Gemini element collapsed into container
```

### Rejected Elements (Images, etc.):
```
[RMV-SPONSOR] Element does not contain Gemini-specific text, skipping
```
or
```
[RMV-SPONSOR] Element too small for Gemini (150x80), skipping
```

### No Gemini on Page:
```
[RMV-SPONSOR] Total Gemini elements found: 0
[RMV-SPONSOR] No Gemini elements found, will retry...
[RMV-SPONSOR] Starting Gemini retry mechanism
```

## Files Modified

1. **src/utils/storage.ts**
   - Removed `moveGeminiToRight: boolean`

2. **src/popup/Popup.tsx**
   - Removed "Move Gemini to Right" toggle
   - Updated label: "Collapse Gemini AI"
   - Updated description

3. **src/background/background.ts**
   - Removed moveGeminiToRight from defaults

4. **src/content/content.ts**
   - Added `isActuallyGemini()` function - VALIDATES text content
   - Rewrote `findGeminiElements()` - TEXT-FIRST approach
   - Removed `findGeminiByText()` - integrated into main function
   - Renamed `removeGeminiInput()` → `collapseGemini()`
   - Removed `moveGeminiToRight()` entirely
   - Simplified `restoreGeminiInput()` → `restoreGemini()`
   - Updated `startGeminiRetry()` - single action only
   - Updated `processPage()` - simplified logic

## Testing Instructions

### Test 1: Real Gemini Detection
1. Reload extension (chrome://extensions/ → refresh)
2. Enable "Collapse Gemini AI"
3. Search for: **"explain quantum physics"** or **"how does AI work"**
4. Check console (F12)
5. **Expected**:
   ```
   [RMV-SPONSOR] ✓ Validated as actual Gemini: "AI Overview..."
   [RMV-SPONSOR] Gemini element collapsed into container
   ```
6. **Should see**: Gray box "Gemini AI collapsed [Show]"

### Test 2: Images NOT Collapsed
1. Search for: **"cute puppies"** (has image results)
2. Check console
3. **Expected**: Images are NOT collapsed
4. **Console should show**: "Element does not contain Gemini-specific text, skipping"

### Test 3: Expand/Collapse Works
1. With Gemini collapsed, click "Show"
2. **Expected**: Gemini expands and is visible
3. Click "Hide"
4. **Expected**: Gemini collapses again

### Test 4: Toggle Off Restoration
1. With Gemini collapsed, toggle OFF "Collapse Gemini AI"
2. **Expected**: Gemini returns to original position
3. Page stays intact (not blank)

## What Should NOT Happen Anymore

❌ Images getting collapsed
❌ Entire page disappearing
❌ Random divs collapsing
❌ appendChild errors
❌ HierarchyRequestError

## Summary of Changes

| Feature | Before | After |
|---------|--------|-------|
| Move to Right | Broken feature | Completely removed |
| Gemini Detection | Class-based (unreliable) | Text-based (reliable) |
| Validation | Loose | Strict (must contain "AI Overview") |
| Size Check | Minimal | Thorough (100-800px height, 300-900px width) |
| Images | Got collapsed ❌ | Ignored ✓ |
| Function Names | removeGeminiInput | collapseGemini (clearer) |
| Retry Logic | Multi-action | Single action (simpler) |

## Ready to Test!

The extension has been completely rebuilt with:
- ✅ No "Move to Right" feature
- ✅ STRICT Gemini detection (text-based validation)
- ✅ Won't collapse images or random divs
- ✅ Sponsored results stay in collapsed container
- ✅ Simpler, cleaner code

**Just reload the extension and test it out!**
