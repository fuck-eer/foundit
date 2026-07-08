CREATE TYPE "public"."return_status" AS ENUM('pending', 'addresses_collected', 'delivery_initiated', 'in_transit', 'delivered', 'completed', 'cancelled');--> statement-breakpoint
ALTER TABLE "returns" ALTER COLUMN "deliveryServiceName" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "returns" ALTER COLUMN "deliveryServiceTrackingId" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "returns" ALTER COLUMN "returnStatus" SET DEFAULT 'pending'::"public"."return_status";--> statement-breakpoint
ALTER TABLE "returns" ALTER COLUMN "returnStatus" SET DATA TYPE "public"."return_status" USING "returnStatus"::"public"."return_status";