# WebSockets Real-Time Features (Socket.io)

**Status**: Pending  
**Priority**: High  
**Estimated Effort**: 5-7 days  
**Technology**: Socket.io

---

## 1. Overview

Implement real-time bidirectional communication using Socket.io for:

1. **Chat messages** - Instant message delivery between owner and finder
2. **Delivery status updates** - Live tracking updates in chat
3. **Notification alerts** - Real-time notification delivery

**Key Requirement**: WebSockets must work across multiple tabs and devices for the same user.

---

## 2. Architecture Overview

### 2.1 Technology Stack

| Component      | Technology                     | Purpose                                |
| -------------- | ------------------------------ | -------------------------------------- |
| Server         | Socket.io Server (Node.js)     | WebSocket server                       |
| Client         | Socket.io Client               | Browser WebSocket connection           |
| Authentication | Clerk JWT                      | Secure connection authentication       |
| Rooms          | Socket.io Rooms                | Per-chat and per-user channels         |
| State Sync     | Redis (optional, future)       | Cross-server state in production       |
| Fallback       | Long Polling (built into S.io) | Automatic fallback when WS unavailable |

### 2.2 Connection Flow

```
1. User loads page
2. Client initializes Socket.io connection
3. Client sends JWT token for authentication
4. Server verifies token with Clerk
5. Server joins user to their rooms (user-{userId}, chat-{chatId})
6. Connection established
7. Real-time events flow bidirectionally
```

---

## 3. Technical Implementation

### 3.1 Project Structure

```
src/
├── app/
│   └── api/
│       └── socket/
│           └── route.ts              # Socket.io route handler (Next.js 14+)
├── lib/
│   ├── socket/
│   │   ├── server.ts                 # Socket.io server setup
│   │   ├── client.ts                 # Client-side connection
│   │   ├── events.ts                 # Event type definitions
│   │   └── middleware.ts             # Authentication middleware
│   └── redis.ts                      # Redis client (future)
├── features/
│   ├── chatSessions/
│   │   ├── hooks/
│   │   │   └── useSocketChat.ts      # Chat-specific socket hook
│   │   └── components/
│   │       └── RealtimeMessages.tsx  # Real-time message component
│   ├── delivery/
│   │   └── hooks/
│   │       └── useDeliveryUpdates.ts # Delivery tracking socket hook
│   └── notifications/
│       └── hooks/
│           └── useNotifications.ts   # Notification socket hook
└── providers/
    └── SocketProvider.tsx            # Global Socket.io provider
```

---

### 3.2 Socket.io Server Setup

#### 3.2.1 Install Dependencies

```bash
npm install socket.io socket.io-client
npm install --save-dev @types/socket.io
```

#### 3.2.2 Server Configuration

```typescript
// src/lib/socket/server.ts

import { Server as SocketIOServer } from "socket.io";
import type { Server as HTTPServer } from "http";
import type { Socket } from "socket.io";
import { verifySocketAuth } from "./middleware";

let io: SocketIOServer | null = null;

export function initSocketServer(httpServer: HTTPServer) {
	if (io) {
		return io;
	}

	io = new SocketIOServer(httpServer, {
		cors: {
			origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
			credentials: true,
		},
		path: "/api/socket",
		addTrailingSlash: false,
	});

	// Authentication middleware
	io.use(async (socket, next) => {
		try {
			const token = socket.handshake.auth.token;
			const userId = await verifySocketAuth(token);
			socket.data.userId = userId;
			next();
		} catch (error) {
			next(new Error("Authentication failed"));
		}
	});

	// Connection handler
	io.on("connection", async (socket: Socket) => {
		const userId = socket.data.userId;
		console.log(`User ${userId} connected: ${socket.id}`);

		// Join user's personal room (for notifications)
		socket.join(`user:${userId}`);

		// Handle joining specific chat rooms
		socket.on("join:chat", (chatId: string) => {
			socket.join(`chat:${chatId}`);
			console.log(`User ${userId} joined chat ${chatId}`);
		});

		// Handle leaving chat rooms
		socket.on("leave:chat", (chatId: string) => {
			socket.leave(`chat:${chatId}`);
			console.log(`User ${userId} left chat ${chatId}`);
		});

		// Handle chat message events
		socket.on("message:send", async (data) => {
			// Validate and save message to DB
			// Then broadcast to chat room
			io?.to(`chat:${data.chatId}`).emit("message:new", data);
		});

		// Handle delivery status updates (from webhook or polling)
		socket.on("delivery:update", (data) => {
			io?.to(`chat:${data.chatId}`).emit("delivery:status", data);
		});

		// Handle disconnection
		socket.on("disconnect", () => {
			console.log(`User ${userId} disconnected: ${socket.id}`);
		});
	});

	return io;
}

export function getSocketServer(): SocketIOServer | null {
	return io;
}

// Helper to emit to specific user (all their devices/tabs)
export function emitToUser(userId: string, event: string, data: any) {
	io?.to(`user:${userId}`).emit(event, data);
}

// Helper to emit to specific chat
export function emitToChat(chatId: string, event: string, data: any) {
	io?.to(`chat:${chatId}`).emit(event, data);
}
```

