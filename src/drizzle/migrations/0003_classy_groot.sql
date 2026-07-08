ALTER TABLE "addresses" ADD COLUMN "latitude" double precision;--> statement-breakpoint
ALTER TABLE "addresses" ADD COLUMN "longitude" double precision;--> statement-breakpoint
ALTER TABLE "addresses" ADD COLUMN "formattedAddress" text;--> statement-breakpoint
ALTER TABLE "addresses" ADD COLUMN "placeId" text;--> statement-breakpoint
ALTER TABLE "addresses" ADD COLUMN "deletedAt" timestamp with time zone;