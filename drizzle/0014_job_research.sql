CREATE TYPE "public"."research_mode" AS ENUM('web', 'colado');--> statement-breakpoint
CREATE TABLE "job_research" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"job_id" uuid NOT NULL,
	"mode" "research_mode" NOT NULL,
	"result" jsonb NOT NULL,
	"sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_research_user_id_job_id_unique" UNIQUE("user_id","job_id")
);
--> statement-breakpoint
ALTER TABLE "job_research" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "job_research" ADD CONSTRAINT "job_research_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_research" ADD CONSTRAINT "job_research_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "job_research: dono lê" ON "job_research" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("job_research"."user_id" = (select auth.uid()));