---

#### 3.2.3 Authentication Middleware

```typescript
// src/lib/socket/middleware.ts

import { clerkClient } from "@clerk/nextjs/server";

export async function verifySocketAuth(token: string): Promise<string> {
	if (!token) {
		throw new Error("No token provided");
	}

	try {
		const client = await clerkClient();

		// Verify JWT token
		const verified = await client.verifyToken(token);

		if (!verified?.sub) {
			throw new Error("Invalid token");
		}

		// Get user's DB ID from Clerk metadata
		const clerkUser = await client.users.getUser(verified.sub);
		const dbUserId = clerkUser.publicMetadata.dbId as string | undefined;

		if (!dbUserId) {
			throw new Error("User not found in database");
		}

		return dbUserId;
	} catch (error) {
		console.error("Socket auth error:", error);
		throw new Error("Authentication failed");
	}
}
```

---

#### 3.2.4 Next.js API Route

```typescript
// src/app/api/socket/route.ts

import { NextRequest, NextResponse } from "next/server";
import { initSocketServer } from "@/lib/socket/server";

// This will be called once when the route is first accessed
export async function GET(req: NextRequest) {
	// In Next.js 14+, we need to upgrade the connection
	// This is a simplified approach; you may need custom server setup

	return NextResponse.json(
		{ message: "Socket.io server is running" },
		{ status: 200 },
	);
}

// For Next.js, you'll likely need a custom server
// See implementation note below
```

**Important**: Next.js serverless functions don't support WebSockets directly. You'll need to:

1. Use a custom server with Next.js (recommended for Socket.io)
2. Deploy Socket.io server separately (e.g., on Railway, Render)
3. Use Next.js 14+ with experimental WebSocket support

---

### 3.3 Client-Side Setup

#### 3.3.1 Socket Provider

```tsx
// src/providers/SocketProvider.tsx

"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "@clerk/nextjs";

interface SocketContextType {
	socket: Socket | null;
	isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
	socket: null,
	isConnected: false,
});

export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }: { children: React.ReactNode }) {
	const [socket, setSocket] = useState<Socket | null>(null);
	const [isConnected, setIsConnected] = useState(false);
	const { getToken, userId } = useAuth();

	useEffect(() => {
		if (!userId) return; // Don't connect if not authenticated

		let socketInstance: Socket | null = null;

		const connectSocket = async () => {
			const token = await getToken();

			if (!token) {
				console.error("No auth token available");
				return;
			}

			socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
				path: "/api/socket",
				auth: { token },
				autoConnect: true,
			});

			socketInstance.on("connect", () => {
				console.log("Socket connected");
				setIsConnected(true);
			});

			socketInstance.on("disconnect", () => {
				console.log("Socket disconnected");
				setIsConnected(false);
			});

			socketInstance.on("connect_error", (error) => {
				console.error("Socket connection error:", error);
				setIsConnected(false);
			});

			setSocket(socketInstance);
		};

		connectSocket();

		// Cleanup on unmount
		return () => {
			if (socketInstance) {
				socketInstance.disconnect();
			}
		};
	}, [userId, getToken]);

	return (
		<SocketContext.Provider value={{ socket, isConnected }}>
			{children}
		</SocketContext.Provider>
	);
}
```

