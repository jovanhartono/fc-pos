ALTER TABLE "stores" ADD COLUMN "area" varchar(64);--> statement-breakpoint
ALTER TABLE "stores" ADD COLUMN "closes_at" time;--> statement-breakpoint
ALTER TABLE "stores" ADD COLUMN "is_pop_up_booth" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "stores" ADD COLUMN "maps_url" varchar(255);--> statement-breakpoint
ALTER TABLE "stores" ADD COLUMN "opens_at" time;--> statement-breakpoint
ALTER TABLE "stores" ADD CONSTRAINT "hours_both_or_neither_check" CHECK (("opens_at" IS NULL) = ("closes_at" IS NULL));