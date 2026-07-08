# Option-Based Chat Flow System

## Overview

Implement a state-machine driven, option-based chat system where messages are system-generated based on user selections. This eliminates free-text chat and ensures privacy while guiding users through the item return process.

## Architecture Decision

**Options are derived from configuration, not stored in the database.**

Instead of storing available options in a `MessageOptions` table, we:

1. Store `currentStep` in `ChatSessionTable` as the single source of truth
2. Define all options in a TypeScript config file (`flowTemplates.ts`)
3. Derive available options at render time based on `currentStep` + `userRole`

**Why this approach?**

| Aspect               | DB Options Table            | Config-Derived (Chosen)       |
| -------------------- | --------------------------- | ----------------------------- |
| **Complexity**       | Extra table, CRUD, cache    | Just read config file         |
| **Schema changes**   | Migration for every option  | Edit TypeScript file          |
| **Performance**      | DB query per message        | Zero queries for options      |
| **State source**     | Duplicated (step + options) | Single source (`currentStep`) |
| **History tracking** | Full option selection log   | Via `actionType` on messages  |

## Current State

### What We Have

- ✅ Chat sessions with owner/founder relationships (`ChatSessionTable`)
- ✅ Basic message storage (`MessageTable`)
- ✅ Token-based scanning flow (`TokenTable`)
- ✅ UI components for chat display (`ChatContainer`, `ChatMessage`, `ChatCta`)
- ✅ Cache/revalidation patterns
- ✅ Placeholder CTA buttons in `ChatCta.tsx` (proof of concept)
- ✅ Returns table with pickup/drop address references
- ✅ Addresses table for user addresses

### What's Missing

- ❌ Message type differentiation (system vs user-action)
- ❌ Conversation state machine (`currentStep` in ChatSession)
- ❌ Flow configuration file with options per step
- ❌ Dynamic option rendering based on `currentStep` + `userRole`
- ❌ Action handlers for option selections
- ❌ Message templates system

---

## Implementation Plan

### Phase 1: Database Schema Updates

#### Task 1.1: Enhance Messages Schema

**File:** `src/drizzle/schema/Messages.ts`

Add new fields to support message types and actions:

```typescript
// New enum for message types
export const messageTypeEnum = pgEnum("message_type", ["system", "user_action"]);

// Add to MessageTable:
messageType: messageTypeEnum().default("system").notNull(),
actionType: text(), // e.g., "chat_initiated", "accept_chat", "select_address"
actionPayload: jsonb(), // { addressId: "uuid" }
```

**Checklist:**

- [ ] Create `messageTypeEnum`
- [ ] Add `messageType` column with default `"system"`
- [ ] Add `actionType` column (nullable text) - records which option was selected
- [ ] Add `actionPayload` column (nullable jsonb) - stores additional data like addressId
- [ ] Update `MessageTable.$inferInsert` and `$inferSelect` types automatically

---

#### Task 1.2: Add currentStep to ChatSessions Schema

**File:** `src/drizzle/schema/ChatSessions.ts`

Track conversation state:

```typescript
// New enum for chat steps
export const chatStepEnum = pgEnum("chat_step", [
  "awaiting_owner_response",      // Owner needs to accept/reject
  "owner_rejected",               // Owner rejected, chat closed
  "awaiting_founder_address",     // Founder selects pickup address
  "awaiting_owner_address",       // Owner selects drop-off address
  "return_initiated",             // Both addresses set, return in progress
  "return_completed",             // Item returned successfully
  "return_cancelled",             // Return was cancelled
]);

// Add to ChatSessionTable:
currentStep: chatStepEnum().default("awaiting_owner_response").notNull(),
```

**Checklist:**

- [ ] Create `chatStepEnum` with all states
- [ ] Add `currentStep` column to `ChatSessionTable`
- [ ] Update existing chat session creation to set initial step

---

#### Task 1.3: Run Migrations

**Commands:**

```bash
npm run db:generate
npm run db:migrate
```

**Checklist:**

- [ ] Generate migration files
- [ ] Review migration SQL
- [ ] Apply migrations to database
- [ ] Verify schema in Drizzle Studio (`npm run db:studio`)

---

### Phase 2: Flow Configuration

#### Task 2.1: Create Flow Templates Config

**File:** `src/features/chatSessions/config/flowTemplates.ts` (NEW)

Define the state machine configuration:

