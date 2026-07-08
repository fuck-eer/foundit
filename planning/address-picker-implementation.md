# Address Picker Implementation Plan

## Overview

Implement a Zomato-like address picker with Google Maps integration, featuring map-based location selection, GPS support, Places autocomplete, and a reusable modal component.

---

## Tech Stack

- **Google Maps JavaScript API** - Map display & interaction
- **Google Places API** - Address autocomplete search
- **Google Geocoding API** - Reverse geocoding (lat/lng → address)
- **@react-google-maps/api** - React wrapper for Google Maps
- **react-hook-form + zod** - Form handling & validation

---

## Database Schema Changes

### Update `AddressTable` in `src/drizzle/schema/Addresses.ts`

Add the following new columns:

```typescript
latitude: doublePrecision(),          // GPS latitude
longitude: doublePrecision(),         // GPS longitude
formattedAddress: text(),             // Full formatted address from Google
placeId: text(),                      // Google Place ID for reference
deletedAt: timestamp({ withTimezone: true }), // Soft delete timestamp (null = active)
```

### Migration Required

After schema update, run:

```bash
npm run db:generate
npm run db:migrate
```

---

## Environment Variables

### Add to `src/data/env/client.ts`

```typescript
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z.string().min(1),
```

### Add to `.env.local`

```
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

---

## File Structure

```
src/features/address/
├── actions/
│   ├── addAddress.ts           # Server action: create address
│   ├── updateAddress.ts        # Server action: update address
│   ├── deleteAddress.ts        # Server action: delete address
│   └── setDefaultAddress.ts    # Server action: set default (unset others)
├── components/
│   ├── AddressModal.tsx        # Main modal component (reusable)
│   ├── AddressForm.tsx         # Form with all address fields
│   ├── AddressMap.tsx          # Google Map with draggable marker
│   ├── AddressSearch.tsx       # Google Places autocomplete input
│   ├── CurrentLocationButton.tsx # "Use my location" button
│   ├── AddressCard.tsx         # Display card for saved address
│   ├── AddressList.tsx         # List of saved addresses
│   └── DeleteAddressDialog.tsx # Confirmation dialog for deletion
├── db/
│   ├── addresses.ts            # CRUD operations (existing, update needed)
│   └── cache.ts                # Cache tags (existing)
├── schemas/
│   └── addressSchema.ts        # Zod validation schema
├── hooks/
│   ├── useAddressModal.ts      # Modal state management hook
│   └── useGoogleMaps.ts        # Google Maps utilities hook
└── types/
    └── address.ts              # TypeScript types/interfaces
