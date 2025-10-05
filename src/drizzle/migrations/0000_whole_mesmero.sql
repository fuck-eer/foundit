CREATE TYPE "public"."PaymentModeEnum" AS ENUM('card', 'upi');--> statement-breakpoint
CREATE TYPE "public"."PaymentStatusEnum" AS ENUM('paid', 'pending', 'failed');--> statement-breakpoint
CREATE TYPE "public"."ChatSessionStatusEnum" AS ENUM('initiated', 'started', 'completed');--> statement-breakpoint
CREATE TABLE "addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"userId" uuid,
	"addressLine1" text NOT NULL,
	"addressLine2" text,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"postalCode" text NOT NULL,
	"country" text NOT NULL,
	"isDefault" boolean DEFAULT false,
	"label" text
);
--> statement-breakpoint
CREATE TABLE "billings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"userId" uuid,
	"deliveryCharge" real DEFAULT 0 NOT NULL,
	"platformFeee" real DEFAULT 0 NOT NULL,
	"tax" real DEFAULT 0 NOT NULL,
	"rewardAmount" real DEFAULT 0 NOT NULL,
	"paymentMethod" "PaymentModeEnum" DEFAULT 'upi' NOT NULL,
	"paymentStatus" "PaymentStatusEnum" DEFAULT 'pending' NOT NULL,
	"transactionId" text NOT NULL,
	CONSTRAINT "billings_transactionId_unique" UNIQUE("transactionId")
);
--> statement-breakpoint
CREATE TABLE "chatSessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"ownerId" uuid,
	"founderId" uuid,
	"tokenId" uuid,
	"status" "ChatSessionStatusEnum" DEFAULT 'initiated' NOT NULL,
	"startedAt" timestamp with time zone,
	"completedAt" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"chatSessionId" uuid,
	"senderId" uuid,
	"messageText" text NOT NULL,
	"isRead" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "qrcodes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" uuid,
	"qrCode" text NOT NULL,
	"qrName" text NOT NULL,
	"isActive" boolean DEFAULT true,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "returns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"chatSessionId" uuid,
	"ownerId" uuid,
	"founderId" uuid,
	"qrCodeId" uuid,
	"pickupAddressId" uuid,
	"dropAddressId" uuid,
	"deliveryServiceName" text NOT NULL,
	"deliveryServiceTrackingId" text NOT NULL,
	"returnStatus" text DEFAULT 'pending' NOT NULL,
	"billingId" uuid
);
--> statement-breakpoint
CREATE TABLE "tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"qrCode" uuid,
	"token" text NOT NULL,
	"isUsed" boolean DEFAULT false,
	"chatCreated" boolean DEFAULT false,
	"scannerIp" text,
	"scannerDeviceInfo" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"clerkUserId" text NOT NULL,
	"imageUrl" text,
	"email" text NOT NULL,
	"phoneNo" text NOT NULL,
	"deletedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerkUserId_unique" UNIQUE("clerkUserId")
);
--> statement-breakpoint
ALTER TABLE "addresses" ADD CONSTRAINT "addresses_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billings" ADD CONSTRAINT "billings_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chatSessions" ADD CONSTRAINT "chatSessions_ownerId_users_id_fk" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chatSessions" ADD CONSTRAINT "chatSessions_founderId_users_id_fk" FOREIGN KEY ("founderId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chatSessions" ADD CONSTRAINT "chatSessions_tokenId_tokens_id_fk" FOREIGN KEY ("tokenId") REFERENCES "public"."tokens"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_chatSessionId_chatSessions_id_fk" FOREIGN KEY ("chatSessionId") REFERENCES "public"."chatSessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_senderId_users_id_fk" FOREIGN KEY ("senderId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qrcodes" ADD CONSTRAINT "qrcodes_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_chatSessionId_chatSessions_id_fk" FOREIGN KEY ("chatSessionId") REFERENCES "public"."chatSessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_ownerId_users_id_fk" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_founderId_users_id_fk" FOREIGN KEY ("founderId") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_qrCodeId_qrcodes_id_fk" FOREIGN KEY ("qrCodeId") REFERENCES "public"."qrcodes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_pickupAddressId_addresses_id_fk" FOREIGN KEY ("pickupAddressId") REFERENCES "public"."addresses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_dropAddressId_addresses_id_fk" FOREIGN KEY ("dropAddressId") REFERENCES "public"."addresses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_billingId_billings_id_fk" FOREIGN KEY ("billingId") REFERENCES "public"."billings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tokens" ADD CONSTRAINT "tokens_qrCode_qrcodes_id_fk" FOREIGN KEY ("qrCode") REFERENCES "public"."qrcodes"("id") ON DELETE cascade ON UPDATE no action;