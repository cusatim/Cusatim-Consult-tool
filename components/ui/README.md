# UI Components Library

## Overview
Reusable UI building blocks built with **Radix UI** primitives and **Tailwind CSS**. These components provide consistent design patterns and accessibility features across the application.

## Component Categories

### **Form Components**
- `button.tsx` - Primary/secondary/ghost button variants
- `input.tsx` - Text input with validation states
- `textarea.tsx` - Multi-line text input
- `select.tsx` - Dropdown selection component
- `checkbox.tsx` - Toggle checkbox with labels
- `radio-group.tsx` - Single-selection radio buttons
- `switch.tsx` - Toggle switch component

### **Layout Components**
- `card.tsx` - Content containers with headers/footers
- `dialog.tsx` - Modal overlays and popups
- `sheet.tsx` - Slide-out panels and drawers
- `tabs.tsx` - Tabbed content navigation
- `accordion.tsx` - Expandable content sections
- `separator.tsx` - Visual dividers and spacers

### **Feedback Components**
- `alert.tsx` - Success/warning/error notifications
- `toast.tsx` - Temporary notification messages
- `progress.tsx` - Loading bars and completion indicators
- `skeleton.tsx` - Loading placeholders
- `spinner.tsx` - Loading indicators

### **Navigation Components**
- `breadcrumb.tsx` - Page hierarchy navigation
- `dropdown-menu.tsx` - Context menus and actions
- `navigation-menu.tsx` - Main navigation components

## Design Principles

### **Accessibility First**
- All components use Radix UI primitives for ARIA compliance
- Keyboard navigation support built-in
- Screen reader compatibility tested
- Focus management handled automatically

### **Consistent Styling**
- Tailwind CSS utility classes for styling
- CSS variables for theme customization
- Dark/light mode support ready
- Consistent spacing and typography scale

### **Developer Experience**
- TypeScript interfaces for all prop types
- JSDoc documentation for usage examples
- Sensible defaults for common use cases
- Composable design patterns

## Usage Examples

### Button Component
```tsx
import { Button } from '@/components/ui/button'

// Basic usage
<Button>Click me</Button>

// With variants
<Button variant="secondary" size="lg">
  Secondary Button
</Button>

// With loading state
<Button loading disabled>
  Processing...
</Button>
```

### Form Integration
```tsx
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

<form>
  <div className="space-y-2">
    <Label htmlFor="email">Email</Label>
    <Input 
      id="email" 
      type="email" 
      placeholder="Enter your email"
      required 
    />
  </div>
  <Button type="submit">Submit</Button>
</form>
```

### Card Layout
```tsx
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

<Card>
  <CardHeader>
    <CardTitle>Dashboard Stats</CardTitle>
  </CardHeader>
  <CardContent>
    <p>Your content here</p>
  </CardContent>
</Card>
```

## Customization

### Theme Variables
Located in `globals.css`:
```css
:root {
  --primary: 222.2 84% 4.9%;
  --secondary: 210 40% 98%;
  --accent: 210 40% 96%;
  /* ... */
}
```

### Component Variants
Most components use `class-variance-authority` for variant management:
```tsx
// Example button variants
const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
      },
    },
  }
)
```

## Best Practices

### **Component Composition**
- Use compound components for complex UI patterns
- Favor composition over configuration
- Keep components focused on single responsibilities

### **Prop Patterns**
- Use discriminated unions for variant props
- Provide sensible defaults
- Forward refs for proper DOM integration

### **Styling Guidelines**
- Use Tailwind utility classes, avoid custom CSS
- Leverage CSS variables for theme consistency
- Follow the established spacing scale (4px grid)

## Adding New Components

1. **Create component file** in `/components/ui/`
2. **Use Radix UI primitive** if available
3. **Add TypeScript interface** for props
4. **Include JSDoc documentation**
5. **Export from index.ts**
6. **Add usage examples** to this README

### Template Structure
```tsx
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const componentVariants = cva(
  "base-styles",
  {
    variants: {
      variant: {
        default: "default-styles",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

interface ComponentProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof componentVariants> {}

const Component = React.forwardRef<HTMLDivElement, ComponentProps>(
  ({ className, variant, ...props }, ref) => {
    return (
      <div
        className={cn(componentVariants({ variant, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Component.displayName = "Component"

export { Component }
```

## Testing Components

- **Visual Testing**: Storybook stories for all variants
- **Accessibility Testing**: Screen reader and keyboard navigation
- **Unit Testing**: Jest tests for component logic
- **Integration Testing**: React Testing Library for user interactions

## Dependencies

- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling framework
- **Class Variance Authority**: Type-safe variant management
- **Lucide React**: Icon library for consistent iconography