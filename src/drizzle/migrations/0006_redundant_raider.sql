ALTER TYPE "public"."chat_step" ADD VALUE 'confirming_delivery' BEFORE 'return_initiated';--> statement-breakpoint
CREATE TABLE "shiprocket_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token" text NOT NULL,
	"companyId" text NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "returns" ADD COLUMN "awbNumber" text;--> statement-breakpoint
ALTER TABLE "returns" ADD COLUMN "shiprocketOrderId" text;--> statement-breakpoint
ALTER TABLE "returns" ADD COLUMN "shiprocketShipmentId" text;