```typescript
export type ChatStep =
	| "awaiting_owner_response"
	| "owner_rejected"
	| "awaiting_founder_address"
	| "awaiting_owner_address"
	| "return_initiated"
	| "return_completed"
	| "return_cancelled";

export type OptionVariant = "primary" | "secondary" | "danger" | "outline";
export type TargetRole = "owner" | "founder";

export interface FlowOption {
	key: string;
	label: string;
	variant: OptionVariant;
	targetRole: TargetRole;
	nextStep: ChatStep;
	requiresPayload?: "address" | "none"; // What additional data is needed
}

export interface StepConfig {
	systemMessage: string; // Template with {{placeholders}}
	options: FlowOption[];
	createReturnRecord?: boolean; // Should we create/update Return record at this step
}

export const FLOW_CONFIG: Record<ChatStep, StepConfig> = {
	awaiting_owner_response: {
		systemMessage:
			"Hey there, I have found this item of yours and want to return it to you! Please accept this chat request to start the process.",
		options: [
			{
				key: "reject_item",
				label: "Thanks, I don't need it anymore",
				variant: "outline",
				targetRole: "owner",
				nextStep: "owner_rejected",
			},
			{
				key: "accept_chat",
				label: "Thanks, I am initiating a delivery request please accept",
				variant: "primary",
				targetRole: "owner",
				nextStep: "awaiting_founder_address",
			},
		],
		createReturnRecord: true, // Create Return record when owner accepts
	},

	owner_rejected: {
		systemMessage:
			"The owner has indicated they no longer need this item. Thank you for your kindness in trying to return it! 🙏",
		options: [], // No further actions
	},

	awaiting_founder_address: {
		systemMessage:
			"Great news! The owner wants their item back. Please select your pickup address where the courier will collect the item:",
		options: [
			{
				key: "cancel_return",
				label: "Cancel - I can't return it anymore",
				variant: "danger",
				targetRole: "founder",
				nextStep: "return_cancelled",
			},
		],
		// Additional address options will be dynamically generated based on user's addresses
	},

	awaiting_owner_address: {
		systemMessage:
			"The finder has shared their pickup location. Please select where you'd like the item delivered:",
		options: [], // Options will be dynamically generated based on user's addresses
	},

	return_initiated: {
		systemMessage:
			"Excellent! Both addresses are confirmed. We're arranging the delivery. You'll receive tracking information soon. 📦",
		options: [
			{
				key: "mark_received",
				label: "I've received my item!",
				variant: "primary",
				targetRole: "owner",
				nextStep: "return_completed",
			},
			{
				key: "report_issue",
				label: "Report an issue",
				variant: "danger",
				targetRole: "owner",
				nextStep: "return_initiated", // Stay in same step, handle issue separately
			},
		],
	},

	return_completed: {
		systemMessage:
			"🎉 Wonderful! The item has been successfully returned. Thank you both for making this happen!",
		options: [], // Chat complete
	},

	return_cancelled: {
		systemMessage:
			"The return has been cancelled. We hope you find another way to reconnect with your item.",
		options: [],
	},
};

// Helper to get message template with replacements
export function getSystemMessage(
	step: ChatStep,
	replacements?: Record<string, string>
): string {
	let message = FLOW_CONFIG[step].systemMessage;
	if (replacements) {
		Object.entries(replacements).forEach(([key, value]) => {
			message = message.replace(new RegExp(`{{${key}}}`, "g"), value);
		});
	}
	return message;
}

// Helper to get options for a specific role at a step
export function getOptionsForRole(
	step: ChatStep,
	role: TargetRole
): FlowOption[] {
	return FLOW_CONFIG[step].options.filter((opt) => opt.targetRole === role);
}

// Helper to validate if an option key is valid for current step and role
export function isValidOption(
	step: ChatStep,
	role: TargetRole,
	optionKey: string
): boolean {
	const options = getOptionsForRole(step, role);
	return options.some((opt) => opt.key === optionKey);
}

// Helper to get next step for an option
export function getNextStep(
	step: ChatStep,
	optionKey: string
): ChatStep | null {
	const option = FLOW_CONFIG[step].options.find((opt) => opt.key === optionKey);
	return option?.nextStep ?? null;
}
```

**Checklist:**

- [ ] Create `config` folder in `chatSessions` feature
- [ ] Create `flowTemplates.ts` with types
- [ ] Define all step configurations
- [ ] Add helper functions for message templating
- [ ] Add helper to get options for role
- [ ] Add validation helper for option keys
- [ ] Add helper to get next step

---

### Phase 3: Database Operations

#### Task 3.1: Update Messages DB Operations

**File:** `src/features/messages/db/messages.ts`

Update to support new fields:

