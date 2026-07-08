# Notifications Toggle Feature

**Status**: Pending  
**Priority**: Medium  
**Estimated Effort**: 1 day

---

## 1. Overview

Make the notifications button in the navbar functional. The button will allow users to toggle notifications on/off globally, controlling whether they receive push notifications, email notifications, or other notification types.

**Current State**: notificationSwitch component exists (`src/components/ui/notificationSwitch.tsx`) but is not fully functional.

**Target State**: Toggle controls user notification preferences stored in database and honored by notification system.

---

## 2. User Stories

### 2.1 As a User

- I want to toggle notifications on/off from the navbar
- I want my notification preferences to persist across sessions
- I want to see the current notification state at a glance
- I want the toggle to work immediately without page refresh

### 2.2 As a Finder

- I want to disable notifications if I'm done with a return process
- I want to re-enable notifications if I'm waiting for updates

### 2.3 As an Owner

- I want to temporarily disable notifications during busy times
- I want notifications back on when I'm available to respond

---

## 3. Technical Architecture

### 3.1 Database Schema Changes

Add notification preferences to Users table:

```typescript
// src/drizzle/schema/Users.ts

import { pgTable, text, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { id, createdAt, updatedAt } from "../schemaHelper";

export const UserTable = pgTable("users", {
	id,
	username: text().notNull(),
	clerkUserId: text().notNull().unique(),
	imageUrl: text(),
	email: text().notNull(),
	phoneNo: text(),
	deletedAt: timestamp({ withTimezone: true }),
	createdAt,
	updatedAt,

	// NEW FIELDS
	notificationsEnabled: boolean().default(true).notNull(),

	notificationPreferences: jsonb().$type<{
		email: boolean;
		push: boolean;
		sms: boolean;
		chatMessages: boolean;
		deliveryUpdates: boolean;
		systemAlerts: boolean;
	}>(),
});
```

**Migration Steps**:

1. Add `notificationsEnabled` column (boolean, default true)
2. Add `notificationPreferences` column (jsonb, nullable initially)
3. Run migration:
   ```bash
   npm run db:generate
   npm run db:migrate
   ```

---

### 3.2 Feature Structure

```
src/features/notifications/
├── actions/
│   └── toggleNotifications.ts      # Server action
├── components/
│   └── NotificationToggle.tsx      # Enhanced toggle component
├── db/
│   ├── cache.ts                    # Cache helpers
│   └── notifications.ts            # DB operations
├── schemas/
│   └── notificationSettings.ts     # Zod schema
└── types/
    └── notifications.ts            # TypeScript types
```

---

## 4. Implementation Details

### 4.1 Database Operations

```typescript
// src/features/notifications/db/notifications.ts

import { db } from "@/drizzle/db";
import { UserTable } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { getUserIdTag } from "@/features/users/db/cache";

export const toggleUserNotifications = async (
	userId: string,
	enabled: boolean,
) => {
	const [user] = await db
		.update(UserTable)
		.set({ notificationsEnabled: enabled })
		.where(eq(UserTable.id, userId))
		.returning();

	if (!user) throw new Error("Failed to update notification settings");

	revalidateTag(getUserIdTag(userId));
	return user;
};

export const updateNotificationPreferences = async (
	userId: string,
	preferences: NotificationPreferences,
) => {
	const [user] = await db
		.update(UserTable)
		.set({ notificationPreferences: preferences })
		.where(eq(UserTable.id, userId))
		.returning();

	if (!user) throw new Error("Failed to update notification preferences");

	revalidateTag(getUserIdTag(userId));
	return user;
};

export const getUserNotificationSettings = async (userId: string) => {
	"use cache";
	cacheTag(getUserIdTag(userId));

	return db.query.UserTable.findFirst({
		where: eq(UserTable.id, userId),
		columns: {
			notificationsEnabled: true,
			notificationPreferences: true,
		},
	});
};
```

---

### 4.2 Server Actions

```typescript
// src/features/notifications/actions/toggleNotifications.ts

"use server";

import { getCurrentUser } from "@/services/clerk";
import { toggleUserNotifications } from "../db/notifications";

export const toggleNotificationsAction = async (enabled: boolean) => {
	const userData = await getCurrentUser();

	if (userData.userId == null) {
		return userData.redirectToSignIn();
	}

	try {
		await toggleUserNotifications(userData.userId, enabled);
		return { success: true, enabled };
	} catch (e) {
		const errorMessage =
			e instanceof Error ? e.message : "Failed to update notifications";
		return { success: false, error: true, message: errorMessage };
	}
};
```

---

### 4.3 Component Enhancement

Update the existing notificationSwitch component:

