CREATE TYPE "public"."job_source" AS ENUM('gupy', 'greenhouse', 'lever');--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" "job_source" NOT NULL,
	"external_id" text NOT NULL,
	"title" text NOT NULL,
	"company" text NOT NULL,
	"location" text,
	"workplace_type" text,
	"description" text NOT NULL,
	"url" text NOT NULL,
	"published_at" timestamp with time zone,
	"skills" text[] DEFAULT '{}' NOT NULL,
	"area" text NOT NULL,
	"is_international" boolean DEFAULT false NOT NULL,
	"content_hash" text NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jobs_source_external_id_unique" UNIQUE("source","external_id")
);
--> statement-breakpoint
ALTER TABLE "jobs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "jobs: leitura pública" ON "jobs" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);