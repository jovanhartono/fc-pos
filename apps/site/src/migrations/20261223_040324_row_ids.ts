import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { migrateSQLRowIDs } from '@payloadcms/db-postgres/migration-utils'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await migrateSQLRowIDs({ db, plan: {
    "createStatements": [
      "CREATE TABLE \"__payload_rows_1\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"brand\" varchar,\n\t\"sentence\" varchar,\n\t\"before_id\" integer,\n\t\"after_id\" integer,\n\t\"_uuid\" varchar\n);\n",
      "CREATE TABLE \"__payload_rows_3\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"created_at\" timestamp(3) with time zone,\n\t\"expires_at\" timestamp(3) with time zone NOT NULL,\n\t\"refresh_count\" numeric,\n\t\"refreshed_at\" timestamp(3) with time zone,\n\t\"label\" varchar,\n\t\"type\" varchar,\n\t\"metadata\" jsonb,\n\t\"_uuid\" varchar NOT NULL\n);\n",
      "CREATE TABLE \"__payload_rows_5\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"label\" varchar NOT NULL,\n\t\"href\" varchar NOT NULL,\n\t\"_uuid\" varchar\n);\n",
      "CREATE TABLE \"__payload_rows_7\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"name\" varchar NOT NULL,\n\t\"reached_at\" varchar NOT NULL,\n\t\"points_percent\" numeric NOT NULL,\n\t\"birthday_reward\" varchar NOT NULL,\n\t\"_uuid\" varchar\n);\n",
      "CREATE TABLE \"__payload_rows_9\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"service\" varchar NOT NULL,\n\t\"sentence\" varchar NOT NULL,\n\t\"before_id\" integer,\n\t\"after_id\" integer,\n\t\"_uuid\" varchar\n);\n",
      "CREATE TABLE \"__payload_rows_11\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"title\" varchar NOT NULL,\n\t\"_uuid\" varchar\n);\n",
      "CREATE TABLE \"__payload_rows_13\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"name\" varchar NOT NULL,\n\t\"_uuid\" varchar\n);\n",
      "CREATE TABLE \"__payload_rows_15\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"title\" varchar NOT NULL,\n\t\"sentence\" varchar NOT NULL,\n\t\"_uuid\" varchar\n);\n",
      "CREATE TABLE \"__payload_rows_17\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"label\" varchar NOT NULL,\n\t\"href\" varchar NOT NULL,\n\t\"not_open_yet\" boolean DEFAULT false,\n\t\"_uuid\" varchar\n);\n",
      "CREATE TABLE \"__payload_rows_19\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"label\" varchar NOT NULL,\n\t\"text\" varchar NOT NULL,\n\t\"_uuid\" varchar\n);\n",
      "ALTER TABLE \"__payload_rows_1\" ADD CONSTRAINT \"services_comparisons_before_id_media_id_fk\" FOREIGN KEY (\"before_id\") REFERENCES \"public\".\"media\"(\"id\") ON DELETE set null ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_1\" ADD CONSTRAINT \"services_comparisons_after_id_media_id_fk\" FOREIGN KEY (\"after_id\") REFERENCES \"public\".\"media\"(\"id\") ON DELETE set null ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_1\" ADD CONSTRAINT \"services_comparisons_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"services\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_3\" ADD CONSTRAINT \"users_sessions_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"users\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_5\" ADD CONSTRAINT \"site_menu_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"site\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_7\" ADD CONSTRAINT \"site_tiers_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"site\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_9\" ADD CONSTRAINT \"landing_before_and_after_comparisons_before_id_media_id_fk\" FOREIGN KEY (\"before_id\") REFERENCES \"public\".\"media\"(\"id\") ON DELETE set null ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_9\" ADD CONSTRAINT \"landing_before_and_after_comparisons_after_id_media_id_fk\" FOREIGN KEY (\"after_id\") REFERENCES \"public\".\"media\"(\"id\") ON DELETE set null ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_9\" ADD CONSTRAINT \"landing_before_and_after_comparisons_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"landing\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_11\" ADD CONSTRAINT \"landing_services_groups_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"landing\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_13\" ADD CONSTRAINT \"landing_services_groups_services_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"__payload_rows_11\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_15\" ADD CONSTRAINT \"landing_how_it_works_steps_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"landing\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_17\" ADD CONSTRAINT \"links_page_more_links_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"links_page\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_19\" ADD CONSTRAINT \"member_page_rules_rows_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"member_page\"(\"id\") ON DELETE cascade ON UPDATE no action;"
    ],
    "dialect": "postgresql",
    "idType": "number",
    "indexStatements": [
      "CREATE INDEX \"services_comparisons_order_idx\" ON \"services_comparisons\" USING btree (\"_order\");",
      "CREATE INDEX \"services_comparisons_parent_id_idx\" ON \"services_comparisons\" USING btree (\"_parent_id\");",
      "CREATE INDEX \"services_comparisons_before_idx\" ON \"services_comparisons\" USING btree (\"before_id\");",
      "CREATE INDEX \"services_comparisons_after_idx\" ON \"services_comparisons\" USING btree (\"after_id\");",
      "CREATE UNIQUE INDEX \"services_comparisons_parent_uuid_idx\" ON \"services_comparisons\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"users_sessions_order_idx\" ON \"users_sessions\" USING btree (\"_order\");",
      "CREATE INDEX \"users_sessions_parent_id_idx\" ON \"users_sessions\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"users_sessions_parent_uuid_idx\" ON \"users_sessions\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"site_menu_order_idx\" ON \"site_menu\" USING btree (\"_order\");",
      "CREATE INDEX \"site_menu_parent_id_idx\" ON \"site_menu\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"site_menu_parent_uuid_idx\" ON \"site_menu\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"site_tiers_order_idx\" ON \"site_tiers\" USING btree (\"_order\");",
      "CREATE INDEX \"site_tiers_parent_id_idx\" ON \"site_tiers\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"site_tiers_parent_uuid_idx\" ON \"site_tiers\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"landing_before_and_after_comparisons_order_idx\" ON \"landing_before_and_after_comparisons\" USING btree (\"_order\");",
      "CREATE INDEX \"landing_before_and_after_comparisons_parent_id_idx\" ON \"landing_before_and_after_comparisons\" USING btree (\"_parent_id\");",
      "CREATE INDEX \"landing_before_and_after_comparisons_before_idx\" ON \"landing_before_and_after_comparisons\" USING btree (\"before_id\");",
      "CREATE INDEX \"landing_before_and_after_comparisons_after_idx\" ON \"landing_before_and_after_comparisons\" USING btree (\"after_id\");",
      "CREATE UNIQUE INDEX \"landing_before_and_after_comparisons_parent_uuid_idx\" ON \"landing_before_and_after_comparisons\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"landing_services_groups_services_order_idx\" ON \"landing_services_groups_services\" USING btree (\"_order\");",
      "CREATE INDEX \"landing_services_groups_services_parent_id_idx\" ON \"landing_services_groups_services\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"landing_services_groups_services_parent_uuid_idx\" ON \"landing_services_groups_services\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"landing_services_groups_order_idx\" ON \"landing_services_groups\" USING btree (\"_order\");",
      "CREATE INDEX \"landing_services_groups_parent_id_idx\" ON \"landing_services_groups\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"landing_services_groups_parent_uuid_idx\" ON \"landing_services_groups\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"landing_how_it_works_steps_order_idx\" ON \"landing_how_it_works_steps\" USING btree (\"_order\");",
      "CREATE INDEX \"landing_how_it_works_steps_parent_id_idx\" ON \"landing_how_it_works_steps\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"landing_how_it_works_steps_parent_uuid_idx\" ON \"landing_how_it_works_steps\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"links_page_more_links_order_idx\" ON \"links_page_more_links\" USING btree (\"_order\");",
      "CREATE INDEX \"links_page_more_links_parent_id_idx\" ON \"links_page_more_links\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"links_page_more_links_parent_uuid_idx\" ON \"links_page_more_links\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"member_page_rules_rows_order_idx\" ON \"member_page_rules_rows\" USING btree (\"_order\");",
      "CREATE INDEX \"member_page_rules_rows_parent_id_idx\" ON \"member_page_rules_rows\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"member_page_rules_rows_parent_uuid_idx\" ON \"member_page_rules_rows\" USING btree (\"_parent_id\",\"_uuid\");"
    ],
    "tables": [
      {
        "name": "services_comparisons",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "brand",
          "sentence",
          "before_id",
          "after_id",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.services_comparisons",
        "knownIndexes": [
          "services_comparisons_order_idx",
          "services_comparisons_parent_id_idx",
          "services_comparisons_before_idx",
          "services_comparisons_after_idx"
        ],
        "mapping": "__payload_row_map_0",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_1"
      },
      {
        "name": "users_sessions",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "created_at",
          "expires_at",
          "refresh_count",
          "refreshed_at",
          "label",
          "type",
          "metadata",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.users_sessions",
        "knownIndexes": [
          "users_sessions_order_idx",
          "users_sessions_parent_id_idx"
        ],
        "mapping": "__payload_row_map_2",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_3"
      },
      {
        "name": "site_menu",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "label",
          "href",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.site_menu",
        "knownIndexes": [
          "site_menu_order_idx",
          "site_menu_parent_id_idx"
        ],
        "mapping": "__payload_row_map_4",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_5"
      },
      {
        "name": "site_tiers",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "name",
          "reached_at",
          "points_percent",
          "birthday_reward",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.site_tiers",
        "knownIndexes": [
          "site_tiers_order_idx",
          "site_tiers_parent_id_idx"
        ],
        "mapping": "__payload_row_map_6",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_7"
      },
      {
        "name": "landing_before_and_after_comparisons",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "service",
          "sentence",
          "before_id",
          "after_id",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.landing_before_and_after_comparisons",
        "knownIndexes": [
          "landing_before_and_after_comparisons_order_idx",
          "landing_before_and_after_comparisons_parent_id_idx",
          "landing_before_and_after_comparisons_before_idx",
          "landing_before_and_after_comparisons_after_idx"
        ],
        "mapping": "__payload_row_map_8",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_9"
      },
      {
        "name": "landing_services_groups",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "title",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.landing_services_groups",
        "knownIndexes": [
          "landing_services_groups_order_idx",
          "landing_services_groups_parent_id_idx"
        ],
        "mapping": "__payload_row_map_10",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_11"
      },
      {
        "name": "landing_services_groups_services",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "name",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [
          {
            "column": "_parent_id",
            "target": "public.landing_services_groups"
          }
        ],
        "key": "public.landing_services_groups_services",
        "knownIndexes": [
          "landing_services_groups_services_order_idx",
          "landing_services_groups_services_parent_id_idx"
        ],
        "mapping": "__payload_row_map_12",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_13"
      },
      {
        "name": "landing_how_it_works_steps",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "title",
          "sentence",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.landing_how_it_works_steps",
        "knownIndexes": [
          "landing_how_it_works_steps_order_idx",
          "landing_how_it_works_steps_parent_id_idx"
        ],
        "mapping": "__payload_row_map_14",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_15"
      },
      {
        "name": "links_page_more_links",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "label",
          "href",
          "not_open_yet",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.links_page_more_links",
        "knownIndexes": [
          "links_page_more_links_order_idx",
          "links_page_more_links_parent_id_idx"
        ],
        "mapping": "__payload_row_map_16",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_17"
      },
      {
        "name": "member_page_rules_rows",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "label",
          "text",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.member_page_rules_rows",
        "knownIndexes": [
          "member_page_rules_rows_order_idx",
          "member_page_rules_rows_parent_id_idx"
        ],
        "mapping": "__payload_row_map_18",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_19"
      }
    ]
  } })
}

// Payload writes no way back. Left empty, a rollback would look done while the
// older Payload still can't sign anyone in to the admin.
export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error("row_ids can't be undone. Restore the site database from a backup.")
}