```tsx
// src/components/ui/notificationSwitch.tsx

"use client";

import { useTransition } from "react";
import { Switch } from "./switch";
import { toast } from "sonner";
import { toggleNotificationsAction } from "@/features/notifications/actions/toggleNotifications";

interface NotificationSwitchProps {
	initialEnabled: boolean;
}

export function NotificationSwitch({
	initialEnabled,
}: NotificationSwitchProps) {
	const [isPending, startTransition] = useTransition();
	const [enabled, setEnabled] = useState(initialEnabled);

	const handleToggle = (checked: boolean) => {
		setEnabled(checked); // Optimistic update

		startTransition(async () => {
			const result = await toggleNotificationsAction(checked);

			if (result.success) {
				toast.success(
					checked ? "Notifications enabled" : "Notifications disabled",
				);
			} else {
				// Revert on error
				setEnabled(!checked);
				toast.error(result.message || "Failed to update notifications");
			}
		});
	};

	return (
		<div className='flex items-center gap-2'>
			<Switch
				checked={enabled}
				onCheckedChange={handleToggle}
				disabled={isPending}
				aria-label='Toggle notifications'
			/>
			<span className='text-sm text-muted-foreground'>
				{enabled ? "On" : "Off"}
			</span>
		</div>
	);
}
```

---

### 4.4 Navbar Integration

Update NavBar to use the enhanced component:

```tsx
// src/components/molecules/NavBar.tsx

import { NotificationSwitch } from "@/components/ui/notificationSwitch";
import { getCurrentUser } from "@/services/clerk";
import { getUser } from "@/services/clerk";

export default async function NavBar() {
	const { userId } = await getCurrentUser();

	let notificationsEnabled = true; // Default

	if (userId) {
		const user = await getUser(userId);
		notificationsEnabled = user?.notificationsEnabled ?? true;
	}

	return (
		<nav className='...'>
			{/* ... other nav items ... */}

			{userId && (
				<div className='flex items-center gap-4'>
					<NotificationSwitch initialEnabled={notificationsEnabled} />
					{/* ... user menu ... */}
				</div>
			)}
		</nav>
	);
}
```

---

## 5. Notification Types (Future Expansion)

### 5.1 Granular Controls

Allow users to control specific notification types:

```typescript
// src/features/notifications/types/notifications.ts

export interface NotificationPreferences {
	email: boolean; // Email notifications
	push: boolean; // Browser/mobile push
	sms: boolean; // SMS (future)

	// Event-specific toggles
	chatMessages: boolean; // New chat messages
	deliveryUpdates: boolean; // Delivery status changes
	systemAlerts: boolean; // Important system notifications
}

export const defaultPreferences: NotificationPreferences = {
	email: true,
	push: true,
	sms: false,
	chatMessages: true,
	deliveryUpdates: true,
	systemAlerts: true,
};
```

### 5.2 Settings Page (Future)

Detailed notification settings page at `/dashboard/settings/notifications`:

```tsx
<NotificationSettings>
	<SettingGroup title='Notification Channels'>
		<SettingItem>
			<Label>Email Notifications</Label>
			<Switch />
		</SettingItem>
		<SettingItem>
			<Label>Push Notifications</Label>
			<Switch />
		</SettingItem>
		<SettingItem>
			<Label>SMS Notifications</Label>
			<Switch />
		</SettingItem>
	</SettingGroup>

	<SettingGroup title='Event Types'>
		<SettingItem>
			<Label>Chat Messages</Label>
			<Description>Get notified when someone sends you a message</Description>
			<Switch />
		</SettingItem>
		<SettingItem>
			<Label>Delivery Updates</Label>
			<Description>Status updates about ongoing deliveries</Description>
			<Switch />
		</SettingItem>
		<SettingItem>
			<Label>System Alerts</Label>
			<Description>Important account and security notifications</Description>
			<Switch disabled={true} />
			{/* System alerts always on */}
		</SettingItem>
	</SettingGroup>
</NotificationSettings>
```

---

## 6. Integration with Notification System

### 6.1 Check Before Sending

Any notification sending logic should check user preferences:

```typescript
// src/lib/notifications/send.ts

import { getUserNotificationSettings } from "@/features/notifications/db/notifications";

export async function sendNotification(
	userId: string,
	notification: Notification,
) {
	// Check if user has notifications enabled
	const settings = await getUserNotificationSettings(userId);

	if (!settings?.notificationsEnabled) {
		console.log(`Notifications disabled for user ${userId}, skipping`);
		return { skipped: true, reason: "disabled" };
	}

	// Check specific preference if available
	if (settings.notificationPreferences) {
		const prefs = settings.notificationPreferences;

		// Check based on notification type
		if (notification.type === "chat_message" && !prefs.chatMessages) {
			return { skipped: true, reason: "chat_messages_disabled" };
		}
		if (notification.type === "delivery_update" && !prefs.deliveryUpdates) {
			return { skipped: true, reason: "delivery_updates_disabled" };
		}
	}

	// Proceed with sending notification
	// ... actual notification sending logic ...
}
```

