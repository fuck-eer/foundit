# Responsive Design Implementation

**Status**: Pending  
**Priority**: High  
**Estimated Effort**: 3-4 days

---

## 1. Overview

Add comprehensive responsive design across the entire application to ensure optimal user experience on all device sizes and orientations.

---

## 2. Target Breakpoints

Implement responsive styles for the following breakpoints:

| Breakpoint       | Range         | Tailwind Class | Notes                          |
| ---------------- | ------------- | -------------- | ------------------------------ |
| Large Screen     | 1536px+       | `2xl:`         | Desktop monitors, wide screens |
| Normal Screen    | 1024px-1535px | `lg:`          | Standard desktops, laptops     |
| Tablet           | 768px-1023px  | `md:`          | iPad, tablets                  |
| Mobile Landscape | 640px-767px   | `sm:`          | Phones in landscape mode       |
| Mobile (Default) | 0-639px       | (base styles)  | Phones in portrait mode        |

---

## 3. Pages/Components Requiring Responsive Work

### 3.1 Landing Page (`app/(landing)/page.tsx`)

- [ ] Hero section layout
- [ ] Feature cards grid
- [ ] Testimonials section
- [ ] CTA buttons sizing
- [ ] Navigation menu (mobile hamburger)

### 3.2 Dashboard Pages

#### Dashboard Home (`app/dashboard/page.tsx`)

- [ ] QR code grid/list view
- [ ] Stats cards layout
- [ ] Action buttons

#### QR Management (`app/dashboard/qr/page.tsx`)

- [ ] QR generation form
- [ ] QR code table/cards
- [ ] Edit/delete actions
- [ ] QR code preview modal

#### Address Management (`app/dashboard/address/page.tsx`)

- [ ] Address cards/list layout
- [ ] Add address form
- [ ] Edit address modal
- [ ] Map picker (if applicable)

### 3.3 Chat Interface

#### Chat List (`app/chats/page.tsx`)

- [ ] Chat sessions list
- [ ] Split-screen on desktop, full-screen on mobile
- [ ] Search/filter bar

#### Chat Session (`app/chats/[chatId]/page.tsx`)

- [ ] Message bubbles width
- [ ] Chat options buttons layout
- [ ] Address selection cards
- [ ] System messages formatting

### 3.4 Finder Flow

#### QR Scan (`app/(landing)/found/qr/[qrCode]/page.tsx`)

- [ ] Token creation form
- [ ] Info display
- [ ] Action buttons

#### Token Verification (`app/(landing)/found/token/[tokenId]/page.tsx`)

- [ ] Verification status
- [ ] Next steps instructions

### 3.5 Global Components

#### Navigation (`components/molecules/NavBar.tsx`)

- [ ] Desktop horizontal nav
- [ ] Mobile hamburger menu
- [ ] Logo sizing
- [ ] User menu dropdown positioning

#### Settings Sidebar (`components/molecules/SettingsSideBar.tsx`)

- [ ] Drawer on mobile
- [ ] Fixed sidebar on desktop

#### Modals (`components/ui/Modal.tsx`)

- [ ] Full-screen on mobile
- [ ] Centered dialog on desktop
- [ ] Proper padding/spacing

---

## 4. Implementation Strategy

### Phase 1: Layout Containers (Day 1)

1. Audit `PageLayout.tsx` for responsive widths
2. Update max-width constraints:
   - Mobile: `min-w-full px-4`
   - Tablet: `min-w-[90%]`
   - Desktop: `max-w-[86rem]`
3. Ensure proper container usage across all pages

### Phase 2: Navigation & Core UI (Day 2)

1. Implement mobile navigation
   - Hamburger menu icon (use Solar Icons)
   - Slide-in drawer (shadcn Sheet component)
   - Close on route change
2. Responsive NavBar
   - Show/hide elements based on breakpoint
   - User menu positioning
3. Settings sidebar
   - Convert to drawer on mobile/tablet

### Phase 3: Dashboard Pages (Day 3)

1. QR Management
   - Grid → List on mobile
   - Table → Cards on tablet
   - Touch-friendly action buttons
2. Address Management
   - Stack cards on mobile
   - Grid layout on desktop
   - Map full-width on mobile
3. Dashboard stats
   - Stack on mobile
   - 2-column on tablet
   - 3-4 column on desktop

### Phase 4: Chat & Finder Flows (Day 4)

