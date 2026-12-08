import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "services_comparisons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"brand" varchar,
  	"sentence" varchar,
  	"before_id" integer,
  	"after_id" integer
  );
  
  CREATE TABLE "services" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "services_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_services_v_version_comparisons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"brand" varchar,
  	"sentence" varchar,
  	"before_id" integer,
  	"after_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_services_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_name" varchar NOT NULL,
  	"version_slug" varchar NOT NULL,
  	"version_description" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_services_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "site_menu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL
  );
  
  CREATE TABLE "site_tiers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"reached_at" varchar NOT NULL,
  	"points_percent" numeric NOT NULL,
  	"birthday_reward" varchar NOT NULL
  );
  
  CREATE TABLE "site" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"find_store_label" varchar NOT NULL,
  	"whatsapp_label" varchar NOT NULL,
  	"whatsapp_url" varchar NOT NULL,
  	"instagram_url" varchar NOT NULL,
  	"copyright" varchar NOT NULL,
  	"not_open_yet_label" varchar NOT NULL,
  	"booth_sentence" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "site_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_site_v_version_menu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_v_version_tiers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"reached_at" varchar NOT NULL,
  	"points_percent" numeric NOT NULL,
  	"birthday_reward" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_find_store_label" varchar NOT NULL,
  	"version_whatsapp_label" varchar NOT NULL,
  	"version_whatsapp_url" varchar NOT NULL,
  	"version_instagram_url" varchar NOT NULL,
  	"version_copyright" varchar NOT NULL,
  	"version_not_open_yet_label" varchar NOT NULL,
  	"version_booth_sentence" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_site_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "landing_before_and_after_comparisons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"service" varchar NOT NULL,
  	"sentence" varchar NOT NULL,
  	"before_id" integer,
  	"after_id" integer
  );
  
  CREATE TABLE "landing_services_groups_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL
  );
  
  CREATE TABLE "landing_services_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL
  );
  
  CREATE TABLE "landing_how_it_works_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"sentence" varchar NOT NULL
  );
  
  CREATE TABLE "landing" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_sentence" varchar NOT NULL,
  	"before_and_after_title" varchar NOT NULL,
  	"before_and_after_intro" varchar NOT NULL,
  	"services_title" varchar NOT NULL,
  	"services_intro" varchar NOT NULL,
  	"services_link_label" varchar NOT NULL,
  	"how_it_works_title" varchar NOT NULL,
  	"how_it_works_before_id" integer,
  	"how_it_works_after_id" integer,
  	"how_it_works_tag_service" varchar NOT NULL,
  	"how_it_works_message" varchar NOT NULL,
  	"find_store_title" varchar NOT NULL,
  	"find_store_intro" varchar NOT NULL,
  	"membership_title" varchar NOT NULL,
  	"membership_intro" varchar NOT NULL,
  	"track_title" varchar NOT NULL,
  	"track_intro" varchar NOT NULL,
  	"track_order_code_label" varchar NOT NULL,
  	"track_phone_label" varchar NOT NULL,
  	"track_button_label" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "landing_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_landing_v_version_before_and_after_comparisons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"service" varchar NOT NULL,
  	"sentence" varchar NOT NULL,
  	"before_id" integer,
  	"after_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_landing_v_version_services_groups_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_landing_v_version_services_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_landing_v_version_how_it_works_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"sentence" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_landing_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_hero_sentence" varchar NOT NULL,
  	"version_before_and_after_title" varchar NOT NULL,
  	"version_before_and_after_intro" varchar NOT NULL,
  	"version_services_title" varchar NOT NULL,
  	"version_services_intro" varchar NOT NULL,
  	"version_services_link_label" varchar NOT NULL,
  	"version_how_it_works_title" varchar NOT NULL,
  	"version_how_it_works_before_id" integer,
  	"version_how_it_works_after_id" integer,
  	"version_how_it_works_tag_service" varchar NOT NULL,
  	"version_how_it_works_message" varchar NOT NULL,
  	"version_find_store_title" varchar NOT NULL,
  	"version_find_store_intro" varchar NOT NULL,
  	"version_membership_title" varchar NOT NULL,
  	"version_membership_intro" varchar NOT NULL,
  	"version_track_title" varchar NOT NULL,
  	"version_track_intro" varchar NOT NULL,
  	"version_track_order_code_label" varchar NOT NULL,
  	"version_track_phone_label" varchar NOT NULL,
  	"version_track_button_label" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_landing_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "before_and_after_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"intro" varchar NOT NULL,
  	"closing" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "before_and_after_page_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_before_and_after_page_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_title" varchar NOT NULL,
  	"version_intro" varchar NOT NULL,
  	"version_closing" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_before_and_after_page_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "stores_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"intro" varchar NOT NULL,
  	"closing" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "stores_page_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_stores_page_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_title" varchar NOT NULL,
  	"version_intro" varchar NOT NULL,
  	"version_closing" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_stores_page_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "links_page_more_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"not_open_yet" boolean DEFAULT false
  );
  
  CREATE TABLE "links_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar NOT NULL,
  	"customer_care_note" varchar NOT NULL,
  	"stores_title" varchar NOT NULL,
  	"hours_line" varchar NOT NULL,
  	"more_title" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "links_page_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_links_page_v_version_more_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"not_open_yet" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_links_page_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_headline" varchar NOT NULL,
  	"version_customer_care_note" varchar NOT NULL,
  	"version_stores_title" varchar NOT NULL,
  	"version_hours_line" varchar NOT NULL,
  	"version_more_title" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_links_page_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "member_page_rules_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "member_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"join_title" varchar NOT NULL,
  	"join_intro" varchar NOT NULL,
  	"join_form_title" varchar NOT NULL,
  	"join_form_intro" varchar NOT NULL,
  	"join_phone_label" varchar NOT NULL,
  	"join_name_label" varchar NOT NULL,
  	"join_birth_date_label" varchar NOT NULL,
  	"join_button_label" varchar NOT NULL,
  	"join_whatsapp_note" varchar NOT NULL,
  	"join_sign_in_note" varchar NOT NULL,
  	"rules_title" varchar NOT NULL,
  	"sign_in_title" varchar NOT NULL,
  	"sign_in_intro" varchar NOT NULL,
  	"sign_in_phone_label" varchar NOT NULL,
  	"sign_in_button_label" varchar NOT NULL,
  	"sign_in_stay_note" varchar NOT NULL,
  	"sign_in_join_note" varchar NOT NULL,
  	"phone_code_title" varchar NOT NULL,
  	"phone_code_intro" varchar NOT NULL,
  	"phone_code_expiry_note" varchar NOT NULL,
  	"phone_code_code_label" varchar NOT NULL,
  	"phone_code_tries_note" varchar NOT NULL,
  	"phone_code_confirm_label" varchar NOT NULL,
  	"phone_code_resend_label" varchar NOT NULL,
  	"phone_code_other_number_label" varchar NOT NULL,
  	"phone_code_wrong_code_message" varchar NOT NULL,
  	"signed_in_signed_in_as_label" varchar NOT NULL,
  	"signed_in_sign_out_label" varchar NOT NULL,
  	"signed_in_points_label" varchar NOT NULL,
  	"signed_in_points_expire_label" varchar NOT NULL,
  	"signed_in_tier_spend_label" varchar NOT NULL,
  	"signed_in_birthday_reward_label" varchar NOT NULL,
  	"signed_in_birthday_not_yet_label" varchar NOT NULL,
  	"signed_in_birthday_ready_label" varchar NOT NULL,
  	"signed_in_birthday_used_label" varchar NOT NULL,
  	"signed_in_birthday_needs_order_label" varchar NOT NULL,
  	"signed_in_activity_title" varchar NOT NULL,
  	"signed_in_empty_activity" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "member_page_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_member_page_v_version_rules_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"text" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_member_page_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_join_title" varchar NOT NULL,
  	"version_join_intro" varchar NOT NULL,
  	"version_join_form_title" varchar NOT NULL,
  	"version_join_form_intro" varchar NOT NULL,
  	"version_join_phone_label" varchar NOT NULL,
  	"version_join_name_label" varchar NOT NULL,
  	"version_join_birth_date_label" varchar NOT NULL,
  	"version_join_button_label" varchar NOT NULL,
  	"version_join_whatsapp_note" varchar NOT NULL,
  	"version_join_sign_in_note" varchar NOT NULL,
  	"version_rules_title" varchar NOT NULL,
  	"version_sign_in_title" varchar NOT NULL,
  	"version_sign_in_intro" varchar NOT NULL,
  	"version_sign_in_phone_label" varchar NOT NULL,
  	"version_sign_in_button_label" varchar NOT NULL,
  	"version_sign_in_stay_note" varchar NOT NULL,
  	"version_sign_in_join_note" varchar NOT NULL,
  	"version_phone_code_title" varchar NOT NULL,
  	"version_phone_code_intro" varchar NOT NULL,
  	"version_phone_code_expiry_note" varchar NOT NULL,
  	"version_phone_code_code_label" varchar NOT NULL,
  	"version_phone_code_tries_note" varchar NOT NULL,
  	"version_phone_code_confirm_label" varchar NOT NULL,
  	"version_phone_code_resend_label" varchar NOT NULL,
  	"version_phone_code_other_number_label" varchar NOT NULL,
  	"version_phone_code_wrong_code_message" varchar NOT NULL,
  	"version_signed_in_signed_in_as_label" varchar NOT NULL,
  	"version_signed_in_sign_out_label" varchar NOT NULL,
  	"version_signed_in_points_label" varchar NOT NULL,
  	"version_signed_in_points_expire_label" varchar NOT NULL,
  	"version_signed_in_tier_spend_label" varchar NOT NULL,
  	"version_signed_in_birthday_reward_label" varchar NOT NULL,
  	"version_signed_in_birthday_not_yet_label" varchar NOT NULL,
  	"version_signed_in_birthday_ready_label" varchar NOT NULL,
  	"version_signed_in_birthday_used_label" varchar NOT NULL,
  	"version_signed_in_birthday_needs_order_label" varchar NOT NULL,
  	"version_signed_in_activity_title" varchar NOT NULL,
  	"version_signed_in_empty_activity" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_member_page_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  ALTER TABLE "home" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "home" CASCADE;
  DROP TABLE "home_rels" CASCADE;
  DROP TABLE "_home_v" CASCADE;
  DROP TABLE "_home_v_rels" CASCADE;
  ALTER TABLE "media" ALTER COLUMN "prefix" SET DEFAULT 'site/media';
  ALTER TABLE "_media_v" ALTER COLUMN "version_prefix" SET DEFAULT 'site/media';
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "services_id" integer;
  ALTER TABLE "services_comparisons" ADD CONSTRAINT "services_comparisons_before_id_media_id_fk" FOREIGN KEY ("before_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services_comparisons" ADD CONSTRAINT "services_comparisons_after_id_media_id_fk" FOREIGN KEY ("after_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services_comparisons" ADD CONSTRAINT "services_comparisons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_comparisons" ADD CONSTRAINT "_services_v_version_comparisons_before_id_media_id_fk" FOREIGN KEY ("before_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v_version_comparisons" ADD CONSTRAINT "_services_v_version_comparisons_after_id_media_id_fk" FOREIGN KEY ("after_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v_version_comparisons" ADD CONSTRAINT "_services_v_version_comparisons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_parent_id_services_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v_rels" ADD CONSTRAINT "_services_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_rels" ADD CONSTRAINT "_services_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_menu" ADD CONSTRAINT "site_menu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_tiers" ADD CONSTRAINT "site_tiers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_rels" ADD CONSTRAINT "site_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_rels" ADD CONSTRAINT "site_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_version_menu" ADD CONSTRAINT "_site_v_version_menu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_version_tiers" ADD CONSTRAINT "_site_v_version_tiers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_rels" ADD CONSTRAINT "_site_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_site_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_rels" ADD CONSTRAINT "_site_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "landing_before_and_after_comparisons" ADD CONSTRAINT "landing_before_and_after_comparisons_before_id_media_id_fk" FOREIGN KEY ("before_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "landing_before_and_after_comparisons" ADD CONSTRAINT "landing_before_and_after_comparisons_after_id_media_id_fk" FOREIGN KEY ("after_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "landing_before_and_after_comparisons" ADD CONSTRAINT "landing_before_and_after_comparisons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."landing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "landing_services_groups_services" ADD CONSTRAINT "landing_services_groups_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."landing_services_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "landing_services_groups" ADD CONSTRAINT "landing_services_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."landing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "landing_how_it_works_steps" ADD CONSTRAINT "landing_how_it_works_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."landing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "landing" ADD CONSTRAINT "landing_how_it_works_before_id_media_id_fk" FOREIGN KEY ("how_it_works_before_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "landing" ADD CONSTRAINT "landing_how_it_works_after_id_media_id_fk" FOREIGN KEY ("how_it_works_after_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "landing_rels" ADD CONSTRAINT "landing_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."landing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "landing_rels" ADD CONSTRAINT "landing_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "landing_rels" ADD CONSTRAINT "landing_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_landing_v_version_before_and_after_comparisons" ADD CONSTRAINT "_landing_v_version_before_and_after_comparisons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_landing_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_landing_v_version_before_and_after_comparisons" ADD CONSTRAINT "_landing_v_version_before_and_after_comparisons_bef_e58e8a5a_fk" FOREIGN KEY ("before_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_landing_v_version_before_and_after_comparisons" ADD CONSTRAINT "_landing_v_version_before_and_after_comparisons_aft_6ab3b661_fk" FOREIGN KEY ("after_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_landing_v_version_services_groups_services" ADD CONSTRAINT "_landing_v_version_services_groups_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_landing_v_version_services_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_landing_v_version_services_groups" ADD CONSTRAINT "_landing_v_version_services_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_landing_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_landing_v_version_how_it_works_steps" ADD CONSTRAINT "_landing_v_version_how_it_works_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_landing_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_landing_v" ADD CONSTRAINT "_landing_v_version_how_it_works_before_id_media_id_fk" FOREIGN KEY ("version_how_it_works_before_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_landing_v" ADD CONSTRAINT "_landing_v_version_how_it_works_after_id_media_id_fk" FOREIGN KEY ("version_how_it_works_after_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_landing_v_rels" ADD CONSTRAINT "_landing_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_landing_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_landing_v_rels" ADD CONSTRAINT "_landing_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_landing_v_rels" ADD CONSTRAINT "_landing_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "before_and_after_page_rels" ADD CONSTRAINT "before_and_after_page_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."before_and_after_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "before_and_after_page_rels" ADD CONSTRAINT "before_and_after_page_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_before_and_after_page_v_rels" ADD CONSTRAINT "_before_and_after_page_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_before_and_after_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_before_and_after_page_v_rels" ADD CONSTRAINT "_before_and_after_page_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stores_page_rels" ADD CONSTRAINT "stores_page_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."stores_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stores_page_rels" ADD CONSTRAINT "stores_page_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stores_page_v_rels" ADD CONSTRAINT "_stores_page_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_stores_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stores_page_v_rels" ADD CONSTRAINT "_stores_page_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "links_page_more_links" ADD CONSTRAINT "links_page_more_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."links_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "links_page_rels" ADD CONSTRAINT "links_page_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."links_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "links_page_rels" ADD CONSTRAINT "links_page_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_links_page_v_version_more_links" ADD CONSTRAINT "_links_page_v_version_more_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_links_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_links_page_v_rels" ADD CONSTRAINT "_links_page_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_links_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_links_page_v_rels" ADD CONSTRAINT "_links_page_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "member_page_rules_rows" ADD CONSTRAINT "member_page_rules_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."member_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "member_page_rels" ADD CONSTRAINT "member_page_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."member_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "member_page_rels" ADD CONSTRAINT "member_page_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_member_page_v_version_rules_rows" ADD CONSTRAINT "_member_page_v_version_rules_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_member_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_member_page_v_rels" ADD CONSTRAINT "_member_page_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_member_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_member_page_v_rels" ADD CONSTRAINT "_member_page_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "services_comparisons_order_idx" ON "services_comparisons" USING btree ("_order");
  CREATE INDEX "services_comparisons_parent_id_idx" ON "services_comparisons" USING btree ("_parent_id");
  CREATE INDEX "services_comparisons_before_idx" ON "services_comparisons" USING btree ("before_id");
  CREATE INDEX "services_comparisons_after_idx" ON "services_comparisons" USING btree ("after_id");
  CREATE INDEX "services__order_idx" ON "services" USING btree ("_order");
  CREATE UNIQUE INDEX "services_name_idx" ON "services" USING btree ("name");
  CREATE UNIQUE INDEX "services_slug_idx" ON "services" USING btree ("slug");
  CREATE INDEX "services_updated_at_idx" ON "services" USING btree ("updated_at");
  CREATE INDEX "services_created_at_idx" ON "services" USING btree ("created_at");
  CREATE INDEX "services_rels_order_idx" ON "services_rels" USING btree ("order");
  CREATE INDEX "services_rels_parent_idx" ON "services_rels" USING btree ("parent_id");
  CREATE INDEX "services_rels_path_idx" ON "services_rels" USING btree ("path");
  CREATE INDEX "services_rels_users_id_idx" ON "services_rels" USING btree ("users_id");
  CREATE INDEX "_services_v_version_comparisons_order_idx" ON "_services_v_version_comparisons" USING btree ("_order");
  CREATE INDEX "_services_v_version_comparisons_parent_id_idx" ON "_services_v_version_comparisons" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_comparisons_before_idx" ON "_services_v_version_comparisons" USING btree ("before_id");
  CREATE INDEX "_services_v_version_comparisons_after_idx" ON "_services_v_version_comparisons" USING btree ("after_id");
  CREATE INDEX "_services_v_parent_idx" ON "_services_v" USING btree ("parent_id");
  CREATE INDEX "_services_v_version_version__order_idx" ON "_services_v" USING btree ("version__order");
  CREATE INDEX "_services_v_version_version_name_idx" ON "_services_v" USING btree ("version_name");
  CREATE INDEX "_services_v_version_version_slug_idx" ON "_services_v" USING btree ("version_slug");
  CREATE INDEX "_services_v_version_version_updated_at_idx" ON "_services_v" USING btree ("version_updated_at");
  CREATE INDEX "_services_v_version_version_created_at_idx" ON "_services_v" USING btree ("version_created_at");
  CREATE INDEX "_services_v_created_at_idx" ON "_services_v" USING btree ("created_at");
  CREATE INDEX "_services_v_updated_at_idx" ON "_services_v" USING btree ("updated_at");
  CREATE INDEX "_services_v_rels_order_idx" ON "_services_v_rels" USING btree ("order");
  CREATE INDEX "_services_v_rels_parent_idx" ON "_services_v_rels" USING btree ("parent_id");
  CREATE INDEX "_services_v_rels_path_idx" ON "_services_v_rels" USING btree ("path");
  CREATE INDEX "_services_v_rels_users_id_idx" ON "_services_v_rels" USING btree ("users_id");
  CREATE INDEX "site_menu_order_idx" ON "site_menu" USING btree ("_order");
  CREATE INDEX "site_menu_parent_id_idx" ON "site_menu" USING btree ("_parent_id");
  CREATE INDEX "site_tiers_order_idx" ON "site_tiers" USING btree ("_order");
  CREATE INDEX "site_tiers_parent_id_idx" ON "site_tiers" USING btree ("_parent_id");
  CREATE INDEX "site_rels_order_idx" ON "site_rels" USING btree ("order");
  CREATE INDEX "site_rels_parent_idx" ON "site_rels" USING btree ("parent_id");
  CREATE INDEX "site_rels_path_idx" ON "site_rels" USING btree ("path");
  CREATE INDEX "site_rels_users_id_idx" ON "site_rels" USING btree ("users_id");
  CREATE INDEX "_site_v_version_menu_order_idx" ON "_site_v_version_menu" USING btree ("_order");
  CREATE INDEX "_site_v_version_menu_parent_id_idx" ON "_site_v_version_menu" USING btree ("_parent_id");
  CREATE INDEX "_site_v_version_tiers_order_idx" ON "_site_v_version_tiers" USING btree ("_order");
  CREATE INDEX "_site_v_version_tiers_parent_id_idx" ON "_site_v_version_tiers" USING btree ("_parent_id");
  CREATE INDEX "_site_v_created_at_idx" ON "_site_v" USING btree ("created_at");
  CREATE INDEX "_site_v_updated_at_idx" ON "_site_v" USING btree ("updated_at");
  CREATE INDEX "_site_v_rels_order_idx" ON "_site_v_rels" USING btree ("order");
  CREATE INDEX "_site_v_rels_parent_idx" ON "_site_v_rels" USING btree ("parent_id");
  CREATE INDEX "_site_v_rels_path_idx" ON "_site_v_rels" USING btree ("path");
  CREATE INDEX "_site_v_rels_users_id_idx" ON "_site_v_rels" USING btree ("users_id");
  CREATE INDEX "landing_before_and_after_comparisons_order_idx" ON "landing_before_and_after_comparisons" USING btree ("_order");
  CREATE INDEX "landing_before_and_after_comparisons_parent_id_idx" ON "landing_before_and_after_comparisons" USING btree ("_parent_id");
  CREATE INDEX "landing_before_and_after_comparisons_before_idx" ON "landing_before_and_after_comparisons" USING btree ("before_id");
  CREATE INDEX "landing_before_and_after_comparisons_after_idx" ON "landing_before_and_after_comparisons" USING btree ("after_id");
  CREATE INDEX "landing_services_groups_services_order_idx" ON "landing_services_groups_services" USING btree ("_order");
  CREATE INDEX "landing_services_groups_services_parent_id_idx" ON "landing_services_groups_services" USING btree ("_parent_id");
  CREATE INDEX "landing_services_groups_order_idx" ON "landing_services_groups" USING btree ("_order");
  CREATE INDEX "landing_services_groups_parent_id_idx" ON "landing_services_groups" USING btree ("_parent_id");
  CREATE INDEX "landing_how_it_works_steps_order_idx" ON "landing_how_it_works_steps" USING btree ("_order");
  CREATE INDEX "landing_how_it_works_steps_parent_id_idx" ON "landing_how_it_works_steps" USING btree ("_parent_id");
  CREATE INDEX "landing_how_it_works_how_it_works_before_idx" ON "landing" USING btree ("how_it_works_before_id");
  CREATE INDEX "landing_how_it_works_how_it_works_after_idx" ON "landing" USING btree ("how_it_works_after_id");
  CREATE INDEX "landing_rels_order_idx" ON "landing_rels" USING btree ("order");
  CREATE INDEX "landing_rels_parent_idx" ON "landing_rels" USING btree ("parent_id");
  CREATE INDEX "landing_rels_path_idx" ON "landing_rels" USING btree ("path");
  CREATE INDEX "landing_rels_media_id_idx" ON "landing_rels" USING btree ("media_id");
  CREATE INDEX "landing_rels_users_id_idx" ON "landing_rels" USING btree ("users_id");
  CREATE INDEX "_landing_v_version_before_and_after_comparisons_order_idx" ON "_landing_v_version_before_and_after_comparisons" USING btree ("_order");
  CREATE INDEX "_landing_v_version_before_and_after_comparisons_parent_id_idx" ON "_landing_v_version_before_and_after_comparisons" USING btree ("_parent_id");
  CREATE INDEX "_landing_v_version_before_and_after_comparisons_before_idx" ON "_landing_v_version_before_and_after_comparisons" USING btree ("before_id");
  CREATE INDEX "_landing_v_version_before_and_after_comparisons_after_idx" ON "_landing_v_version_before_and_after_comparisons" USING btree ("after_id");
  CREATE INDEX "_landing_v_version_services_groups_services_order_idx" ON "_landing_v_version_services_groups_services" USING btree ("_order");
  CREATE INDEX "_landing_v_version_services_groups_services_parent_id_idx" ON "_landing_v_version_services_groups_services" USING btree ("_parent_id");
  CREATE INDEX "_landing_v_version_services_groups_order_idx" ON "_landing_v_version_services_groups" USING btree ("_order");
  CREATE INDEX "_landing_v_version_services_groups_parent_id_idx" ON "_landing_v_version_services_groups" USING btree ("_parent_id");
  CREATE INDEX "_landing_v_version_how_it_works_steps_order_idx" ON "_landing_v_version_how_it_works_steps" USING btree ("_order");
  CREATE INDEX "_landing_v_version_how_it_works_steps_parent_id_idx" ON "_landing_v_version_how_it_works_steps" USING btree ("_parent_id");
  CREATE INDEX "_landing_v_version_how_it_works_version_how_it_works_bef_idx" ON "_landing_v" USING btree ("version_how_it_works_before_id");
  CREATE INDEX "_landing_v_version_how_it_works_version_how_it_works_aft_idx" ON "_landing_v" USING btree ("version_how_it_works_after_id");
  CREATE INDEX "_landing_v_created_at_idx" ON "_landing_v" USING btree ("created_at");
  CREATE INDEX "_landing_v_updated_at_idx" ON "_landing_v" USING btree ("updated_at");
  CREATE INDEX "_landing_v_rels_order_idx" ON "_landing_v_rels" USING btree ("order");
  CREATE INDEX "_landing_v_rels_parent_idx" ON "_landing_v_rels" USING btree ("parent_id");
  CREATE INDEX "_landing_v_rels_path_idx" ON "_landing_v_rels" USING btree ("path");
  CREATE INDEX "_landing_v_rels_media_id_idx" ON "_landing_v_rels" USING btree ("media_id");
  CREATE INDEX "_landing_v_rels_users_id_idx" ON "_landing_v_rels" USING btree ("users_id");
  CREATE INDEX "before_and_after_page_rels_order_idx" ON "before_and_after_page_rels" USING btree ("order");
  CREATE INDEX "before_and_after_page_rels_parent_idx" ON "before_and_after_page_rels" USING btree ("parent_id");
  CREATE INDEX "before_and_after_page_rels_path_idx" ON "before_and_after_page_rels" USING btree ("path");
  CREATE INDEX "before_and_after_page_rels_users_id_idx" ON "before_and_after_page_rels" USING btree ("users_id");
  CREATE INDEX "_before_and_after_page_v_created_at_idx" ON "_before_and_after_page_v" USING btree ("created_at");
  CREATE INDEX "_before_and_after_page_v_updated_at_idx" ON "_before_and_after_page_v" USING btree ("updated_at");
  CREATE INDEX "_before_and_after_page_v_rels_order_idx" ON "_before_and_after_page_v_rels" USING btree ("order");
  CREATE INDEX "_before_and_after_page_v_rels_parent_idx" ON "_before_and_after_page_v_rels" USING btree ("parent_id");
  CREATE INDEX "_before_and_after_page_v_rels_path_idx" ON "_before_and_after_page_v_rels" USING btree ("path");
  CREATE INDEX "_before_and_after_page_v_rels_users_id_idx" ON "_before_and_after_page_v_rels" USING btree ("users_id");
  CREATE INDEX "stores_page_rels_order_idx" ON "stores_page_rels" USING btree ("order");
  CREATE INDEX "stores_page_rels_parent_idx" ON "stores_page_rels" USING btree ("parent_id");
  CREATE INDEX "stores_page_rels_path_idx" ON "stores_page_rels" USING btree ("path");
  CREATE INDEX "stores_page_rels_users_id_idx" ON "stores_page_rels" USING btree ("users_id");
  CREATE INDEX "_stores_page_v_created_at_idx" ON "_stores_page_v" USING btree ("created_at");
  CREATE INDEX "_stores_page_v_updated_at_idx" ON "_stores_page_v" USING btree ("updated_at");
  CREATE INDEX "_stores_page_v_rels_order_idx" ON "_stores_page_v_rels" USING btree ("order");
  CREATE INDEX "_stores_page_v_rels_parent_idx" ON "_stores_page_v_rels" USING btree ("parent_id");
  CREATE INDEX "_stores_page_v_rels_path_idx" ON "_stores_page_v_rels" USING btree ("path");
  CREATE INDEX "_stores_page_v_rels_users_id_idx" ON "_stores_page_v_rels" USING btree ("users_id");
  CREATE INDEX "links_page_more_links_order_idx" ON "links_page_more_links" USING btree ("_order");
  CREATE INDEX "links_page_more_links_parent_id_idx" ON "links_page_more_links" USING btree ("_parent_id");
  CREATE INDEX "links_page_rels_order_idx" ON "links_page_rels" USING btree ("order");
  CREATE INDEX "links_page_rels_parent_idx" ON "links_page_rels" USING btree ("parent_id");
  CREATE INDEX "links_page_rels_path_idx" ON "links_page_rels" USING btree ("path");
  CREATE INDEX "links_page_rels_users_id_idx" ON "links_page_rels" USING btree ("users_id");
  CREATE INDEX "_links_page_v_version_more_links_order_idx" ON "_links_page_v_version_more_links" USING btree ("_order");
  CREATE INDEX "_links_page_v_version_more_links_parent_id_idx" ON "_links_page_v_version_more_links" USING btree ("_parent_id");
  CREATE INDEX "_links_page_v_created_at_idx" ON "_links_page_v" USING btree ("created_at");
  CREATE INDEX "_links_page_v_updated_at_idx" ON "_links_page_v" USING btree ("updated_at");
  CREATE INDEX "_links_page_v_rels_order_idx" ON "_links_page_v_rels" USING btree ("order");
  CREATE INDEX "_links_page_v_rels_parent_idx" ON "_links_page_v_rels" USING btree ("parent_id");
  CREATE INDEX "_links_page_v_rels_path_idx" ON "_links_page_v_rels" USING btree ("path");
  CREATE INDEX "_links_page_v_rels_users_id_idx" ON "_links_page_v_rels" USING btree ("users_id");
  CREATE INDEX "member_page_rules_rows_order_idx" ON "member_page_rules_rows" USING btree ("_order");
  CREATE INDEX "member_page_rules_rows_parent_id_idx" ON "member_page_rules_rows" USING btree ("_parent_id");
  CREATE INDEX "member_page_rels_order_idx" ON "member_page_rels" USING btree ("order");
  CREATE INDEX "member_page_rels_parent_idx" ON "member_page_rels" USING btree ("parent_id");
  CREATE INDEX "member_page_rels_path_idx" ON "member_page_rels" USING btree ("path");
  CREATE INDEX "member_page_rels_users_id_idx" ON "member_page_rels" USING btree ("users_id");
  CREATE INDEX "_member_page_v_version_rules_rows_order_idx" ON "_member_page_v_version_rules_rows" USING btree ("_order");
  CREATE INDEX "_member_page_v_version_rules_rows_parent_id_idx" ON "_member_page_v_version_rules_rows" USING btree ("_parent_id");
  CREATE INDEX "_member_page_v_created_at_idx" ON "_member_page_v" USING btree ("created_at");
  CREATE INDEX "_member_page_v_updated_at_idx" ON "_member_page_v" USING btree ("updated_at");
  CREATE INDEX "_member_page_v_rels_order_idx" ON "_member_page_v_rels" USING btree ("order");
  CREATE INDEX "_member_page_v_rels_parent_idx" ON "_member_page_v_rels" USING btree ("parent_id");
  CREATE INDEX "_member_page_v_rels_path_idx" ON "_member_page_v_rels" USING btree ("path");
  CREATE INDEX "_member_page_v_rels_users_id_idx" ON "_member_page_v_rels" USING btree ("users_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_services_id_idx" ON "payload_locked_documents_rels" USING btree ("services_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "home" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar NOT NULL,
  	"photo_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "home_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_home_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_headline" varchar NOT NULL,
  	"version_photo_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_home_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  ALTER TABLE "services_comparisons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "services" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "services_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v_version_comparisons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_menu" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_tiers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_v_version_menu" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_v_version_tiers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "landing_before_and_after_comparisons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "landing_services_groups_services" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "landing_services_groups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "landing_how_it_works_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "landing" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "landing_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_landing_v_version_before_and_after_comparisons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_landing_v_version_services_groups_services" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_landing_v_version_services_groups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_landing_v_version_how_it_works_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_landing_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_landing_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "before_and_after_page" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "before_and_after_page_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_before_and_after_page_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_before_and_after_page_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "stores_page" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "stores_page_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_stores_page_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_stores_page_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "links_page_more_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "links_page" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "links_page_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_links_page_v_version_more_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_links_page_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_links_page_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "member_page_rules_rows" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "member_page" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "member_page_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_member_page_v_version_rules_rows" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_member_page_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_member_page_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "services_comparisons" CASCADE;
  DROP TABLE "services" CASCADE;
  DROP TABLE "services_rels" CASCADE;
  DROP TABLE "_services_v_version_comparisons" CASCADE;
  DROP TABLE "_services_v" CASCADE;
  DROP TABLE "_services_v_rels" CASCADE;
  DROP TABLE "site_menu" CASCADE;
  DROP TABLE "site_tiers" CASCADE;
  DROP TABLE "site" CASCADE;
  DROP TABLE "site_rels" CASCADE;
  DROP TABLE "_site_v_version_menu" CASCADE;
  DROP TABLE "_site_v_version_tiers" CASCADE;
  DROP TABLE "_site_v" CASCADE;
  DROP TABLE "_site_v_rels" CASCADE;
  DROP TABLE "landing_before_and_after_comparisons" CASCADE;
  DROP TABLE "landing_services_groups_services" CASCADE;
  DROP TABLE "landing_services_groups" CASCADE;
  DROP TABLE "landing_how_it_works_steps" CASCADE;
  DROP TABLE "landing" CASCADE;
  DROP TABLE "landing_rels" CASCADE;
  DROP TABLE "_landing_v_version_before_and_after_comparisons" CASCADE;
  DROP TABLE "_landing_v_version_services_groups_services" CASCADE;
  DROP TABLE "_landing_v_version_services_groups" CASCADE;
  DROP TABLE "_landing_v_version_how_it_works_steps" CASCADE;
  DROP TABLE "_landing_v" CASCADE;
  DROP TABLE "_landing_v_rels" CASCADE;
  DROP TABLE "before_and_after_page" CASCADE;
  DROP TABLE "before_and_after_page_rels" CASCADE;
  DROP TABLE "_before_and_after_page_v" CASCADE;
  DROP TABLE "_before_and_after_page_v_rels" CASCADE;
  DROP TABLE "stores_page" CASCADE;
  DROP TABLE "stores_page_rels" CASCADE;
  DROP TABLE "_stores_page_v" CASCADE;
  DROP TABLE "_stores_page_v_rels" CASCADE;
  DROP TABLE "links_page_more_links" CASCADE;
  DROP TABLE "links_page" CASCADE;
  DROP TABLE "links_page_rels" CASCADE;
  DROP TABLE "_links_page_v_version_more_links" CASCADE;
  DROP TABLE "_links_page_v" CASCADE;
  DROP TABLE "_links_page_v_rels" CASCADE;
  DROP TABLE "member_page_rules_rows" CASCADE;
  DROP TABLE "member_page" CASCADE;
  DROP TABLE "member_page_rels" CASCADE;
  DROP TABLE "_member_page_v_version_rules_rows" CASCADE;
  DROP TABLE "_member_page_v" CASCADE;
  DROP TABLE "_member_page_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_services_fk";
  
  DROP INDEX "payload_locked_documents_rels_services_id_idx";
  ALTER TABLE "media" ALTER COLUMN "prefix" SET DEFAULT 'dev/site/media';
  ALTER TABLE "_media_v" ALTER COLUMN "version_prefix" SET DEFAULT 'dev/site/media';
  ALTER TABLE "home" ADD CONSTRAINT "home_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_rels" ADD CONSTRAINT "home_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_rels" ADD CONSTRAINT "home_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v" ADD CONSTRAINT "_home_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_v_rels" ADD CONSTRAINT "_home_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_home_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_rels" ADD CONSTRAINT "_home_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_photo_idx" ON "home" USING btree ("photo_id");
  CREATE INDEX "home_rels_order_idx" ON "home_rels" USING btree ("order");
  CREATE INDEX "home_rels_parent_idx" ON "home_rels" USING btree ("parent_id");
  CREATE INDEX "home_rels_path_idx" ON "home_rels" USING btree ("path");
  CREATE INDEX "home_rels_users_id_idx" ON "home_rels" USING btree ("users_id");
  CREATE INDEX "_home_v_version_version_photo_idx" ON "_home_v" USING btree ("version_photo_id");
  CREATE INDEX "_home_v_created_at_idx" ON "_home_v" USING btree ("created_at");
  CREATE INDEX "_home_v_updated_at_idx" ON "_home_v" USING btree ("updated_at");
  CREATE INDEX "_home_v_rels_order_idx" ON "_home_v_rels" USING btree ("order");
  CREATE INDEX "_home_v_rels_parent_idx" ON "_home_v_rels" USING btree ("parent_id");
  CREATE INDEX "_home_v_rels_path_idx" ON "_home_v_rels" USING btree ("path");
  CREATE INDEX "_home_v_rels_users_id_idx" ON "_home_v_rels" USING btree ("users_id");
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "services_id";`)
}