---

## 7. UI/UX Considerations

### 7.1 Visual States

**Enabled State**:

- Switch: ON (primary color)
- Icon: Bell (filled)
- Tooltip: "Notifications enabled"

**Disabled State**:

- Switch: OFF (muted color)
- Icon: BellOff (outlined)
- Tooltip: "Notifications disabled"

**Loading State**:

- Switch: Disabled with spinner
- Prevent multiple toggles

---

### 7.2 Feedback

**Immediate Feedback**:

- Toggle animates smoothly
- Toast notification confirms change
- Icon updates immediately (optimistic)

**Error Handling**:

- Revert toggle if action fails
- Show error toast with retry option
- Log error for debugging

---

## 8. Testing Checklist

### 8.1 Functionality

- [ ] Toggle switches notifications on
- [ ] Toggle switches notifications off
- [ ] State persists across page refreshes
- [ ] Multiple tabs sync (after websockets implementation)
- [ ] Works for both owner and finder roles

### 8.2 Error Scenarios

- [ ] Network error handling
- [ ] Database error handling
- [ ] Unauthorized access prevention
- [ ] Race condition handling (rapid toggling)

### 8.3 UI/UX

- [ ] Smooth toggle animation
- [ ] Clear visual feedback
- [ ] Toast notifications appear
- [ ] Accessible (keyboard, screen reader)
- [ ] Mobile-friendly touch target

---

## 9. Implementation Phases

### Phase 1: Database Setup (2 hours)

1. [ ] Add columns to Users table
2. [ ] Generate migration
3. [ ] Run migration
4. [ ] Verify schema changes

### Phase 2: Backend Logic (2 hours)

1. [ ] Create DB operations file
2. [ ] Create server actions
3. [ ] Add cache invalidation
4. [ ] Write basic tests

### Phase 3: Component Enhancement (2 hours)

1. [ ] Update NotificationSwitch component
2. [ ] Add optimistic updates
3. [ ] Implement error handling
4. [ ] Add loading states

### Phase 4: Integration (1 hour)

1. [ ] Update NavBar
2. [ ] Test full flow
3. [ ] Fix any issues

### Phase 5: Testing & Polish (1 hour)

1. [ ] Manual testing
2. [ ] Edge case testing
3. [ ] UI polish
4. [ ] Documentation

---

## 10. Future Enhancements

### 10.1 Scheduled Quiet Hours

Allow users to set "Do Not Disturb" schedules:

```typescript
{
	quietHours: {
		enabled: boolean;
		startTime: "22:00"; // 10 PM
		endTime: "08:00"; // 8 AM
		timezone: "Asia/Kolkata";
	}
}
```

### 10.2 Notification History

Show history of all notifications (read/unread):

- Dedicated notifications page
- Mark as read/unread
- Clear all
- Filter by type

### 10.3 Per-Chat Muting

Allow muting notifications for specific chat sessions:

```typescript
// ChatSession level muting
{
	mutedUntil: timestamp; // null = not muted
	muteReason: "resolved" | "spam" | "user_choice";
}
```

---

## 11. Files to Create/Modify

### New Files

- [ ] `src/features/notifications/actions/toggleNotifications.ts`
- [ ] `src/features/notifications/db/notifications.ts`
- [ ] `src/features/notifications/db/cache.ts`
- [ ] `src/features/notifications/types/notifications.ts`
- [ ] `src/features/notifications/schemas/notificationSettings.ts`

### Modified Files

- [ ] `src/drizzle/schema/Users.ts` - Add notification columns
- [ ] `src/components/ui/notificationSwitch.tsx` - Enhance component
- [ ] `src/components/molecules/NavBar.tsx` - Integrate toggle
- [ ] Migration file (auto-generated)

### Future Files (Phases 2-3)

- [ ] `src/app/dashboard/settings/notifications/page.tsx`
- [ ] `src/features/notifications/components/NotificationSettings.tsx`
- [ ] `src/lib/notifications/send.ts` - Notification sending logic

---

## 12. Success Criteria

- ✅ Toggle works immediately without page refresh
- ✅ State persists across sessions
- ✅ Visual feedback is clear and immediate
- ✅ Error handling works correctly
- ✅ Accessible via keyboard and screen readers
- ✅ No console errors or warnings
- ✅ Works on all supported browsers
- ✅ Mobile-friendly

---

**Document Owner**: Development Team  
**Created**: February 13, 2026  
**Status**: Ready for Implementation  
**Dependencies**: None (standalone feature)