```typescript
export const insertSystemMessage = async (
  chatSessionId: string,
  messageText: string,
) => { ... };

export const insertUserActionMessage = async (
  chatSessionId: string,
  senderId: string,
  messageText: string,
  actionType: string,
  actionPayload?: Record<string, unknown>,
) => { ... };
```

**Checklist:**

- [ ] Add `insertSystemMessage` function
- [ ] Add `insertUserActionMessage` function
- [ ] Update existing `insertMessage` to use `messageType`

---

#### Task 3.2: Update ChatSession DB Operations

**File:** `src/features/chatSessions/db/chatSession.ts`

Add step transition logic:

```typescript
export const updateChatStep = async (
  chatSessionId: string,
  newStep: ChatStep,
) => { ... };

export const getChatSessionWithStep = async (
  chatSessionId: string,
) => { ... };
```

**Checklist:**

- [ ] Add `updateChatStep` function
- [ ] Add query to get chat session with currentStep
- [ ] Update cache revalidation

---

### Phase 4: Server Actions

#### Task 4.1: Create Option Selection Action

**File:** `src/features/chatSessions/actions/selectOption.ts` (NEW)

Main action handler for option selections:

```typescript
"use server";

import { getCurrentUser } from "@/services/clerk";
import {
	FLOW_CONFIG,
	getSystemMessage,
	isValidOption,
	getNextStep,
} from "../config/flowTemplates";
// ... imports

export async function selectChatOption(
	chatSessionId: string,
	optionKey: string,
	payload?: { addressId?: string }
) {
	// 1. Validate user is part of this chat
	// 2. Get current chat state (currentStep)
	// 3. Determine user role (owner vs founder)
	// 4. Validate optionKey is valid for current step and user role using isValidOption()
	// 5. Get the selected option's label for the message
	// 6. Insert user action message with actionType = optionKey
	// 7. Get next step using getNextStep()
	// 8. Update ChatSession.currentStep to next step
	// 9. Insert system message for next step using getSystemMessage()
	// 10. Handle special cases (create Return record, update addresses)
	// 11. Revalidate caches
	// 12. Return success
}
```

**Checklist:**

- [ ] Create `selectOption.ts` action file
- [ ] Implement user validation (must be owner or founder of chat)
- [ ] Implement role determination
- [ ] Implement option validation using config helpers
- [ ] Implement state transition logic
- [ ] Implement special case handlers (Return record creation, address updates)
- [ ] Add proper error handling
- [ ] Add cache revalidation

---

#### Task 4.2: Update Chat Initiation Action

**File:** `src/features/chatSessions/actions/chatSession.ts`

Update to use new system:

```typescript
// Update createChatSession to:
// 1. Create chat with currentStep = "awaiting_owner_response"
// 2. Insert system message with messageType = "system"
// Options are automatically derived from config when ChatCta renders
```

**Checklist:**

- [ ] Update `createChatSession` to set `currentStep`
- [ ] Update initial message creation to use `messageType = "system"`

---

### Phase 5: UI Components

#### Task 5.1: Create Dynamic Options Component

**File:** `src/features/chatSessions/components/ChatOptions.tsx` (NEW)

```typescript
"use client";

import { Button } from "@/components/ui/button";
import { selectChatOption } from "../actions/selectOption";
import { FLOW_CONFIG, getOptionsForRole } from "../config/flowTemplates";
import type { ChatStep, TargetRole } from "../config/flowTemplates";

interface ChatOptionsProps {
	chatSessionId: string;
	currentStep: ChatStep;
	userRole: TargetRole;
}

export function ChatOptions({
	chatSessionId,
	currentStep,
	userRole,
}: ChatOptionsProps) {
	// Get options from config based on currentStep + userRole
	const options = getOptionsForRole(currentStep, userRole);

	// Render options as buttons
	// Handle click -> call selectChatOption server action
	// Show loading state with useTransition
}
```

**Checklist:**

- [ ] Create `ChatOptions.tsx` component
- [ ] Import and use `getOptionsForRole` from config
- [ ] Add button variant mapping
- [ ] Add click handlers with server action calls
- [ ] Add loading/pending states with `useTransition`

---

#### Task 5.2: Create Address Selector Component

**File:** `src/features/chatSessions/components/AddressSelector.tsx` (NEW)

For steps that require address selection:

```typescript
"use client";

interface AddressSelectorProps {
  chatSessionId: string;
  addresses: Array<{ id: string; label: string; fullAddress: string }>;
  onSelect: (addressId: string) => void;
}

export function AddressSelector({ ... }) {
  // Show user's addresses as selectable cards
  // "Add New Address" option linking to /dashboard/address
}
```