#### 3.3.2 Add Provider to Layout

```tsx
// src/app/layout.tsx

import { SocketProvider } from "@/providers/SocketProvider";

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<ClerkProvider>
			<html lang='en'>
				<body>
					<SocketProvider>
						<NavBar />
						<main>{children}</main>
						<Toaster />
					</SocketProvider>
				</body>
			</html>
		</ClerkProvider>
	);
}
```

---

### 3.4 Feature-Specific Hooks

#### 3.4.1 Chat Messages Hook

```typescript
// src/features/chatSessions/hooks/useSocketChat.ts

"use client";

import { useEffect, useState } from "react";
import { useSocket } from "@/providers/SocketProvider";
import type { Message } from "@/drizzle/schema/Messages";

export function useSocketChat(chatId: string) {
	const { socket, isConnected } = useSocket();
	const [messages, setMessages] = useState<Message[]>([]);

	useEffect(() => {
		if (!socket || !isConnected) return;

		// Join the chat room
		socket.emit("join:chat", chatId);

		// Listen for new messages
		socket.on("message:new", (message: Message) => {
			setMessages((prev) => [...prev, message]);
		});

		// Listen for message updates (read status, etc.)
		socket.on("message:update", (updatedMessage: Message) => {
			setMessages((prev) =>
				prev.map((msg) =>
					msg.id === updatedMessage.id ? updatedMessage : msg,
				),
			);
		});

		// Cleanup
		return () => {
			socket.emit("leave:chat", chatId);
			socket.off("message:new");
			socket.off("message:update");
		};
	}, [socket, isConnected, chatId]);

	const sendMessage = (messageText: string) => {
		if (!socket) return;

		socket.emit("message:send", {
			chatId,
			messageText,
		});
	};

	return { messages, sendMessage, isConnected };
}
```

#### 3.4.2 Delivery Updates Hook

```typescript
// src/features/delivery/hooks/useDeliveryUpdates.ts

"use client";

import { useEffect, useState } from "react";
import { useSocket } from "@/providers/SocketProvider";

interface DeliveryStatus {
	orderId: string;
	status: string;
	timestamp: Date;
	message: string;
}

export function useDeliveryUpdates(chatId: string) {
	const { socket, isConnected } = useSocket();
	const [status, setStatus] = useState<DeliveryStatus | null>(null);

	useEffect(() => {
		if (!socket || !isConnected) return;

		socket.emit("join:chat", chatId);

		socket.on("delivery:status", (update: DeliveryStatus) => {
			setStatus(update);
		});

		return () => {
			socket.off("delivery:status");
		};
	}, [socket, isConnected, chatId]);

	return { status, isConnected };
}
```

#### 3.4.3 Notifications Hook

```typescript
// src/features/notifications/hooks/useNotifications.ts

"use client";

import { useEffect, useState } from "react";
import { useSocket } from "@/providers/SocketProvider";
import { toast } from "sonner";

interface Notification {
	id: string;
	type: "chat" | "delivery" | "system";
	title: string;
	message: string;
	link?: string;
}

export function useNotifications() {
	const { socket, isConnected } = useSocket();
	const [notifications, setNotifications] = useState<Notification[]>([]);
	const [unreadCount, setUnreadCount] = useState(0);

	useEffect(() => {
		if (!socket || !isConnected) return;

		// Listen for new notifications
		socket.on("notification:new", (notification: Notification) => {
			setNotifications((prev) => [notification, ...prev]);
			setUnreadCount((prev) => prev + 1);

			// Show toast
			toast.info(notification.title, {
				description: notification.message,
				action: notification.link
					? {
							label: "View",
							onClick: () => (window.location.href = notification.link!),
						}
					: undefined,
			});
		});

		return () => {
			socket.off("notification:new");
		};
	}, [socket, isConnected]);

	const markAllRead = () => {
		setUnreadCount(0);
	};

	return { notifications, unreadCount, markAllRead, isConnected };
}
```

---

### 3.5 Component Integration

