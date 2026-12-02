ALTER TABLE "profiles" ADD COLUMN "cv_analysis" jsonb;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "cv_analyzed_at" timestamp with time zone;