**Checklist:**

- [ ] Create `AddressSelector.tsx` component
- [ ] Fetch user addresses
- [ ] Render address cards
- [ ] Add "Add New Address" link
- [ ] Handle selection callback

---

#### Task 5.3: Update ChatCta Component

**File:** `src/features/chatSessions/components/ChatCta.tsx`

Make it dynamic based on chat state:

```typescript
import { FLOW_CONFIG, getOptionsForRole } from "../config/flowTemplates";
import type { ChatStep, TargetRole } from "../config/flowTemplates";

interface ChatCtaProps {
	chatSessionId: string;
	currentStep: ChatStep;
	userRole: TargetRole;
	userAddresses?: Address[]; // For address selection steps
}

export function ChatCta({
	chatSessionId,
	currentStep,
	userRole,
	userAddresses,
}) {
	// Get options from config
	const options = getOptionsForRole(currentStep, userRole);

	// If no options for this role at this step, show "Waiting for other party..."
	if (options.length === 0) {
		return <WaitingMessage />;
	}

	// If address step, show AddressSelector
	const isAddressStep =
		currentStep === "awaiting_founder_address" ||
		currentStep === "awaiting_owner_address";
	if (isAddressStep) {
		return (
			<AddressSelector
				addresses={userAddresses}
				chatSessionId={chatSessionId}
			/>
		);
	}

	// Otherwise show ChatOptions with buttons
	return (
		<ChatOptions
			chatSessionId={chatSessionId}
			currentStep={currentStep}
			userRole={userRole}
		/>
	);
}
```

**Checklist:**

- [ ] Update props interface (remove pendingOptions, use currentStep + userRole)
- [ ] Import config helpers
- [ ] Add conditional rendering based on step
- [ ] Integrate ChatOptions component
- [ ] Integrate AddressSelector component
- [ ] Add "waiting" state UI for other party's turn

---

#### Task 5.4: Update ChatMessage Component

**File:** `src/features/chatSessions/components/ChatMessage.tsx`

Differentiate system vs user-action messages:

```typescript
// Add visual differentiation:
// - System messages: centered, muted styling, no avatar
// - User action messages: show which option was selected
```

**Checklist:**

- [ ] Add `messageType` to props
- [ ] Style system messages differently (centered, muted)
- [ ] Show action type badge for user actions
- [ ] Update message bubble styling

---

### Phase 6: Page Updates

#### Task 6.1: Update Chat Page

**File:** `src/app/chats/[chatId]/page.tsx`

Fetch and pass required data:

```typescript
// Fetch:
// - Chat session with currentStep
// - Messages (with messageType for styling)
// - User's addresses (if on address step)

// Determine user role:
// - If currentUser.id === chat.ownerId → "owner"
// - If currentUser.id === chat.founderId → "founder"

// Pass to ChatPanel/ChatCta:
// - currentStep
// - userRole
// - userAddresses (only if needed for current step)
```

**Checklist:**

- [ ] Update query to include `currentStep` from ChatSession
- [ ] Determine user role (owner vs founder)
- [ ] Conditionally fetch addresses only for address steps
- [ ] Pass `currentStep` and `userRole` to ChatCta component

---

### Phase 7: Testing & Refinement

#### Task 7.1: Test Complete Flow

Manual testing checklist:

- [ ] Finder scans QR → Token page loads
- [ ] Finder clicks "Reunite" → Chat created with initial message
- [ ] Owner sees chat with Accept/Reject options
- [ ] Owner clicks Accept → Founder sees address selector
- [ ] Founder selects address → Owner sees address selector
- [ ] Owner selects address → Return initiated message shows
- [ ] Owner clicks "Received" → Chat completed

#### Task 7.2: Edge Cases

- [ ] User has no addresses → Show "Add Address" prompt
- [ ] Owner rejects → Chat closes gracefully
- [ ] User refreshes mid-flow → State persists correctly
- [ ] Multiple chats → Each has independent state

---