```

---

## Component Specifications

### 1. `AddressModal.tsx` (Main Reusable Modal)

**Props:**

```typescript
interface AddressModalProps {
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	mode: "create" | "edit";
	existingAddress?: Address; // For edit mode
	onSuccess?: (address: Address) => void; // Callback after save
	// For chat flow integration
	chatSessionId?: string; // If provided, select address after save
}
```

**Layout (Desktop - md and above):**

```
┌─────────────────────────────────────────────────────────┐
│  Add New Address                                    [X] │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────────────┐  ┌───────────────────────────┐ │
│  │                     │  │ 🔍 Search for address...  │ │
│  │                     │  ├───────────────────────────┤ │
│  │                     │  │ 📍 Use Current Location   │ │
│  │      Google Map     │  ├───────────────────────────┤ │
│  │   (Draggable Pin)   │  │ Label: [Home/Work/Custom] │ │
│  │                     │  │ Address Line 1: [_______] │ │
│  │                     │  │ Address Line 2: [_______] │ │
│  │                     │  │ City: [____] State: [___] │ │
│  │                     │  │ Postal Code: [___]        │ │
│  │                     │  │ Country: [____________]   │ │
│  │                     │  │ ☐ Set as default address  │ │
│  └─────────────────────┘  └───────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│                              [Cancel]  [Save Address]   │
│  (Edit mode: [Delete Address])                          │
└─────────────────────────────────────────────────────────┘
```

**Layout (Mobile - below md):**

```
┌─────────────────────────────┐
│  Add New Address        [X] │
├─────────────────────────────┤
│  ┌─────────────────────────┐│
│  │                         ││
│  │      Google Map         ││
│  │   (Draggable Pin)       ││
│  │                         ││
│  └─────────────────────────┘│
│  ┌─────────────────────────┐│
│  │ 🔍 Search for address.. ││
│  ├─────────────────────────┤│
│  │ 📍 Use Current Location ││
│  ├─────────────────────────┤│
│  │ Label: [______________] ││
│  │ Address Line 1: [_____] ││
│  │ Address Line 2: [_____] ││
│  │ City: [___] State: [__] ││
│  │ Postal Code: [________] ││
│  │ Country: [____________] ││
│  │ ☐ Set as default        ││
│  └─────────────────────────┘│
├─────────────────────────────┤
│    [Cancel] [Save Address]  │
└─────────────────────────────┘
```

### 2. `AddressMap.tsx`

**Features:**

- Display Google Map with a draggable marker
- Center on user's current location (if permitted) or default location
- On marker drag end → reverse geocode to get address → update form
- On form address change → update marker position
- Zoom controls

**Props:**

```typescript
interface AddressMapProps {
	latitude?: number;
	longitude?: number;
	onLocationChange: (lat: number, lng: number) => void;
	className?: string;
}
```

### 3. `AddressSearch.tsx`

**Features:**

- Google Places Autocomplete input
- Debounced search (300ms)
- Display suggestions dropdown
- On select → get place details → update form & map

**Props:**

```typescript
interface AddressSearchProps {
	onPlaceSelect: (place: google.maps.places.PlaceResult) => void;
	placeholder?: string;
}
```

### 4. `CurrentLocationButton.tsx`

**Features:**

- Request browser geolocation
- Show loading state while getting location
- Handle permission denied gracefully
- On success → reverse geocode → update form & map

**Props:**

```typescript
interface CurrentLocationButtonProps {
	onLocationFound: (lat: number, lng: number, address: ParsedAddress) => void;
	disabled?: boolean;
}
```

### 5. `AddressForm.tsx`

**Features:**

- react-hook-form with zod validation
- Fields: label (with presets: Home, Work, Other + custom), addressLine1, addressLine2, city, state, postalCode, country
- "Set as default" checkbox
- All fields editable (user can adjust after map selection)

### 6. `AddressCard.tsx`

**Features:**

- Display saved address in a card format
- Show label, full address, default badge
- Click to edit (opens modal)
- Actions: Edit, Delete, Set as Default

**Props:**

```typescript
interface AddressCardProps {
	address: Address;
	onEdit: () => void;
	onDelete: () => void;
	onSetDefault: () => void;
	isDefault: boolean;
}
```

### 7. `AddressList.tsx`

**Features:**

- List all saved addresses
- "Add New Address" button (disabled if 10 addresses reached)
- Show message if max limit reached

**Props:**

```typescript
interface AddressListProps {
	addresses: Address[];
	onAddNew: () => void;
	onSelectAddress?: (address: Address) => void; // For chat flow
	maxAddresses?: number; // Default: 10
}
```

### 8. `DeleteAddressDialog.tsx`

**Features:**

- Confirmation dialog using shadcn AlertDialog
- Warning message about deletion being permanent
- Cannot delete if it's the only address and is selected in active chat

---

## Server Actions

### 1. `addAddress.ts`

```typescript
// Validates user is authenticated
// Checks address count < 10
// If isDefault=true, unset other defaults first
// Inserts address
// Revalidates cache
// Returns new address
```

### 2. `updateAddress.ts`

```typescript
// Validates user owns this address
// If isDefault=true, unset other defaults first
// Updates address
// Revalidates cache
// Returns updated address
```

### 3. `deleteAddress.ts`

```typescript
// Validates user owns this address
// Check if address is used in active/pending returns
// Soft delete: Set deletedAt = now() instead of hard delete
// Revalidates cache
```

### 4. `setDefaultAddress.ts`

```typescript
// Validates user owns this address
// Unset all other defaults for this user
// Set this address as default
// Revalidates cache
```

---

## Zod Schema

### `src/features/address/schemas/addressSchema.ts`

```typescript
import { z } from "zod";

export const addressSchema = z.object({
	label: z.string().min(1, "Label is required").max(50),
	addressLine1: z.string().min(1, "Address line 1 is required").max(200),
	addressLine2: z.string().max(200).optional().nullable(),
	city: z.string().min(1, "City is required").max(100),
	state: z.string().min(1, "State is required").max(100),
	postalCode: z.string().min(1, "Postal code is required").max(20),
	country: z.string().min(1, "Country is required").max(100),
	latitude: z.number().min(-90).max(90).optional().nullable(),
	longitude: z.number().min(-180).max(180).optional().nullable(),
	formattedAddress: z.string().max(500).optional().nullable(),
	placeId: z.string().max(500).optional().nullable(),
	isDefault: z.boolean().default(false),
});

