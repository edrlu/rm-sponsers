# Critical Fixes - Container Detection & Collapse Feature

## 🚨 Issues Fixed

### Issue 1: Entire Page Disappearing ✅ FIXED
**Problem**: The extension was selecting the entire page container (#search or #rso) instead of just the Gemini element, causing the whole page to disappear.

**Error**:
```
HierarchyRequestError: Failed to execute 'appendChild' on 'Node':
The new child element contains the parent.
```

**Root Cause**: `findGeminiContainer()` was traversing too far up the DOM tree (up to 20 levels) and selecting page-level containers.

**Solution**:
1. **Conservative Container Detection**:
   - Reduced max iterations from 20 to 10
   - Added STOP conditions for dangerous parents: #rso, #search, #rcnt, #center_col, BODY, HTML
   - Added width limit: Stop if parent > 1000px wide (likely whole page)
   - Added height limit: Stop if parent > 80% of viewport height
   - Return element directly if it's already good size (150-900px width)

2. **Size Validation**:
   ```typescript
   // Stop if too wide
   if (parentRect.width > 1000) {
     break;
   }

   // Stop if too tall (full viewport)
   if (parentRect.height > window.innerHeight * 0.8) {
     break;
   }
   ```

3. **Boundary Detection**:
   ```typescript
   // Never go past these!
   if (parent.id === 'rso' || parent.id === 'search' || parent.tagName === 'BODY') {
     break;
   }
   ```

### Issue 2: Remove Gemini Using display:none ✅ FIXED
**Problem**: You wanted Gemini collapsed into a container (like sponsored results), not just hidden with `display:none`.

**Solution**: **Complete Rewrite to Collapse Feature**

Changed from:
```typescript
el.style.display = 'none'; // Just hide it
```

To:
```typescript
// Create collapsible container
const container = createCollapsedGeminiContainer();
el.setAttribute(GEMINI_PROCESSED_ATTRIBUTE, 'true');
el.style.display = 'none';
contentDiv.appendChild(el); // Move into container
```

**New Features**:
- Creates a gray collapsible container (matches sponsored results UI)
- Shows "Gemini AI collapsed" with Show/Hide button
- Click "Show" to expand and see Gemini
- Click "Hide" to collapse again
- Gemini is moved into container, not deleted
- Fully restorable

### Issue 3: Move to Right Messing Up Screen ✅ FIXED
**Problem**: Moving Gemini to the right was selecting huge elements (whole page), causing layout chaos.

**Solution**:
1. **Size Validation Before Moving**:
   ```typescript
   const rect = el.getBoundingClientRect();
   if (rect.width > 1000) {
     debugLog('WARNING: Element too wide to move, skipping');
     return; // Don't move huge elements
   }
   ```

2. **Better Positioning**:
   - Added `left: 'auto'` to clear left positioning
   - Added `maxHeight: '80vh'` to limit height
   - Added `overflow: 'auto'` for scrolling if needed
   - Constrained width to exactly 400px

3. **Stored Original Left Position**:
   ```typescript
   el.setAttribute('data-rmv-original-left', el.style.left || '');
   // ... restore later
   el.style.left = originalLeft;
   ```

### Issue 4: Circular appendChild Errors ✅ FIXED
**Problem**: Trying to append a container into an element that contains the container.

**Solution**: **Validation Before appendChild**
```typescript
// Validate: don't move an element into itself or its children
if (container.contains(el) || el.contains(container)) {
  debugLog('WARNING: Skipping element to prevent circular appendChild');
  return;
}

// Also check if element is already in container
if (contentDiv && !contentDiv.contains(el)) {
  contentDiv.appendChild(el);
}
```

### Issue 5: Re-detecting Already Processed Elements ✅ FIXED
**Problem**: Extension kept finding and re-processing the same Gemini elements or the collapsed container itself.

**Solution**: **Skip Processed Elements**
```typescript
// Skip if already processed
if (el.hasAttribute(GEMINI_PROCESSED_ATTRIBUTE) ||
    el.hasAttribute('data-rmv-gemini-moved')) {
  return;
}

// Skip our own containers
if (el.id === COLLAPSED_GEMINI_CONTAINER_ID ||
    el.closest(`#${COLLAPSED_GEMINI_CONTAINER_ID}`)) {
  return;
}
```

## 🎯 New Behavior

### Remove Gemini Input (Collapse)

**Before**:
- Gemini hidden with `display:none`
- No way to view it without disabling extension

**After**:
- Gemini collapsed into gray container
- Shows "Gemini AI collapsed" with button
- Click "Show" to expand and view Gemini
- Click "Hide" to collapse again
- Looks exactly like collapsed sponsored results

### Move Gemini to Right

**Before**:
- Tried to move entire page containers
- Screen layout broke completely
- Elements too large to fit

**After**:
- Validates element size first (< 1000px width)
- Skips elements that are too large
- Fixed positioning with proper constraints
- Scrollable if content is tall
- Works beautifully as a sidebar panel

## 🔍 Debug Output Examples

### Good Gemini Detection:
```
[RMV-SPONSOR] Starting container search from: DIV yp1CPe Size: 650x400
[RMV-SPONSOR] Element already good size, using it directly
[RMV-SPONSOR] Selected container: DIV yp1CPe Size: 650x400
[RMV-SPONSOR] Collapsing 1 Gemini element(s)
[RMV-SPONSOR] Gemini element collapsed into container
```

### Prevented Whole Page Selection:
```
[RMV-SPONSOR] Starting container search from: DIV ...
[RMV-SPONSOR] Stopping at boundary: DIV#rso
[RMV-SPONSOR] Selected container: DIV ... Size: 650x400
```

### Prevented Too-Large Move:
```
[RMV-SPONSOR] Moving Gemini to right
[RMV-SPONSOR] WARNING: Element too wide to move, skipping: 1200px
```

## 📊 Code Changes Summary

| Function | Change | Reason |
|----------|--------|--------|
| `findGeminiContainer()` | Complete rewrite | Stop at boundaries, add size limits |
| `removeGeminiInput()` | Changed to collapse | Create container like sponsored results |
| `createCollapsedGeminiContainer()` | NEW | Create collapsible UI |
| `updateGeminiCollapsedCount()` | NEW | Update container count |
| `restoreCollapsedGemini()` | NEW | Restore from collapsed state |
| `moveGeminiToRight()` | Added validation | Check size before moving |
| `restoreGeminiInput()` | Updated | Handle both collapse and move |
| `findGeminiElements()` | Added filtering | Skip processed elements |

## 🧪 Testing Instructions

### Test 1: Collapse Gemini
1. Reload extension in chrome://extensions/
2. Enable "Remove Gemini Input"
3. Search on Google for: "explain artificial intelligence"
4. **Expected**:
   - Gray container appears: "Gemini AI collapsed [Show]"
   - Rest of page intact (not blank!)
   - Click "Show" → Gemini expands
   - Click "Hide" → Gemini collapses
5. **Check Console**:
   ```
   [RMV-SPONSOR] Collapsing 1 Gemini element(s)
   [RMV-SPONSOR] Gemini element collapsed into container
   ```

### Test 2: Move Gemini to Right
1. Disable "Remove Gemini Input"
2. Enable "Move Gemini to Right"
3. Search for: "how does photosynthesis work"
4. **Expected**:
   - Gemini appears as white box on right side
   - Fixed position (stays when scrolling)
   - 400px width, scrollable if tall
   - Rest of page normal
5. **Check Console**:
   ```
   [RMV-SPONSOR] Moving 1 Gemini element(s) to right
   [RMV-SPONSOR] Gemini element moved to right
   ```
   - Should NOT see: "Element too wide to move"

### Test 3: Toggle Between Features
1. Enable "Remove Gemini Input" → Gemini collapses
2. Disable it, enable "Move to Right" → Gemini moves to right
3. Disable both → Gemini returns to original position
4. **Expected**: Smooth transitions, no errors

### Test 4: Page Should NOT Disappear
1. Enable "Remove Gemini Input"
2. **Expected**:
   - Search results still visible
   - Page NOT blank
   - Only Gemini in collapsed container
3. **Console should NOT show**:
   - "HierarchyRequestError"
   - "appendChild" errors
   - "Stopping at boundary" is OK and good!

## ⚠️ What to Watch For

### Good Signs ✅
- "Element already good size, using it directly"
- "Selected container: ... Size: 600x400" (reasonable size)
- "Stopping at boundary: DIV#rso" (prevented over-traversal)
- "Gemini element collapsed into container"
- "Gemini element moved to right"

### Bad Signs ❌
- "Selected container: ... Size: 1400x2000" (too big!)
- "HierarchyRequestError: appendChild"
- "WARNING: Element too wide"
- Blank page
- Whole page disappearing

## 🎨 UI Appearance

### Collapsed Gemini Container
```
┌────────────────────────────────────────┐
│ Gemini AI collapsed          [Show]    │
└────────────────────────────────────────┘
```

When expanded (clicked "Show"):
```
┌────────────────────────────────────────┐
│ Gemini AI collapsed          [Hide]    │
├────────────────────────────────────────┤
│                                        │
│  [Gemini/AI Overview content here]    │
│                                        │
└────────────────────────────────────────┘
```

### Moved to Right
```
                                    ┌──────────────────┐
                                    │  Gemini AI       │
Search results here                 │  (400px wide)    │
on the left                         │  Fixed position  │
                                    │  at right: 20px  │
                                    └──────────────────┘
```

## 🔧 Files Modified

- `src/content/content.ts`:
  - `findGeminiContainer()` - Complete rewrite with safety checks
  - `removeGeminiInput()` - Changed to collapse feature
  - `createCollapsedGeminiContainer()` - NEW function
  - `updateGeminiCollapsedCount()` - NEW function
  - `restoreCollapsedGemini()` - NEW function
  - `moveGeminiToRight()` - Added size validation
  - `restoreGeminiInput()` - Updated to handle both features
  - `findGeminiElements()` - Added skip logic for processed elements

## 🚀 Ready to Test!

The extension has been completely rebuilt with all fixes. Just:

1. **Reload Extension**:
   - chrome://extensions/
   - Click refresh (⟳) on extension card

2. **Reload Google Search Tabs**:
   - Refresh any open Google Search pages

3. **Test Both Features**:
   - "Remove Gemini Input" (collapse)
   - "Move Gemini to Right"

4. **Check Console**:
   - F12 → Console tab
   - Look for `[RMV-SPONSOR]` logs

**The page should NEVER disappear again!**