## State Machine Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                                                                         │
│  [SCAN QR] ──→ [TOKEN PAGE] ──→ [CREATE CHAT]                          │
│                                       │                                 │
│                                       ▼                                 │
│                          ┌────────────────────────┐                     │
│                          │ awaiting_owner_response│                     │
│                          │   (Owner: Accept/Reject)│                    │
│                          └────────────────────────┘                     │
│                                 │           │                           │
│                    ┌────────────┘           └────────────┐              │
│                    ▼                                     ▼              │
│         ┌──────────────────┐                 ┌────────────────────────┐ │
│         │  owner_rejected  │                 │ awaiting_founder_address│ │
│         │   (Chat Closed)  │                 │ (Founder: Select Addr/ │ │
│         └──────────────────┘                 │         Cancel)        │ │
│                                              └────────────────────────┘ │
│                                                │           │            │
│                                   ┌────────────┘           │            │
│                                   ▼                        ▼            │
│                      ┌────────────────────────┐   ┌────────────────┐    │
│                      │ awaiting_owner_address │   │return_cancelled│    │
│                      │  (Owner: Select Addr)  │   └────────────────┘    │
│                      └────────────────────────┘                         │
│                                   │                                     │
│                                   ▼                                     │
│                      ┌────────────────────────┐                         │
│                      │    return_initiated    │                         │
│                      │ (Owner: Received/Issue)│                         │
│                      └────────────────────────┘                         │
│                                   │                                     │
│                                   ▼                                     │
│                      ┌────────────────────────┐                         │
│                      │    return_completed    │                         │
│                      │     (Chat Closed)      │                         │
│                      └────────────────────────┘                         │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## File Changes Summary

### New Files

| File                                                       | Description                 |
| ---------------------------------------------------------- | --------------------------- |
| `src/features/chatSessions/config/flowTemplates.ts`        | State machine configuration |
| `src/features/chatSessions/actions/selectOption.ts`        | Option selection action     |
| `src/features/chatSessions/components/ChatOptions.tsx`     | Dynamic options component   |
| `src/features/chatSessions/components/AddressSelector.tsx` | Address picker component    |

### Modified Files

| File                                                   | Changes                                    |
| ------------------------------------------------------ | ------------------------------------------ |
| `src/drizzle/schema/Messages.ts`                       | Add messageType, actionType, actionPayload |
| `src/drizzle/schema/ChatSessions.ts`                   | Add currentStep field                      |
| `src/features/messages/db/messages.ts`                 | Add typed message insert functions         |
| `src/features/chatSessions/db/chatSession.ts`          | Add step transition functions              |
| `src/features/chatSessions/actions/chatSession.ts`     | Update to use new flow                     |
| `src/features/chatSessions/components/ChatCta.tsx`     | Derive options from config                 |
| `src/features/chatSessions/components/ChatMessage.tsx` | Style by message type                      |
| `src/app/chats/[chatId]/page.tsx`                      | Pass currentStep and userRole              |

---

## Decisions Log

| Decision             | Choice                                | Rationale                                       |
| -------------------- | ------------------------------------- | ----------------------------------------------- |
| Message types        | Enum: system, user_action             | Simple, covers all cases                        |
| State storage        | `currentStep` in ChatSession          | Single source of truth, easy queries            |
| Options storage      | **Config file (not DB)**              | Simpler, no extra table, derived at render time |
| Option derivation    | `getOptionsForRole(step, role)`       | Zero DB queries, edit config to change options  |
| Real-time updates    | Cache revalidation + router.refresh() | Start simple, add WebSocket later if needed     |
| Return record timing | Create on owner accept                | Allows tracking from acceptance                 |
| Address selection    | Inline in chat                        | Better UX than navigation away                  |
| History tracking     | Via `actionType` on messages          | Records what option triggered each state change |

---

## Progress Tracker

- [x] **Phase 1**: Database Schema Updates
  - [x] Task 1.1: Enhance Messages Schema
  - [x] Task 1.2: Add currentStep to ChatSessions
  - [x] Task 1.3: Run Migrations
- [x] **Phase 2**: Flow Configuration
  - [x] Task 2.1: Create Flow Templates Config
- [x] **Phase 3**: Database Operations
  - [x] Task 3.1: Update Messages DB Operations
  - [x] Task 3.2: Update ChatSession DB Operations
- [x] **Phase 4**: Server Actions
  - [x] Task 4.1: Create Option Selection Action
  - [x] Task 4.2: Update Chat Initiation Action
- [x] **Phase 5**: UI Components
  - [x] Task 5.1: Create Dynamic Options Component
  - [x] Task 5.2: Create Address Selector Component
  - [x] Task 5.3: Update ChatCta Component
  - [x] Task 5.4: Update ChatMessage Component
- [x] **Phase 6**: Page Updates
  - [x] Task 6.1: Update Chat Page
- [ ] **Phase 7**: Testing & Refinement
  - [ ] Task 7.1: Test Complete Flow
  - [ ] Task 7.2: Edge Cases