#### 3.5.1 Real-time Chat Component

```tsx
// src/features/chatSessions/components/RealtimeMessages.tsx

"use client";

import { useSocketChat } from "../hooks/useSocketChat";
import { useEffect, useRef } from "react";

interface RealtimeMessagesProps {
	chatId: string;
	initialMessages: Message[];
}

export function RealtimeMessages({
	chatId,
	initialMessages,
}: RealtimeMessagesProps) {
	const {
		messages: socketMessages,
		sendMessage,
		isConnected,
	} = useSocketChat(chatId);
	const [localMessages, setLocalMessages] = useState(initialMessages);
	const messagesEndRef = useRef<HTMLDivElement>(null);

	// Merge initial messages with socket messages
	useEffect(() => {
		setLocalMessages((prev) => [...prev, ...socketMessages]);
	}, [socketMessages]);

	// Auto-scroll to bottom
	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [localMessages]);

	return (
		<div className='flex flex-col h-full'>
			{/* Connection indicator */}
			{!isConnected && (
				<div className='bg-yellow-500/20 p-2 text-center text-sm'>
					Reconnecting...
				</div>
			)}

			{/* Messages */}
			<div className='flex-1 overflow-y-auto p-4 space-y-4'>
				{localMessages.map((message) => (
					<MessageBubble key={message.id} message={message} />
				))}
				<div ref={messagesEndRef} />
			</div>

			{/* Input */}
			<MessageInput onSend={sendMessage} disabled={!isConnected} />
		</div>
	);
}
```

---

## 4. Custom Server Setup (Recommended)

Socket.io work best with a custom server. Here's how to set t up:

### 4.1 Custom Server File

```typescript
// server.ts (root directory)

import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { initSocketServer } from "./src/lib/socket/server";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
	const server = createServer(async (req, res) => {
		try {
			const parsedUrl = parse(req.url!, true);
			await handle(req, res, parsedUrl);
		} catch (err) {
			console.error("Error occurred handling", req.url, err);
			res.statusCode = 500;
			res.end("internal server error");
		}
	});

	// Initialize Socket.io
	initSocketServer(server);

	server.listen(port, () => {
		console.log(`> Ready on http://${hostname}:${port}`);
	});
});
```

### 4.2 Update package.json

```json
{
	"scripts": {
		"dev": "ts-node --project tsconfig.server.json server.ts",
		"build": "next build",
		"start": "NODE_ENV=production ts-node --project tsconfig.server.json server.ts"
	}
}
```

### 4.3 Create tsconfig.server.json

```json
{
	"extends": "./tsconfig.json",
	"compilerOptions": {
		"module": "commonjs",
		"outDir": "dist"
	},
	"include": ["server.ts", "src/lib/socket/**/*"]
}
```

---

## 5. Server Actions Integration

### 5.1 Emit Events from Server Actions

```typescript
// src/features/messages/actions/sendMessage.ts

"use server";

import { insertMessage } from "../db/messages";
import { emitToChat } from "@/lib/socket/server";

export const sendMessageAction = async (
	chatId: string,
	messageText: string,
) => {
	// ... validation ...

	const message = await insertMessage({
		chatSessionId: chatId,
		senderId: userId,
		messageText,
		messageType: "user_action",
	});

	// Emit to all users in the chat room
	emitToChat(chatId, "message:new", message);

	return { success: true, message };
};
```

### 5.2 Delivery Status Updates

```typescript
// src/app/api/webhooks/delivery/route.ts

import { emitToChat } from "@/lib/socket/server";

export async function POST(req: Request) {
	// ... webhook verification ...

	const { orderId, status, chatId } = await req.json();

	// Update database
	await updateDeliveryStatus(orderId, status);

	// Emit real-time update
	emitToChat(chatId, "delivery:status", {
		orderId,
		status,
		timestamp: new Date(),
		message: `Delivery status: ${status}`,
	});

	return new Response("OK", { status: 200 });
}
```

---

## 6. Cross-Tab/Device Sync

Socket.io automatically handles multiple connections from the same user:

1. Each tab/device gets a unique socket connection
2. All connections join the same `user:{userId}` room
3. Events emitted to the room reach all tabs/devices
4. State sync is automatic through event broadcasts

### Example:

```
User opens Tab 1 → connects → joins user:123
User opens Tab 2 → connects → joins user:123
Notification sent to user:123 → both tabs receive it
```

---

## 7. Environment Variables

```env
# .env.local