export type AddressFormData = z.infer<typeof addressSchema>;
```

---

## Integration Points

### 1. Dashboard Address Page (`/dashboard/address`)

```typescript
// src/app/dashboard/address/page.tsx
- Fetch user's addresses (with cache)
- Render AddressList component
- AddressModal for add/edit
- Max 10 addresses enforcement
```

### 2. Chat Flow (`AddressSelector.tsx`)

Update existing component to:

- Show list of saved addresses
- Add "Add New Address" button that opens AddressModal
- On successful address creation, auto-select the new address
- Pass `chatSessionId` to modal for auto-selection after save

### 3. Hook: `useAddressModal`

```typescript
// Manages modal state across the app
interface UseAddressModalReturn {
	isOpen: boolean;
	mode: "create" | "edit";
	address: Address | null;
	openCreate: () => void;
	openEdit: (address: Address) => void;
	close: () => void;
}
```

---

## Implementation Order

### Phase 1: Foundation (Day 1)

1. [ ] Update database schema (add new columns)
2. [ ] Run migration
3. [ ] Add Google Maps env variable
4. [ ] Install `@react-google-maps/api` package
5. [ ] Create Zod schema
6. [ ] Create TypeScript types

### Phase 2: Core Components (Day 2-3)

1. [ ] Create `useGoogleMaps` hook (load script, utilities)
2. [ ] Create `AddressMap` component
3. [ ] Create `AddressSearch` component (Places autocomplete)
4. [ ] Create `CurrentLocationButton` component
5. [ ] Create `AddressForm` component

### Phase 3: Modal & Integration (Day 3-4)

1. [ ] Create `AddressModal` component (combine all)
2. [ ] Create server actions (add, update, delete, setDefault)
3. [ ] Create `AddressCard` component
4. [ ] Create `AddressList` component
5. [ ] Create `DeleteAddressDialog` component

### Phase 4: Pages & Polish (Day 4-5)

1. [ ] Implement `/dashboard/address` page
2. [ ] Update `AddressSelector` in chat flow
3. [ ] Add "Add New Address" to chat flow
4. [ ] Test all flows
5. [ ] Mobile responsiveness testing
6. [ ] Error handling & edge cases

---

## Dependencies to Install

```bash
npm install @react-google-maps/api
```

---

## Google Maps API Setup Checklist

Ensure these APIs are enabled in Google Cloud Console:

- [x] Maps JavaScript API
- [x] Places API
- [x] Geocoding API

API Key restrictions (recommended):

- HTTP referrers: `localhost:*`, `your-production-domain.com/*`
- API restrictions: Only enable Maps JavaScript, Places, Geocoding

---

## Edge Cases to Handle

1. **Geolocation denied**: Show message, allow manual address entry
2. **Google Maps fails to load**: Fallback to manual-only form
3. **Max addresses reached**: Disable "Add New", show message (count only non-deleted addresses)
4. **Delete last address**: Allow it (no restrictions)
5. **Delete default address**: If deleted, no default remains (user must set new one)
6. **Network errors**: Show toast, allow retry
7. **Invalid coordinates**: Validate before saving
8. **Duplicate addresses**: Allow (user might have Home & Work at same building)
9. **Soft delete**: All queries must filter out `deletedAt IS NOT NULL` addresses

---

## Security Considerations

1. **Server-side validation**: All address operations validated on server
2. **User ownership**: Always verify `userId` matches address owner
3. **Rate limiting**: Consider adding for address operations (future)
4. **API key security**: Use HTTP referrer restrictions on Google API key

---

## Testing Checklist

- [ ] Add new address via dashboard
- [ ] Add new address via chat flow
- [ ] Edit existing address
- [ ] Delete address (with confirmation)
- [ ] Set default address
- [ ] Use current location
- [ ] Search address via autocomplete
- [ ] Drag map pin to new location
- [ ] Mobile layout (map on top, form below)
- [ ] Max 10 addresses limit
- [ ] Form validation errors
- [ ] Network error handling

---

## Notes

- The modal is designed to be fully reusable across dashboard and chat flows
- Chat flow integration passes `chatSessionId` for auto-selection after address creation
- Mobile layout switches from side-by-side to stacked at `md` breakpoint
- All Solar Icons should be used (as per project conventions)
