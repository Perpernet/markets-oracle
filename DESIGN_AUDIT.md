# Oraicle Design Audit & Alignment Plan

## Current State Analysis

### Landing Page Structure
- **Hero Section**: Clean, centered layout with gradient background
- **Three Main Cards**: AI Models, Oracles Only, Enterprise
- **Visual Style**: Glassmorphism, hover animations, modern gradients
- **Color Scheme**: Blue/Purple gradient with white/transparent cards

### Current Design Elements
- **Background**: Gradient from gray-50 via blue-50 to purple-100 (dark mode: gray-900 via blue-950 to purple-950)
- **Cards**: White/80 with backdrop-blur, rounded-3xl, shadow-2xl
- **Typography**: Inter/system fonts, extrabold headings, medium body text
- **Icons**: Lucide React icons with colored backgrounds
- **Buttons**: Rounded-xl, shadow-lg, hover effects

## Proposed Design Alignment with oraicle.me

### 1. Color Palette Enhancement
```css
/* Primary Colors */
--oraicle-primary: #2563eb;      /* Blue-600 */
--oraicle-secondary: #7c3aed;    /* Purple-600 */
--oraicle-accent: #10b981;       /* Emerald-500 */

/* Neutral Colors */
--oraicle-gray-50: #f9fafb;
--oraicle-gray-100: #f3f4f6;
--oraicle-gray-900: #111827;
--oraicle-gray-950: #030712;

/* Dark Mode */
--oraicle-dark-bg: #0f172a;      /* Slate-900 */
--oraicle-dark-card: #1e293b;    /* Slate-800 */
--oraicle-dark-border: #334155;  /* Slate-700 */
```

### 2. Typography System
```css
/* Font Stack */
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

/* Heading Scale */
h1: 3.5rem (56px) - font-extrabold, tracking-tight
h2: 2rem (32px) - font-bold, tracking-tight
h3: 1.5rem (24px) - font-semibold
body: 1rem (16px) - font-normal
caption: 0.875rem (14px) - font-medium
```

### 3. Component Design System

#### Cards
- **Background**: White/95 with backdrop-blur-xl
- **Border**: 1px solid gray-200/300 (dark: gray-700/800)
- **Shadow**: shadow-xl with hover:shadow-2xl
- **Border Radius**: rounded-2xl (24px)
- **Padding**: p-8 (32px)

#### Buttons
- **Primary**: bg-blue-600 hover:bg-blue-700
- **Secondary**: bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700
- **Border Radius**: rounded-xl (12px)
- **Padding**: px-6 py-3
- **Font**: font-semibold text-base

#### Icons
- **Container**: 16x16 (64px) rounded-full
- **Icon Size**: 9x9 (36px)
- **Background**: Colored with 20% opacity
- **Animation**: Subtle hover effects

### 4. Layout Improvements

#### Hero Section
- **Max Width**: max-w-4xl (896px)
- **Spacing**: mb-20 (80px)
- **Background**: Enhanced gradient with subtle patterns

#### Card Grid
- **Gap**: gap-8 (32px)
- **Responsive**: 1 column mobile, 3 columns desktop
- **Alignment**: Center content, consistent heights

### 5. Micro-interactions
- **Hover Effects**: translate-y-1, scale-105
- **Transitions**: duration-200 ease-out
- **Loading States**: Skeleton screens, smooth transitions
- **Focus States**: Ring-2 ring-blue-500/50

### 6. Accessibility
- **Color Contrast**: WCAG AA compliant
- **Focus Indicators**: Visible focus rings
- **Keyboard Navigation**: Full keyboard support
- **Screen Reader**: Proper ARIA labels

## Implementation Plan

### Phase 1: Foundation (Week 1)
1. Update color palette in Tailwind config
2. Implement new typography scale
3. Create design token system

### Phase 2: Components (Week 2)
1. Redesign cards with new styling
2. Update button system
3. Enhance icon containers

### Phase 3: Layout & Polish (Week 3)
1. Refine hero section
2. Improve responsive design
3. Add micro-interactions

### Phase 4: Testing & Optimization (Week 4)
1. Accessibility audit
2. Performance optimization
3. Cross-browser testing

## Success Metrics
- **Visual Consistency**: 95% alignment with oraicle.me
- **Performance**: Lighthouse score >90
- **Accessibility**: WCAG AA compliance
- **User Experience**: Improved engagement metrics

## Next Steps
1. Review and approve design tokens
2. Begin Phase 1 implementation
3. Set up design system documentation
4. Create component library 