# Socket.io Configuration
NEXT_PUBLIC_SOCKET_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Production
# NEXT_PUBLIC_SOCKET_URL=https://yourdomain.com
# NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

---

## 8. Implementation Phases

### Phase 1: Infrastructure Setup (Day 1-2)

- [ ] Install dependencies
- [ ] Set up custom server
- [ ] Create Socket.io server setup
- [ ] Create authentication middleware
- [ ] Create Socket provider
- [ ] Test basic connection

### Phase 2: Chat Real-Time (Day 3-4)

- [ ] Create useSocketChat hook
- [ ] Update chat components
- [ ] Integrate with send message action
- [ ] Test message delivery
- [ ] Handle reconnection scenarios

### Phase 3: Delivery Updates (Day 5)

- [ ] Create useDeliveryUpdates hook
- [ ] Integrate with delivery components
- [ ] Update webhook to emit events
- [ ] Test real-time tracking

### Phase 4: Notifications (Day 6)

- [ ] Create useNotifications hook
- [ ] Update notification sending logic
- [ ] Add toast notifications
- [ ] Test cross-tab sync

### Phase 5: Testing & Optimization (Day 7)

- [ ] Load testing
- [ ] Reconnection testing
- [ ] Mobile browser testing
- [ ] Error handling refinement
- [ ] Performance optimization

---

## 9. Testing Checklist

### Functionality

- [ ] Messages appear in real-time
- [ ] Delivery updates show immediately
- [ ] Notifications arrive instantly
- [ ] Works across multiple tabs
- [ ] Works across multiple devices
- [ ] Reconnects automatically after disconnect

### Edge Cases

- [ ] Network interruption handling
- [ ] Server restart recovery
- [ ] Multiple rapid messages
- [ ] Concurrent updates from multiple users
- [ ] Large message payloads

### Performance

- [ ] Connection time < 500ms
- [ ] Message latency < 100ms
- [ ] No memory leaks from event listeners
- [ ] Efficient reconnection strategy

---

## 10. Production Considerations

### 10.1 Scaling

For production with multiple servers, add Redis adapter:

```bash
npm install @socket.io/redis-adapter redis
```

```typescript
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient } from "redis";

const pubClient = createClient({ url: process.env.REDIS_URL });
const subClient = pubClient.duplicate();

await Promise.all([pubClient.connect(), subClient.connect()]);

io.adapter(createAdapter(pubClient, subClient));
```

### 10.2 Monitoring

- [ ] Track active connections
- [ ] Monitor message throughput
- [ ] Alert on connection failures
- [ ] Log authentication failures

### 10.3 Rate Limiting

```typescript
// Limit messages per user
const messageRateLimiter = new Map();

socket.on("message:send", (data) => {
	const userId = socket.data.userId;
	const now = Date.now();
	const userLimit = messageRateLimiter.get(userId) || {
		count: 0,
		resetAt: now,
	};

	if (now > userLimit.resetAt) {
		userLimit.count = 0;
		userLimit.resetAt = now + 60000; // 1 minute window
	}

	if (userLimit.count >= 60) {
		socket.emit("error", { message: "Rate limit exceeded" });
		return;
	}

	userLimit.count++;
	messageRateLimiter.set(userId, userLimit);

	// ... process message ...
});
```

---

## 11. Success Criteria

- ✅ Real-time chat messages work flawlessly
- ✅ Delivery updates appear without refresh
- ✅ Notifications arrive instantly
- ✅ Works across tabs and devices
- ✅ Reconnects automatically after network issues
- ✅ No memory leaks or performance degradation
- ✅ < 100ms message latency
- ✅ 99.9% uptime

---

**Document Owner**: Development Team  
**Created**: February 13, 2026  
**Status**: Ready for Implementation  
**Priority**: High  
**Dependencies**: 04-notifications-toggle.md (for notification integration)
