# BrainSync Design System Guide

## Overview
This guide provides comprehensive instructions for replicating the BrainSync UI language in your own applications. The design philosophy centers on **futuristic aesthetics**, **clean spacious layouts**, and **smooth interactions**.

---

## 🎨 Color System

### Core Theme
Always use the **dark theme** as the foundation:
```tsx
className="dark"
```

### Background Gradients
Use multi-layered gradients for depth:

**Primary Background:**
```tsx
className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950"
```

**Card/Panel Backgrounds:**
```tsx
className="bg-background/40 backdrop-blur-2xl"
// or
className="bg-muted/30"
// or
className="bg-gradient-to-b from-background via-background to-background/95"
```

### Accent Colors

**Cyan/Blue (Primary Actions):**
```tsx
// Gradients
from-cyan-500/20 to-blue-500/20  // Subtle backgrounds
from-cyan-500 to-blue-500         // Buttons/CTAs
from-cyan-400 to-blue-400         // Text gradients

// Borders
border-cyan-500/30
border-cyan-500/50

// Text
text-cyan-400
```

**Purple/Pink (Secondary/AI Features):**
```tsx
// Gradients
from-purple-500/20 to-pink-500/20
from-purple-500 to-pink-500
from-purple-400 to-pink-400

// Borders
border-purple-500/30
border-purple-500/50

// Text
text-purple-400
```

**Status Colors:**
```tsx
// Success/Active
bg-green-500/10 border-green-500/20 text-green-400

// Warning
bg-yellow-500/10 border-yellow-500/20 text-yellow-400

// Error/High Priority
bg-red-500/10 border-red-500/20 text-red-400
```

### Color Opacity Guidelines
- Backgrounds: `/10`, `/20`, `/30`, `/40`, `/50`
- Borders: `/20`, `/30`, `/50`
- Solid elements: No opacity modifier
- Text: `/70` for de-emphasized text

---

## 📐 Layout Structure

### Three-Column Layout Pattern
```tsx
<div className="flex min-h-screen">
  {/* Sidebar: 320px (w-80) */}
  <Sidebar />
  
  {/* Main Content: flex-1 */}
  <MainContent />
  
  {/* Side Panel: 384px (w-96) - Optional */}
  <SidePanel />
</div>
```

### Panel Dimensions
- **Narrow Sidebar:** `w-64` (256px)
- **Standard Sidebar:** `w-80` (320px)
- **Side Panel:** `w-96` (384px)
- **Main Content:** `flex-1` (fills remaining space)

### Container Constraints
Use max-width containers for readability:
```tsx
className="max-w-4xl mx-auto"  // Chat messages
className="max-w-2xl"           // Forms, content blocks
```

---

## 🎯 Glassmorphism Effects

### Standard Glass Card
```tsx
className="
  bg-background/40 
  backdrop-blur-2xl 
  border border-border/50 
  rounded-3xl
  shadow-2xl
"
```

### Glass Variations
```tsx
// Subtle glass
bg-muted/30 backdrop-blur-xl border-border/50

// Medium glass
bg-background/50 backdrop-blur-2xl border-border/50

// Strong glass
bg-background/70 backdrop-blur-3xl border-border/50
```

### When to Use Glassmorphism
- Login screens and overlays
- Floating panels and cards
- Sidebar and navigation elements
- Modal dialogs

---

## 📏 Spacing System

### Component Padding
```tsx
// Tight spacing (small components)
p-2, p-3, p-4

// Standard spacing (cards, sections)
p-6

// Generous spacing (main containers)
p-8
```

### Vertical Spacing (Gap/Space-y)
```tsx
// Compact lists
space-y-2

// Standard lists
space-y-3, space-y-4

// Section spacing
space-y-6, space-y-8
```

### Horizontal Spacing (Gap)
```tsx
// Icons + text
gap-2, gap-3

// Card grids
gap-3, gap-4

// Major sections
gap-6, gap-8
```

---

## 🔲 Border Radius

### Hierarchy
```tsx
rounded-lg    // Standard elements (12px)
rounded-xl    // Cards, panels (16px)
rounded-2xl   // Messages, prominent cards (24px)
rounded-3xl   // Large containers (32px)
rounded-full  // Circles, pills
```

### When to Use Each
- **rounded-lg:** Buttons, inputs, small cards
- **rounded-xl:** Standard cards, panels
- **rounded-2xl:** Chat bubbles, feature cards
- **rounded-3xl:** Login screens, main containers
- **rounded-full:** Avatars, status indicators, icon containers

---

## 🎭 Component Patterns

### Icon Container Pattern
```tsx
<div className="
  p-2 
  rounded-xl 
  bg-gradient-to-br from-cyan-500/20 to-blue-500/20 
  border border-cyan-500/30
">
  <Icon className="w-5 h-5 text-cyan-400" />
</div>
```

### Button Styles

