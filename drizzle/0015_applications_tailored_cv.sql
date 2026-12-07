ALTER TABLE "applications" ADD COLUMN "tailored_cv" text;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "tailored_cv_generated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "project_url" text;