1. Chat interface
   - Full-screen on mobile
   - Split view on desktop (list + active chat)
   - Message bubble widths
   - Option buttons wrapping/stacking
2. Finder flows
   - Forms full-width on mobile
   - Centered with max-width on desktop
   - Button sizing
3. Modal dialogs
   - Full-screen on mobile
   - Centered with max-width on desktop

---

## 5. Technical Implementation

### 5.1 Tailwind Configuration

Ensure Tailwind config has proper breakpoints (already configured):

```typescript
// tailwind.config.ts
theme: {
  screens: {
    'sm': '640px',   // Mobile landscape
    'md': '768px',   // Tablet
    'lg': '1024px',  // Normal screen
    'xl': '1280px',  // Large screen
    '2xl': '1536px', // Extra large screen
  }
}
```

### 5.2 Common Patterns

#### Container Padding

```tsx
<div className='px-4 sm:px-6 md:px-8 lg:px-12'>{/* Content */}</div>
```

#### Grid Layouts

```tsx
<div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
	{/* Items */}
</div>
```

#### Flex Direction

```tsx
<div className='flex flex-col md:flex-row gap-4'>{/* Items */}</div>
```

#### Typography Scaling

```tsx
<h1 className='text-2xl sm:text-3xl lg:text-4xl xl:text-5xl'>Heading</h1>
```

#### Touch Targets

Ensure minimum 44x44px touch targets on mobile:

```tsx
<Button className='min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-auto'>
	Action
</Button>
```

---

## 6. Testing Checklist

### Device Testing

- [ ] iPhone SE (375x667)
- [ ] iPhone 14 (390x844)
- [ ] iPhone 14 Pro Max (430x932)
- [ ] iPad (768x1024)
- [ ] iPad Pro (1024x1366)
- [ ] Desktop 1920x1080
- [ ] Desktop 2560x1440

### Orientation Testing

- [ ] All pages work in portrait
- [ ] All pages work in landscape
- [ ] No horizontal scroll on any breakpoint
- [ ] Touch targets adequate on mobile

### Browser Testing

- [ ] Chrome (desktop & mobile)
- [ ] Safari (desktop & mobile)
- [ ] Firefox (desktop)
- [ ] Edge (desktop)

---

## 7. Accessibility Considerations

- [ ] Touch targets meet minimum size requirements
- [ ] No content hidden behind fixed elements
- [ ] Proper focus states visible on all breakpoints
- [ ] Keyboard navigation works on all layouts
- [ ] Screen reader announcements for mobile menu toggles

---

## 8. Files to Modify

### Global Layouts

- [ ] `src/app/layout.tsx`
- [ ] `src/components/atoms/PageLayout.tsx`

### Navigation

- [ ] `src/components/molecules/NavBar.tsx`
- [ ] `src/components/molecules/SettingsSideBar.tsx`
- [ ] `src/components/molecules/SettingsPane.tsx`

### Dashboard Pages

- [ ] `src/app/dashboard/page.tsx`
- [ ] `src/app/dashboard/qr/page.tsx` (and nested pages)
- [ ] `src/app/dashboard/address/page.tsx`

### Chat Pages

- [ ] `src/app/chats/layout.tsx`
- [ ] `src/app/chats/page.tsx`
- [ ] `src/app/chats/[chatId]/page.tsx`
- [ ] Chat components in `src/features/chatSessions/components/`

### Finder Flow Pages

- [ ] `src/app/(landing)/found/qr/[qrCode]/page.tsx`
- [ ] `src/app/(landing)/found/token/[tokenId]/page.tsx`

### UI Components

- [ ] `src/components/ui/Modal.tsx`
- [ ] `src/components/ui/dialog.tsx` (if needed)
- [ ] Form components in features

---

## 9. Performance Considerations

- [ ] Lazy load components not immediately visible
- [ ] Optimize images with `next/image` (responsive srcSet)
- [ ] Avoid layout shifts (CLS) during responsive transitions
- [ ] Test performance on low-end mobile devices

---

## 10. Success Criteria

- ✅ Zero horizontal scroll on any breakpoint
- ✅ All interactive elements easily tappable on mobile (44x44px minimum)
- ✅ Content readable without zooming on all devices
- ✅ Navigation accessible on all breakpoints
- ✅ Forms usable on mobile without keyboard obscuring fields
- ✅ No visual regressions on desktop
- ✅ Lighthouse mobile usability score > 90

---

**Document Owner**: Development Team  
**Created**: February 13, 2026  
**Status**: Ready for Implementation
