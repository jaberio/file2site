# CSS Architecture Documentation

## Overview

The CSS has been refactored from a single 1146-line file into a modular architecture with 9 separate files for better maintainability, readability, and organization.

## File Structure

```
public/
├── theme.css (Main entry point - 25 lines)
└── css/
    ├── base.css           (Variables, resets, fonts)
    ├── header.css         (Site header & search)
    ├── layout.css         (Page layout & sidebar)
    ├── typography.css     (Headings & text styles)
    ├── code.css           (Code blocks & syntax highlighting)
    ├── elements.css       (Tables, images, task lists)
    ├── components.css     (Badges, callouts, footer, dark mode toggle)
    ├── dark-mode.css      (Dark theme overrides)
    └── responsive.css     (Media queries & print styles)
```

## Module Descriptions

### 1. **base.css** (~50 lines)
Core foundational styles including:
- CSS custom properties (variables)
- Font imports (Inter, JetBrains Mono)
- Color system (light theme)
- Global resets and base styles
- Root configuration (header height, sidebar width, etc.)

**Key Variables:**
```css
--color-background, --color-surface, --color-border
--color-text-primary, --color-accent, --color-success
--font-sans, --font-mono
--header-height, --sidebar-width, --content-max-width
```

### 2. **header.css** (~70 lines)
Header component styles:
- Sticky header positioning
- Logo and branding
- Search input styling
- Header container layout
- Responsive header behavior

**Main Classes:**
- `.site-header`, `.header-container`
- `.header-brand`, `.logo-icon`, `.brand-title`
- `.header-search`

### 3. **layout.css** (~120 lines)
Page structure and layout:
- Document wrapper and flex layout
- Table of contents (TOC) sidebar
- Main content area
- Breadcrumb navigation
- Scrollbar customization

**Main Classes:**
- `.doc-wrapper`, `.doc-toc`, `.doc-content`
- `.table-of-contents`
- `.breadcrumbs`

### 4. **typography.css** (~150 lines)
Text and heading styles:
- Heading hierarchy (h1-h6)
- Heading anchor links
- Paragraph spacing
- Links and emphasis
- Lists (ordered & unordered)
- Blockquotes
- Horizontal rules

**Main Elements:**
- All heading styles with scroll margins
- `.heading-anchor` (hover-reveal anchors)
- Text formatting (strong, em, links)

### 5. **code.css** (~140 lines)
Code presentation:
- Inline code styling
- Code block containers
- Copy button for code blocks
- Syntax highlighting (GitHub style)
- Highlight.js classes

**Main Classes:**
- `pre`, `code`
- `.copy-code-button`
- `.hljs-*` (syntax highlighting tokens)

### 6. **elements.css** (~90 lines)
Content elements:
- Table styling with hover states
- Image presentation
- Image captions
- Task list checkboxes

**Main Elements:**
- `table`, `thead`, `tbody`, `tr`, `th`, `td`
- `img` with captions
- `.task-list-item`

### 7. **components.css** (~120 lines)
Reusable UI components:
- Callout boxes (note, warning, danger, success)
- Badge indicators
- Site footer
- Dark mode toggle button

**Main Classes:**
- `.callout`, `.callout-note`, `.callout-warning`, etc.
- `.badge`, `.badge-primary`, `.badge-success`, etc.
- `.site-footer`
- `.dark-mode-toggle`

### 8. **dark-mode.css** (~160 lines)
Dark theme overrides:
- Dark color palette
- Component-specific dark mode styles
- Syntax highlighting for dark theme
- All `body[data-theme="dark"]` selectors

**Features:**
- Complete color variable overrides
- Dark-specific syntax highlighting
- Component adaptations for dark backgrounds

### 9. **responsive.css** (~150 lines)
Media queries and responsive design:
- Tablet breakpoint (≤1024px)
- Mobile breakpoint (≤768px)
- Small mobile (≤480px)
- Print styles

**Breakpoints:**
- `1024px`: Collapsible sidebar
- `768px`: Stacked layout, typography scaling
- `480px`: Further size reduction
- `@media print`: Clean print output

## Benefits of Modular Architecture

### ✅ **Maintainability**
- Each file has a single, clear responsibility
- Easy to locate and update specific styles
- Reduced cognitive load when editing

### ✅ **Collaboration**
- Multiple developers can work on different modules
- Less merge conflicts
- Clear ownership and organization

### ✅ **Performance**
- Browser can cache individual CSS files
- Easier to identify unused styles
- Better compression potential

### ✅ **Debugging**
- Browser DevTools shows exact file and line number
- Easier to track style precedence
- Clearer source maps

### ✅ **Scalability**
- Simple to add new modules
- Easy to remove or refactor sections
- Better code reusability

## How It Works

The main `theme.css` file uses CSS `@import` to load all modules:

```css
@import url("./css/base.css");
@import url("./css/header.css");
@import url("./css/layout.css");
/* ... etc */
```

**Load Order:** Order matters for CSS cascade. Base styles load first, responsive styles last.

## Making Changes

### To modify colors:
→ Edit `base.css` (light theme variables)
→ Edit `dark-mode.css` (dark theme variables)

### To change layout:
→ Edit `layout.css` (structure)
→ Edit `responsive.css` (breakpoints)

### To update components:
→ Edit specific module (e.g., `components.css` for badges)

### To add new styles:
1. Identify which module fits best
2. Add styles to that module
3. If creating new category, create new CSS file
4. Add `@import` to `theme.css`

## Migration Notes

**Old:** Single `theme.css` with 1146 lines
**New:** 9 modular files with clear separation

**Fixed Issues:**
- ✅ Removed `\n` literal in CSS (line 1000)
- ✅ Fixed all CSS validation errors
- ✅ All 0 errors in VS Code

## Testing

Build and test:
```bash
npm run build      # TypeScript compilation
npm run dev        # Start dev server
```

Both commands execute successfully with the new CSS architecture!

## Browser Compatibility

The modular CSS using `@import` is supported in:
- ✅ All modern browsers
- ✅ Chrome/Edge 1+
- ✅ Firefox 1+
- ✅ Safari 1+

No build step needed - CSS imports work natively!