**Primary Action:**
```tsx
<Button className="
  bg-gradient-to-r from-cyan-500 to-blue-500 
  hover:from-cyan-600 hover:to-blue-600 
  text-white
">
```

**Secondary Action:**
```tsx
<Button className="
  bg-gradient-to-r from-purple-500 to-pink-500 
  hover:from-purple-600 hover:to-pink-600 
  text-white
">
```

**Ghost/Subtle:**
```tsx
<Button 
  variant="ghost" 
  className="hover:bg-muted/50"
>
```

**Outline:**
```tsx
<Button 
  variant="outline" 
  className="bg-muted/30 border-border/50 hover:bg-muted/50"
>
```

### Input Fields
```tsx
<Input className="
  bg-muted/30 
  border-border/50 
  focus:border-cyan-500/50 
  focus:ring-cyan-500/20
  h-12
" />
```

### Selection States
```tsx
// Selected
className={`
  ${isSelected 
    ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border-cyan-500/50 shadow-lg'
    : 'bg-muted/30 border-border/50 hover:bg-muted/50'
  }
`}
```

---

## ✨ Animation Patterns

### Page Entrance (Motion/React)
```tsx
import { motion } from 'motion/react';

<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.6 }}
>
```

### Staggered List Items
```tsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: index * 0.05 }}
>
```

### Fade with Slide
```tsx
// From left
initial={{ opacity: 0, x: -20 }}
animate={{ opacity: 1, x: 0 }}

// From right
initial={{ opacity: 0, x: 20 }}
animate={{ opacity: 1, x: 0 }}
```

### Pulsing Elements (CSS)
```tsx
// Status indicators
className="animate-pulse"

// Glowing backgrounds
<motion.div
  animate={{
    scale: [1, 1.2, 1],
    opacity: [0.3, 0.5, 0.3],
  }}
  transition={{
    duration: 8,
    repeat: Infinity,
    ease: "easeInOut",
  }}
/>
```

### Hover Transitions
Always include smooth transitions:
```tsx
className="transition-all duration-300"
// or
className="transition-colors duration-200"
```

---

## 🎪 Animated Backgrounds

### Large Glowing Orbs
```tsx
<div className="absolute inset-0 overflow-hidden">
  <motion.div
    className="absolute top-20 left-20 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl"
    animate={{
      scale: [1, 1.2, 1],
      opacity: [0.3, 0.5, 0.3],
    }}
    transition={{
      duration: 8,
      repeat: Infinity,
      ease: "easeInOut",
    }}
  />
  {/* Add 2-3 more orbs with different colors and positions */}
</div>
```

Use for:
- Login screens
- Empty states
- Hero sections

---

## 📝 Typography

### Never Add These Classes
**IMPORTANT:** Do not use font-size, font-weight, or line-height classes:
- ❌ `text-xl`, `text-2xl`, `text-sm`, etc.
- ❌ `font-bold`, `font-semibold`, etc.
- ❌ `leading-tight`, `leading-relaxed`, etc.

The app uses default typography defined in `globals.css`.

### Text Colors
```tsx
// Primary text (default)
text-foreground

// Secondary/muted text
text-muted-foreground

// De-emphasized
text-muted-foreground/70

// Gradient text
className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent"
```

### Semantic HTML
Use proper HTML tags for typography:
```tsx
<h1>Main Title</h1>
<h2>Section Title</h2>
<h3>Subsection</h3>
<p>Body text</p>
<label>Form labels</label>
```

---

## 🎯 Interaction Patterns

### Active States
```tsx
// Active indicator dot
<div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />

// Active glow
<div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full animate-pulse" />
```

### Loading States
```tsx
<motion.div
  animate={{ rotate: 360 }}
  transition={{
    duration: 1,
    repeat: Infinity,
    ease: "linear",
  }}
>
  <Sparkles className="w-4 h-4" />
</motion.div>
```

### Hover Effects
```tsx
// Buttons
group-hover:translate-x-1 transition-transform

// Cards
hover:bg-muted/50 transition-all duration-300

// Shadows
hover:shadow-lg shadow-cyan-500/20
```

---

## 🗂️ Component Organization

### File Structure Pattern
```
/components
  /ui              # Shadcn components (don't modify)
  /ComponentName.tsx
  
/App.tsx           # Main entry point
/styles
  /globals.css     # Theme and tokens
```

### Component Template
```tsx
import { Icon } from "lucide-react";
import { Button } from "./ui/button";
import { motion } from "motion/react";

interface ComponentNameProps {
  // Props with clear types
}

export function ComponentName({ props }: ComponentNameProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 rounded-xl bg-muted/30 border border-border/50"
    >
      {/* Component content */}
    </motion.div>
  );
}
```

---

## 📱 Responsive Design

### Breakpoint Usage
```tsx
// Mobile first approach
className="
  p-4 md:p-6 lg:p-8
  grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3
  w-full lg:w-80
"
```

