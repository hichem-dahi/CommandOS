# Internationalization (i18n) Implementation Guide

## Overview

This document describes the implementation of Arabic and French language support for the CommandOS webapp using Vue I18n.

## What Was Implemented

### 1. ✅ i18n Configuration (`src/main.ts`)
- Configured Vue I18n with French and Arabic translations
- Added language persistence using localStorage
- Implemented automatic RTL (Right-to-Left) support for Arabic
- Set French as the default language with Arabic as fallback

### 2. ✅ Language Switcher Component (`src/components/Layouts/HeaderContent/LanguageDropdown.vue`)
- Made the language dropdown functional
- Shows only French and Arabic options (removed other languages)
- Displays checkmark (✓) for the currently selected language
- Automatically closes dropdown after language selection
- Uses flag emoji as fallback if Arabic flag image is not available

### 3. ✅ Translation Files
- **French** (`src/locales/fr.json`): Complete French translations
- **Arabic** (`src/locales/ar.json`): Complete Arabic translations
- Added missing keys: `login`, `signup`, `password`, `email`, `french`, `arabic`, `language`, `select-language`

### 4. ✅ RTL Support (`src/assets/custom.scss`)
- Added comprehensive RTL CSS rules for Arabic
- Handles:
  - Text alignment (right-aligned)
  - Sidebar positioning
  - Flexbox direction
  - Margin/padding utilities
  - Form controls
  - Tables
  - Modals
  - Buttons and dropdowns

### 5. ✅ Language Switching Composable (`src/composables/useLanguage.ts`)
- Created reusable composable for language switching
- Handles RTL direction changes
- Persists language selection to localStorage

## How to Use

### In Vue Templates
```vue
<template>
  <div>
    <h1>{{ $t('welcome') }}</h1>
    <p>{{ $t('description') }}</p>
  </div>
</template>
```

### In Script Setup
```vue
<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const message = t('welcome')
</script>
```

### Switching Languages Programmatically
```vue
<script setup lang="ts">
import { useLanguage } from '@/composables/useLanguage'

const { changeLanguage } = useLanguage()

// Switch to Arabic
changeLanguage('ar')

// Switch to French
changeLanguage('fr')
```

## Adding New Translations

### 1. Add to French locale (`src/locales/fr.json`)
```json
{
  "new-key": "Nouvelle traduction"
}
```

### 2. Add to Arabic locale (`src/locales/ar.json`)
```json
{
  "new-key": "ترجمة جديدة"
}
```

### 3. Use in components
```vue
{{ $t('new-key') }}
```

## RTL Considerations

When Arabic is selected:
- The entire app switches to RTL (Right-to-Left) layout
- Text is right-aligned
- Sidebar appears on the right side
- All UI elements are mirrored appropriately

The RTL styles are automatically applied via the `[dir="rtl"]` attribute on the HTML element.

## Language Persistence

The selected language is automatically saved to `localStorage` with the key `app-locale` and restored on page reload.

## Current Status

✅ **Completed:**
- i18n configuration with French and Arabic
- Functional language switcher
- RTL support for Arabic
- Language persistence
- Basic translation keys

## Next Steps (Optional Improvements)

1. **Add More Translation Keys**: Review all components and add missing translations
2. **Arabic Flag Image**: Add an Arabic flag image to `src/assets/img/flags/arabic.webp` (currently using emoji fallback)
3. **Date/Number Formatting**: Consider adding locale-specific date and number formatting
4. **Pluralization**: Add pluralization rules for both languages if needed
5. **Translation Management**: Consider using a translation management tool for larger projects

## Testing

1. Open the application
2. Click the globe icon in the header
3. Select "Français" or "العربية"
4. Verify:
   - Language changes immediately
   - Text is translated
   - RTL layout applies for Arabic
   - Language persists after page reload

## Troubleshooting

### Language not persisting
- Check browser localStorage is enabled
- Verify `localStorage.setItem('app-locale', lang)` is being called

### RTL not working
- Check `document.documentElement.getAttribute('dir')` should be 'rtl' for Arabic
- Verify RTL CSS rules in `src/assets/custom.scss`

### Translations not showing
- Verify translation keys exist in both `fr.json` and `ar.json`
- Check that `$t('key')` is used correctly in templates
- Ensure i18n is properly initialized in `main.ts`

