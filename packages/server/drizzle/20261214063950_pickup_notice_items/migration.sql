CREATE TABLE "order_pickup_notice_items" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "order_pickup_notice_items_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"item_id" integer NOT NULL,
	"notice_id" integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX "order_pickup_notice_items_item_idx" ON "order_pickup_notice_items" ("item_id");--> statement-breakpoint
CREATE UNIQUE INDEX "order_pickup_notice_items_notice_item_uidx" ON "order_pickup_notice_items" ("notice_id","item_id");--> statement-breakpoint
ALTER TABLE "order_pickup_notice_items" ADD CONSTRAINT "order_pickup_notice_items_item_id_items_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "order_pickup_notice_items" ADD CONSTRAINT "order_pickup_notice_items_IbUCQnRB1wkC_fkey" FOREIGN KEY ("notice_id") REFERENCES "order_pickup_notices"("id") ON DELETE CASCADE;--> statement-breakpoint
-- Notices sent before this could only go out once the whole Order was ready,
-- so each one told the Customer about every Item on it.
INSERT INTO "order_pickup_notice_items" ("notice_id", "item_id")
SELECT n."id", i."id"
FROM "order_pickup_notices" n
JOIN "items" i ON i."order_id" = n."order_id";