### Hide on Mobile
```tsx
className="hidden lg:block"  // Side panels
className="lg:flex"          // Desktop-only features
```

---

## 🎨 Badge Component Patterns

### Priority Badges
```tsx
<Badge className={`
  text-xs px-2 py-0 h-5
  ${priority === 'high' 
    ? 'bg-red-500/20 text-red-400 border-red-500/30'
    : priority === 'medium'
    ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
    : 'bg-green-500/20 text-green-400 border-green-500/30'
  }
`}>
  {priority}
</Badge>
```

### Status Badges
```tsx
<Badge 
  variant="secondary" 
  className="text-xs px-2 py-0 h-5"
>
  {status}
</Badge>
```

---

## 🎬 Scroll Areas

### Standard Scroll
```tsx
import { ScrollArea } from "./ui/scroll-area";

<ScrollArea className="flex-1">
  {/* Content */}
</ScrollArea>
```

Use for:
- Sidebars with long lists
- Chat message areas
- Notification/suggestion panels

---

## 🔄 State Management Patterns

### Selection State
```tsx
const [selected, setSelected] = useState<string>('1');

// In render
className={selected === item.id ? 'selected-styles' : 'default-styles'}
```

### Toggle State
```tsx
const [isActive, setIsActive] = useState(true);

onClick={() => setIsActive(!isActive)}
```

---

## 📋 Best Practices Checklist

### Visual Hierarchy
- [ ] Use opacity variations (`/10`, `/20`, `/30`) for depth
- [ ] Larger border radius = more important component
- [ ] Gradient buttons for primary actions only
- [ ] Muted text for secondary information

### Performance
- [ ] Use Motion for animations (not CSS @keyframes for complex)
- [ ] Limit animated background orbs to 2-3
- [ ] Use `backdrop-blur-xl` or `backdrop-blur-2xl` (not higher)

### Consistency
- [ ] All borders use `/50` opacity: `border-border/50`
- [ ] All cards have rounded corners (`rounded-xl` or `rounded-2xl`)
- [ ] All transitions are 200-300ms
- [ ] All hover states are clearly visible

### Spacing
- [ ] Never use arbitrary values (stick to Tailwind scale)
- [ ] Consistent padding within component types
- [ ] Use `space-y-*` for vertical lists
- [ ] Use `gap-*` for flex/grid layouts

### Accessibility
- [ ] All interactive elements have hover states
- [ ] Sufficient color contrast (avoid pure black on dark backgrounds)
- [ ] Focus states on inputs: `focus:border-cyan-500/50 focus:ring-cyan-500/20`
- [ ] Buttons have clear visual feedback

---

## 🎨 Quick Reference: Color Pairings

```tsx
// Cyan theme (Primary)
bg-gradient-to-br from-cyan-500/20 to-blue-500/20
border-cyan-500/30
text-cyan-400

// Purple theme (AI/Special)
bg-gradient-to-br from-purple-500/20 to-pink-500/20
border-purple-500/30
text-purple-400

// Green theme (Success)
bg-gradient-to-br from-green-500/20 to-emerald-500/20
border-green-500/30
text-green-400

// Orange theme (Warning)
bg-gradient-to-br from-orange-500/20 to-red-500/20
border-orange-500/30
text-orange-400
```

---

## 🚀 Implementation Workflow

1. **Start with layout**: Create the three-column structure
2. **Add glassmorphism**: Apply backdrop-blur and transparent backgrounds
3. **Style components**: Use gradient accents for important elements
4. **Add interactions**: Hover states and active states
5. **Animate entrances**: Motion fade-ins with stagger
6. **Polish details**: Borders, shadows, and spacing
7. **Test responsiveness**: Ensure mobile usability

---

## 📦 Required Packages

```json
{
  "dependencies": {
    "motion/react": "Motion for animations",
    "lucide-react": "Icons",
    "@radix-ui/*": "UI primitives (via Shadcn)"
  }
}
```

Import Motion:
```tsx
import { motion } from "motion/react";
```

---

## 🎯 Summary

**Core Principles:**
1. **Dark + Glass**: Dark gradients with glassmorphism
2. **Cyan/Purple Accents**: Gradient highlights on interactive elements
3. **Generous Spacing**: Don't clutter—give components room to breathe
4. **Smooth Animations**: Fade-ins, slides, and pulses for life
5. **Consistent Opacity**: `/20`, `/30`, `/50` for layering
6. **No Typography Classes**: Let defaults handle font sizing

**Visual Formula:**
```
Dark gradient background
+ Glassmorphism panels (backdrop-blur)
+ Gradient accent colors (cyan/purple)
+ Smooth animations (Motion)
+ Generous spacing (p-6, space-y-4)
= BrainSync UI
```

---

*Last updated: October 2025*
*Version: 1.0*
