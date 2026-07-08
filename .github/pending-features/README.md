# FoundIt - Pending Features

This directory contains detailed documentation for upcoming features planned for the FoundIt application.

---

## Feature Overview

| #   | Feature                        | Priority | Effort   | Status   | Dependencies             |
| --- | ------------------------------ | -------- | -------- | -------- | ------------------------ |
| 01  | [Responsiveness](#01)          | High     | 3-4 days | Pending  | None                     |
| 02  | [Landing Page UI](#02)         | Med-High | 2-3 days | Pending  | 01-responsiveness        |
| 03  | [Change Delivery Partner](#03) | **HIGH** | 3-5 days | Pending  | None (BLOCKING)          |
| 04  | [Notifications Toggle](#04)    | Medium   | 1 day    | Pending  | None                     |
| 05  | [WebSockets (Socket.io)](#05)  | High     | 5-7 days | Pending  | 04-notifications-toggle  |
| 06  | [Return Status in Chat](#06)   | Medium   | 1-2 days | Pending  | 05-websockets (optional) |
| 07  | [Better Error Handling](#07)   | High     | 3-4 days | Pending  | None                     |
| 08  | [Loading States & Toasts](#08) | Med-High | 2-3 days | Pending  | 07-error-handling (rec)  |
| 09  | Dynamic Billing                | TBD      | TBD      | Deferred | -                        |

---

## <a name="01"></a>01. Responsiveness

**File**: [01-responsiveness.md](./01-responsiveness.md)

### Summary

Add comprehensive responsive design across the entire application for all device sizes and orientations.

### Target Breakpoints

- **Mobile Portrait**: 0-639px (base styles)
- **Mobile Landscape**: 640px-767px (`sm:`)
- **Tablet**: 768px-1023px (`md:`)
- **Normal Screen**: 1024px-1535px (`lg:`)
- **Large Screen**: 1536px+ (`2xl:`)

### Key Areas

- Landing page layout
- Dashboard pages (QR management, addresses)
- Chat interface (split view → full screen)
- Navigation (hamburger menu on mobile)
- Forms and modals

### Implementation Phases

1. Layout containers (1 day)
2. Navigation & core UI (1 day)
3. Dashboard pages (1 day)
4. Chat & finder flows (1 day)

---

## <a name="02"></a>02. Landing Page UI

**File**: [02-landing-page-ui.md](./02-landing-page-ui.md)

### Summary

Complete redesign of the landing page from placeholder lorem ipsum text to a professional marketing page with multiple sections.

### Planned Sections

1. **Hero Section** - Value proposition, CTA buttons, hero image
2. **How It Works** - 3-step process explanation
3. **Features** - 6-8 feature cards highlighting key benefits
4. **Testimonials** - User reviews and social proof
5. **Stats** - Platform metrics (QR codes generated, success rate, etc.)
6. **Use Cases** - Different user personas (students, professionals, travelers)
7. **Final CTA** - Conversion-focused call to action
8. **Footer** - Links, legal, contact info

### Design System

- Typography hierarchy
- Color usage (primary, chart-2, muted)
- Spacing (py-16 to py-24)
- Animations (Motion/Framer Motion)

### Implementation Phases

1. Structure & hero (0.5 day)
2. Core sections (1 day)
3. Social proof (0.5 day)
4. Polish & footer (1 day)

---

## <a name="03"></a>03. Change Delivery Partner

**File**: [03-change-delivery-partner.md](./03-change-delivery-partner.md)

### Summary

⚠️ **CRITICAL BLOCKER**: Migrate from Shiprocket to a delivery provider that supports dynamic pickup addresses for customer-to-customer delivery.

### Problem

Shiprocket Hyperlocal API requires pre-registered pickup locations and doesn't support dynamic coordinates. Our use case needs dynamic pickup addresses (finder's location varies per return).

### Candidate Providers

| Provider   | Dynamic Pickup | API Quality | Coverage | Status             |
| ---------- | -------------- | ----------- | -------- | ------------------ |
| **Borzo**  | ✅ Confirmed   | ⭐⭐⭐⭐    | ⭐⭐⭐   | High potential     |
| **Dunzo**  | ⚠️ Likely      | ⭐⭐⭐      | ⭐⭐⭐⭐ | Needs API check    |
| **Porter** | ⚠️ Likely      | ⭐⭐        | ⭐⭐⭐   | Needs verification |

### Implementation Phases

1. Research & selection (Day 1-2)
2. Service layer refactoring (Day 3)
3. Provider implementation (Day 4)
4. Database & env updates (Day 4-5)
5. Testing (Day 5)

### Related Documents

- [Shiprocket Limitation Details](../mustChange/shiprocket-dynamic-pickup-limitation.md)

---

## <a name="04"></a>04. Notifications Toggle

**File**: [04-notifications-toggle.md](./04-notifications-toggle.md)

### Summary

Make the notifications button in navbar functional - toggle to turn notifications on/off globally.

### Features

- Toggle switch in navbar
- Persist preferences in database
- Real-time toggle without page refresh
- Optimistic UI updates
- Toast feedback

### Database Changes

Add to Users table:

```typescript
notificationsEnabled: boolean (default: true)
notificationPreferences: jsonb (for granular controls)
```

### Implementation Phases

1. Database setup (2 hours)
2. Backend logic (2 hours)
3. Component enhancement (2 hours)
4. Integration (1 hour)
5. Testing & polish (1 hour)

### Future Enhancements

- Granular controls (email, push, SMS)
- Event-specific toggles (chat, delivery updates, system alerts)
- Quiet hours scheduling
- Dedicated settings page

---

## <a name="05"></a>05. WebSockets Real-Time (Socket.io)

**File**: [05-websockets-realtime.md](./05-websockets-realtime.md)

### Summary

Implement real-time bidirectional communication for chat messages, delivery updates, and notifications. Must work across multiple tabs and devices.

### Real-Time Features

- ✅ Chat messages (instant delivery)
- ✅ Delivery status updates (live tracking)
- ✅ Notification alerts (real-time push)
- ✅ Cross-tab synchronization
- ✅ Cross-device synchronization

### Architecture

- **Server**: Socket.io with custom Next.js server
- **Authentication**: Clerk JWT verification
- **Rooms**: Per-user and per-chat channels
- **Scaling**: Redis adapter for multi-server (production)

### Implementation Phases

1. Infrastructure setup (Day 1-2)
2. Chat real-time (Day 3-4)
3. Delivery updates (Day 5)
4. Notifications (Day 6)
5. Testing & optimization (Day 7)

### Custom Server Required

Socket.io works best with a custom HTTP server:

```bash
# Development
npm run dev  # Uses server.ts with Socket.io

# Production
npm run build && npm run start
```

---

## <a name="06"></a>06. Return Status in Chat

**File**: [06-return-status-in-chat.md](./06-return-status-in-chat.md)

### Summary

Automatically display delivery tracking events as system messages in chat. Show large-scale events only (picked up, in transit, delivered) - not every minor status change.

### Key Events

- ✅ Order created
- ✅ Picked up from finder
- ✅ In transit
- ✅ Out for delivery
- ✅ Delivered
- ✅ Delivery failed
- ❌ Minor updates (sorting facility, vehicle change, etc.)

### Technical Flow

```
Delivery webhook → Update Returns table → Check if "large-scale event"
→ Create system message → Emit via Socket.io → Display in chat
```

### Implementation

- Webhook handler creates system messages
- Status message config defines which events to show
- DeliveryStatusMessage component renders status updates
- Integration with ChatMessages component

### Implementation Phases

1. Configuration (2 hours)
2. Webhook integration (2 hours)
3. UI components (2 hours)
4. Testing (2 hours)

---

## <a name="07"></a>07. Better Error Handling

**File**: [07-error-handling.md](./07-error-handling.md)

### Summary

Implement a comprehensive error handling system to provide better user experience, easier debugging, and consistent error responses across the application.

### Current Problems

- Inconsistent error messages
- Poor error logging
- No error recovery strategies
- Hard to debug production issues

### Architecture

**Error Classification**:
- User errors (validation, auth, not found)
- Server errors (database, external API, internal)
- Network errors (timeout, connectivity)
- Business logic errors

**Components**:
- Custom error classes (`ValidationError`, `DatabaseError`, `ExternalAPIError`)
- Centralized `ErrorHandler` utility
- Logging system with severity levels
- Error boundaries for React components
- Global error pages (404, 500)
- Retry mechanisms for transient failures

### Key Features

- ✅ Typed error classes with metadata
- ✅ User-friendly error messages
- ✅ Developer-friendly logging
- ✅ Automatic retry for retryable errors
- ✅ Error tracking integration (Sentry)
- ✅ Error boundaries prevent crashes
- ✅ Consistent error responses from server actions

### Implementation Phases

1. Core error infrastructure (Day 1)
2. Server actions integration (Day 2)
3. Client-side error boundaries (Day 3)
4. External API error handling (Day 4)

---

## <a name="08"></a>08. Loading States & API Error Toasts

**File**: [08-loading-states-toasts.md](./08-loading-states-toasts.md)

### Summary

Implement consistent loading states and error feedback throughout the application using toast notifications and loading indicators.

### Current Problems

- Inconsistent loading states
- Silent failures
- Users don't know when operations are in progress
- No visual feedback for errors

### Loading State Types

| Type               | Use Case                  | Component           |
| ------------------ | ------------------------- | ------------------- |
| Button Loading     | Form submissions          | Spinner + text      |
| Skeleton Screens   | Data fetching             | Gray placeholders   |
| Spinner Overlays   | Full-screen operations    | Loading overlay     |
| Progress Bars      | Multi-step processes      | Progress indicator  |
| Suspense Fallbacks | Server component loading  | Streaming UI        |

### Toast System

- **Success toasts** - Confirm actions (green, 4s)
- **Error toasts** - Show failures with retry (red, 6s)
- **Loading toasts** - Show in-progress (dismissible)
- **Promise toasts** - Handle async operations
- **Warning/Info toasts** - Additional feedback

### Components

- Enhanced `Button` with loading prop
- `Skeleton` components (card, table, text)
- `LoadingOverlay` with optional message
- `ProgressWithLabel` and `StepProgress`
- `EmptyState` and `ErrorState` components
- Toast utility wrappers

### Implementation Phases

1. Core components (Day 1)
2. Global integration (Day 2)
3. Feature-specific integration (Day 2-3)
4. Polish & testing (Day 3)

---

## 09. Dynamic Billing

**Status**: Deferred  
**Reason**: User requested to "leave this one"

_To be defined when prioritized_

---

## Implementation Priority

### Immediate/Critical

1. **03. Change Delivery Partner** - BLOCKING core functionality
   - Must be completed before production launch
   - Current Shiprocket implementation doesn't work for our use case

### High Priority

2. **01. Responsiveness** - Important for user experience
   - Should be done early to avoid fixing issues later
   - Affects all pages
3. **05. WebSockets** - Core feature enhancement
   - Significantly improves UX
   - Foundation for real-time features

### Medium Priority

4. **07. Better Error Handling** - Code quality & UX
   - Improves debugging and user experience
   - Recommended before other features
5. **08. Loading States & Toasts** - UX polish
   - Significantly improves user feedback
   - Should be done with error handling
6. **02. Landing Page UI** - Marketing/growth
   - Important for conversions but not blocking
   - Can be done in parallel with other features
7. **04. Notifications Toggle** - User preference
   - Quick win, improves UX
   - Can be implemented independently
8. **06. Return Status in Chat** - UX enhancement
   - Nice to have, improves transparency
   - Depends on delivery partner integration

---

## Suggested Implementation Order

### Sprint 1 (Week 1)

- **Day 1-2**: Research delivery partners (03)
- **Day 3-5**: Implement delivery partner migration (03)

### Sprint 2 (Week 2)
4**: Better error handling (07)
- **Day 5**: Loading states & toasts (08) _(start)_

### Sprint 4 (Week 4)

- **Day 1-2**: Loading states & toasts (08) _(complete)_
- **Day 3-5**: WebSockets implementation (05) _(start)_

### Sprint 5 (Week 5)

- **Day 1-2**: WebSockets implementation (05) _(complete)_
- **Day 3-5**: Landing page UI (02)

### Sprint 6 (Week 6)

- **Day 1-2**: Return status in chat (06)
- **Day 3-5**: Buffer for testing & polish
- **Day 1-5**: WebSockets implementation (05)

### Sprint 4 (Week 4)

- **Day 1-3**: Landing page UI (02)
- **Day 4-5**: Return status in chat (06)

---

## Testing Strategy

### Per Feature

Each feature document includes:

- Unit test checklist
- Integration test scenarios
- Manual testing procedures
- Edge case handling

### Cross-Feature Testing

After implementation:

- [ ] Responsive design + Landing page UI
- [ ] WebSockets + Return status in chat
- [ ] WebSockets + Notifications toggle
- [ ] All features work together seamlessly

---

## Documentation Maintenance

### When to Update

- Feature status changes (Pending → In Progress → Completed)
- Dependencies discovered
- Effort estimates adjusted
- Implementation details finalized

### Version Control

Track major changes to feature specs:

```
v1.0 - Initial specification (Feb 13, 2026)
v1.1 - Updated after delivery partner research
v1.2 - Adjusted timeline after complexity review
```

---

## Questions & Decisions

### Open Questions

1. **Delivery Partner**: Which provider to select? (Requires API testing)
2. **Custom Server**: Deploy Socket.io separately or use custom Next.js server?
3. **Landing Page**: Need professional designs or build in-house?

### Decisions Made

- ✅ Use Socket.io for WebSockets (not native WebSocket API)
- ✅ Store notification preferences in Users table (not separate table)
- ✅ Show only large-scale delivery events in chat (not all updates)
- ✅ Defer dynamic billing feature

---

**Document Owner**: Development Team  
**Created**: February 13, 2026  
**Last Updated**: February 13, 2026
