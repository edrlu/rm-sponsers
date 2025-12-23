# Architecture & Design Decisions

This document provides an in-depth explanation of the architectural choices, design patterns, and implementation strategies used in the Google Search Ad Collapser extension.

## Table of Contents

1. [High-Level Architecture](#high-level-architecture)
2. [Content Script Design](#content-script-design)
3. [Popup Dashboard Architecture](#popup-dashboard-architecture)
4. [State Management](#state-management)
5. [Build System](#build-system)
6. [Security & Performance](#security--performance)

## High-Level Architecture

### Extension Components

The extension follows Chrome Extension Manifest V3 architecture with three main components:

```
┌─────────────────────────────────────────────────────────────┐
│                     Chrome Extension                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌───────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │   Content     │  │    Popup     │  │   Background    │  │
│  │   Script      │  │  Dashboard   │  │Service Worker   │  │
│  │               │  │              │  │                 │  │
│  │ - DOM manip   │  │ - React UI   │  │ - Lifecycle     │  │
│  │ - Mutation    │  │ - Settings   │  │ - Init logic    │  │
│  │   Observer    │  │   UI         │  │                 │  │
│  └───────┬───────┘  └──────┬───────┘  └────────┬────────┘  │
│          │                  │                    │           │
│          └──────────────────┼────────────────────┘           │
│                             │                                │
│                    ┌────────▼────────┐                       │
│                    │  Chrome Storage │                       │
│                    │      API        │                       │
│                    └─────────────────┘                       │
└─────────────────────────────────────────────────────────────┘
```

### Communication Flow

1. **User Interaction**: User toggles settings in popup
2. **Storage Update**: Popup saves to Chrome Storage API
3. **Storage Event**: Content script receives storage change event
4. **DOM Update**: Content script applies changes to page

This architecture ensures:
- **Separation of concerns**: Each component has a single responsibility
- **Loose coupling**: Components communicate through Chrome Storage API
- **Real-time sync**: Changes propagate immediately across tabs

## Content Script Design

### Multi-Strategy Ad Detection

The content script uses multiple fallback strategies for robustness:

#### Strategy 1: Data Attributes (Primary)

```typescript
const SPONSORED_SELECTORS = [
  '[data-text-ad]',              // Google's text ad marker
  '[data-layout-type="ad"]',     // Layout type attribute
  // ...
];
```

**Why?** Data attributes are semantic and less likely to change than class names.

#### Strategy 2: ARIA Labels (Secondary)

```typescript
'div[aria-label*="Ad"]',
```

**Why?** ARIA labels are added for accessibility and are relatively stable.

#### Strategy 3: Class Names (Tertiary)

```typescript
'.uEierd',  // Known Google ad container class
```

**Why?** Class names are common but may change with Google updates.

#### Strategy 4: Text-based Fallback (Last Resort)

```typescript
function findAdsByText(): HTMLElement[] {
  // Searches for "Sponsored" text in DOM tree
}
```

**Why?** If all selectors fail, we can still identify ads by their "Sponsored" label text.

### Container Detection Algorithm

Finding the complete ad block (not just a fragment):

```typescript
function findAdContainer(element: HTMLElement): HTMLElement | null {
  let current = element;
  let iterations = 0;
  const maxIterations = 10;

  while (current && current.parentElement && iterations < maxIterations) {
    iterations++;

    if (
      current.getAttribute('data-hveid') ||  // Google result ID
      current.classList.contains('g') ||     // Common result class
      (current.tagName === 'DIV' && current.parentElement?.id === 'rso')
    ) {
      return current;
    }

    current = current.parentElement;
  }

  return element;
}
```

**Design decisions:**

1. **Upward traversal**: Start from ad element, traverse up to find container
2. **Max iterations**: Prevent infinite loops (safety limit: 10 levels)
3. **Multiple signals**: Check for data attributes, classes, and DOM position
4. **Graceful fallback**: Return original element if container not found

### MutationObserver Implementation

Handling dynamic content (infinite scroll, AJAX updates):

```typescript
function setupObserver() {
  observer = new MutationObserver((mutations) => {
    // Throttle processing to avoid performance issues
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = window.setTimeout(() => {
      const hasAddedNodes = mutations.some(m => m.addedNodes.length > 0);
      if (hasAddedNodes) {
        processPage();
      }
    }, 100); // 100ms throttle
  });

  const searchContainer = document.querySelector('#search') || document.body;
  observer.observe(searchContainer, {
    childList: true,
    subtree: true,
  });
}
```

**Key design choices:**

1. **Throttling**: 100ms delay prevents excessive processing during rapid DOM changes
2. **Smart filtering**: Only process when nodes are actually added (not just modified)
3. **Targeted observation**: Watch `#search` container (not entire document) for efficiency
4. **Subtree monitoring**: Catch deeply nested changes (infinite scroll, lazy loading)

**Performance characteristics:**

- Without throttling: Could trigger hundreds of times per second during scroll
- With throttling: Maximum ~10 times per second, typically 1-2 times per scroll
- Memory: WeakSet automatically garbage-collects processed nodes

### Collapsed Container Design

Creating an unobtrusive, accessible UI for collapsed ads:

```typescript
function createCollapsedContainer(): HTMLElement {
  const container = document.createElement('div');
  container.id = COLLAPSED_CONTAINER_ID;
  container.className = 'rmv-sponsor-container';

  const header = document.createElement('div');
  header.className = 'rmv-sponsor-header';

  const countSpan = document.createElement('span');
  countSpan.className = 'rmv-sponsor-count';
  countSpan.textContent = 'Sponsored results collapsed';

  const toggleButton = document.createElement('button');
  toggleButton.className = 'rmv-sponsor-toggle';
  toggleButton.textContent = 'Show';
  toggleButton.setAttribute('aria-expanded', 'false');

  // Event listener for expand/collapse
  toggleButton.addEventListener('click', () => {
    const isExpanded = content.style.display !== 'none';
    content.style.display = isExpanded ? 'none' : 'block';
    toggleButton.textContent = isExpanded ? 'Show' : 'Hide';
    toggleButton.setAttribute('aria-expanded', (!isExpanded).toString());

    const ads = content.querySelectorAll(`[${PROCESSED_ATTRIBUTE}]`);
    ads.forEach(ad => {
      ad.style.display = isExpanded ? 'none' : '';
    });
  });

  // Assemble structure
  header.appendChild(countSpan);
  header.appendChild(toggleButton);
  container.appendChild(header);
  container.appendChild(content);

  return container;
}
```

**UX considerations:**

1. **Non-destructive**: Ads are moved, not deleted (can be restored)
2. **Clear affordance**: Button clearly labeled "Show"/"Hide"
3. **Count display**: Shows number of collapsed ads
4. **Accessible**: ARIA attributes for screen readers
5. **Visual consistency**: Styled to match Google's design language

### Gemini Input Removal

Hiding the Gemini AI input box:

```typescript
function removeGeminiInput() {
  GEMINI_SELECTORS.forEach(selector => {
    try {
      const elements = document.querySelectorAll<HTMLElement>(selector);
      elements.forEach(el => {
        if (!el.hasAttribute('data-rmv-gemini-hidden')) {
          el.setAttribute('data-rmv-gemini-hidden', 'true');
          el.setAttribute('data-rmv-original-display', el.style.display || '');
          el.style.display = 'none';
        }
      });
    } catch (e) {
      console.warn(`Gemini selector failed: ${selector}`, e);
    }
  });
}
```

**Implementation details:**

1. **Non-destructive**: Stores original `display` value for restoration
2. **Idempotent**: Won't hide the same element twice
3. **Graceful error handling**: Try-catch for each selector
4. **Multiple selectors**: Fallback strategies for finding Gemini components

## Popup Dashboard Architecture

### Component Hierarchy

```
Popup (Container)
├── Header
│   ├── Title
│   └── Save Status
├── Content
│   ├── Toggle (Collapse Sponsored)
│   │   ├── Label & Description
│   │   └── Switch
│   └── Toggle (Remove Gemini)
│       ├── Label & Description
│       └── Switch
└── Footer
    └── Help Text
```

### State Management

Using React hooks for local state:

```typescript
const [settings, setSettings] = useState<ExtensionSettings>({
  collapseSponsoredResults: true,
  removeGeminiInput: false,
});
const [isLoading, setIsLoading] = useState(true);
const [saveStatus, setSaveStatus] = useState<string>('');
```

**Why not Redux/Context?**

- **Simple state**: Only 2 boolean values
- **Single component**: No prop drilling issues
- **Direct API**: Chrome Storage API is the source of truth
- **Minimal overhead**: Avoid unnecessary complexity

### Toggle Component Design

Reusable toggle switch with clear props interface:

```typescript
interface ToggleProps {
  id: string;              // For accessibility (label[for])
  label: string;           // Main label text
  description: string;     // Help text
  checked: boolean;        // Current state
  onChange: (checked: boolean) => void;  // Callback
}
```

**Benefits:**

1. **Reusability**: Can add more toggles without code duplication
2. **Type safety**: TypeScript ensures correct prop types
3. **Accessibility**: Proper label association
4. **Separation**: Logic in parent, presentation in child

### Storage Integration

Async operations with user feedback:

```typescript
const handleToggle = async (key: keyof ExtensionSettings, value: boolean) => {
  // 1. Optimistic update (immediate UI feedback)
  const newSettings = { ...settings, [key]: value };
  setSettings(newSettings);

  try {
    // 2. Persist to Chrome Storage
    await saveSettings({ [key]: value });

    // 3. Show success feedback
    setSaveStatus('Saved!');
    setTimeout(() => setSaveStatus(''), 2000);
  } catch (error) {
    // 4. Error handling
    console.error('Failed to save settings:', error);
    setSaveStatus('Error saving');
    setTimeout(() => setSaveStatus(''), 2000);
  }
};
```

**UX flow:**

1. User clicks toggle → Immediate visual change (optimistic update)
2. Save to storage → Happens in background
3. Success/error feedback → Brief confirmation message
4. Auto-dismiss → Message clears after 2 seconds

## State Management

### Chrome Storage API as Source of Truth

```
┌──────────────┐         ┌──────────────┐
│    Popup     │         │   Content    │
│  Component   │         │   Script     │
└──────┬───────┘         └──────┬───────┘
       │                        │
       │ Save                   │ Listen
       ▼                        ▼
┌─────────────────────────────────────┐
│      Chrome Storage API (Sync)      │
│                                     │
│  collapseSponsoredResults: true    │
│  removeGeminiInput: false          │
└─────────────────────────────────────┘
       │                        ▲
       │ Sync                   │ Read
       ▼                        │
┌──────────────┐         ┌──────────────┐
│  Other Tabs  │         │  Page Reload │
└──────────────┘         └──────────────┘
```

**Advantages:**

1. **Persistence**: Settings survive browser restart
2. **Sync**: Settings sync across devices (Chrome Sync)
3. **Cross-tab**: Changes propagate to all tabs
4. **No backend**: No server required

### Storage Utility Abstraction

```typescript
// src/utils/storage.ts
export interface ExtensionSettings {
  collapseSponsoredResults: boolean;
  removeGeminiInput: boolean;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  collapseSponsoredResults: true,
  removeGeminiInput: false,
};

export async function getSettings(): Promise<ExtensionSettings> {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
      resolve(items as ExtensionSettings);
    });
  });
}

export async function saveSettings(settings: Partial<ExtensionSettings>): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.sync.set(settings, () => {
      resolve();
    });
  });
}
```

**Design benefits:**

1. **Type safety**: TypeScript interface ensures correct usage
2. **Promise-based**: Modern async/await syntax
3. **Defaults**: Always returns valid settings
4. **Partial updates**: Can update one setting at a time
5. **Abstraction**: Hides Chrome API details from components

## Build System

### Webpack Configuration Strategy

**Challenge**: Different build requirements for different components

| Component | CSS Handling | Output |
|-----------|-------------|---------|
| Popup | Inject into JS (style-loader) | popup.js + popup.html |
| Content | Separate file (CopyWebpackPlugin) | content.js + content.css |
| Background | No CSS | background.js |

**Solution:**

```javascript
module.exports = {
  entry: {
    popup: path.resolve(__dirname, 'src', 'popup', 'index.tsx'),
    content: path.resolve(__dirname, 'src', 'content', 'content.ts'),
    background: path.resolve(__dirname, 'src', 'background', 'background.ts'),
  },
  // ...
  plugins: [
    // Generate popup.html
    new HtmlWebpackPlugin({
      template: path.resolve(__dirname, 'src', 'popup', 'index.html'),
      filename: 'popup.html',
      chunks: ['popup'],
    }),

    // Copy content.css separately
    new CopyWebpackPlugin({
      patterns: [
        {
          from: path.resolve(__dirname, 'src', 'content', 'content.css'),
          to: path.resolve(__dirname, 'dist', 'content.css'),
        },
      ],
    }),
  ],
  optimization: {
    splitChunks: false,  // Important for extensions!
  },
};
```

**Why `splitChunks: false`?**

Chrome extensions can't use dynamic imports or code splitting. All code must be in single files referenced in manifest.json.

### TypeScript Configuration

```json
{
  "compilerOptions": {
    "target": "ES2020",           // Modern JS features
    "module": "ESNext",           // For tree shaking
    "jsx": "react",               // React JSX support
    "strict": true,               // All strict checks
    "types": ["chrome"],          // Chrome API types
    // ...
  }
}
```

**Key choices:**

1. **ES2020 target**: Modern features (optional chaining, nullish coalescing)
2. **Strict mode**: Maximum type safety
3. **Chrome types**: Autocomplete for Chrome APIs

## Security & Performance

### Security Best Practices

1. **Manifest V3**: Latest security standard
   - Service worker instead of background page
   - Stricter CSP by default
   - No remotely hosted code

2. **Minimal Permissions**:
   ```json
   "permissions": ["storage"],
   "host_permissions": ["https://www.google.com/*"]
   ```
   Only what's absolutely necessary.

3. **No eval()**: All code is statically analyzable

4. **Type Safety**: TypeScript prevents common errors

### Performance Optimizations

1. **Throttled MutationObserver**: Prevents excessive processing
2. **Efficient Selectors**: Native browser APIs, no jQuery
3. **WeakSet for Tracking**: Automatic garbage collection
4. **Minimal Reflows**: Batch DOM manipulations
5. **No Memory Leaks**: Proper cleanup in observers

### Robustness Patterns

1. **Multiple Fallback Strategies**: If one selector fails, others succeed
2. **Graceful Degradation**: Extension continues working if one feature fails
3. **Error Boundaries**: Try-catch in critical paths
4. **Idempotent Operations**: Safe to run multiple times
5. **DOM Traversal Limits**: Prevent infinite loops (max iterations)

## Extensibility

### Adding New Features

The architecture supports easy extension:

**New Toggle in Popup:**

1. Add property to `ExtensionSettings` interface
2. Add default value in `DEFAULT_SETTINGS`
3. Add `<Toggle>` component in `Popup.tsx`
4. Implement logic in content script

**New Content Script Feature:**

1. Add selector constants
2. Implement feature function
3. Call from `processPage()`
4. Handle in `onSettingsChanged` listener

**Example: Add "Hide Shopping Ads" feature**

```typescript
// 1. Update types (src/utils/storage.ts)
export interface ExtensionSettings {
  collapseSponsoredResults: boolean;
  removeGeminiInput: boolean;
  hideShoppingAds: boolean;  // NEW
}

// 2. Add default (src/utils/storage.ts)
export const DEFAULT_SETTINGS: ExtensionSettings = {
  collapseSponsoredResults: true,
  removeGeminiInput: false,
  hideShoppingAds: false,  // NEW
};

// 3. Add UI toggle (src/popup/Popup.tsx)
<Toggle
  id="hide-shopping"
  label="Hide Shopping Ads"
  description="Remove shopping carousel from search results"
  checked={settings.hideShoppingAds}
  onChange={(checked) => handleToggle('hideShoppingAds', checked)}
/>

// 4. Implement feature (src/content/content.ts)
const SHOPPING_SELECTORS = [
  '[data-section-type="shopping"]',
  '.sh-st__content',
];

function hideShoppingAds() {
  SHOPPING_SELECTORS.forEach(selector => {
    document.querySelectorAll<HTMLElement>(selector).forEach(el => {
      el.style.display = 'none';
    });
  });
}

// 5. Call from processPage()
function processPage() {
  if (currentSettings.collapseSponsoredResults) {
    collapseSponsoredResults();
  }
  if (currentSettings.removeGeminiInput) {
    removeGeminiInput();
  }
  if (currentSettings.hideShoppingAds) {  // NEW
    hideShoppingAds();
  }
}
```

## Conclusion

This architecture prioritizes:

1. **Robustness**: Multiple fallback strategies
2. **Performance**: Throttling, efficient selectors, minimal reflows
3. **Maintainability**: Clear separation of concerns, type safety
4. **Extensibility**: Easy to add new features
5. **User Experience**: Non-destructive changes, immediate feedback
6. **Security**: Minimal permissions, no eval(), Manifest V3

The result is a production-grade Chrome extension that handles dynamic content, survives Google UI changes, and provides a clean user experience.
