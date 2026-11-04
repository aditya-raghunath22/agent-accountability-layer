CREATE TABLE "agents" (
	"tenant_id" text NOT NULL,
	"agent_id" text NOT NULL,
	"name" text NOT NULL,
	"platform" text NOT NULL,
	"platform_label" text NOT NULL,
	"owner_person_id" text NOT NULL,
	"business_unit" text NOT NULL,
	"cost_centre" text NOT NULL,
	"workflow" text NOT NULL,
	"role" text NOT NULL,
	"description" text NOT NULL,
	CONSTRAINT "agents_tenant_id_agent_id_pk" PRIMARY KEY("tenant_id","agent_id")
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"object_type" text NOT NULL,
	"object_id" text NOT NULL,
	"detail" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "collectors" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"name" text NOT NULL,
	"location" text,
	"token_hash" text NOT NULL,
	"token_prefix" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone,
	"last_version" text,
	CONSTRAINT "collectors_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"tenant_id" text NOT NULL,
	"event_id" text NOT NULL,
	"source_system" text NOT NULL,
	"event_type" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"batch_id" text NOT NULL,
	"agent_id" text,
	"run_id" text,
	"payload" jsonb NOT NULL,
	CONSTRAINT "events_tenant_id_event_id_pk" PRIMARY KEY("tenant_id","event_id")
);
--> statement-breakpoint
CREATE TABLE "exception_reviews" (
	"tenant_id" text NOT NULL,
	"exception_key" text NOT NULL,
	"status" text NOT NULL,
	"note" text,
	"reviewer" text NOT NULL,
	"reviewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exception_reviews_tenant_id_exception_key_pk" PRIMARY KEY("tenant_id","exception_key")
);
--> statement-breakpoint
CREATE TABLE "exceptions" (
	"tenant_id" text NOT NULL,
	"exception_key" text NOT NULL,
	"type" text NOT NULL,
	"severity" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"agent_id" text,
	"run_id" text,
	"detected_at" timestamp with time zone NOT NULL,
	"evidence" jsonb NOT NULL,
	CONSTRAINT "exceptions_tenant_id_exception_key_pk" PRIMARY KEY("tenant_id","exception_key")
);
--> statement-breakpoint
CREATE TABLE "ingest_batches" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"collector_id" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"event_count" integer NOT NULL,
	"accepted" integer NOT NULL,
	"duplicates" integer NOT NULL,
	"rejected" integer NOT NULL,
	"payload_digest" text NOT NULL,
	"collector_version" text
);
--> statement-breakpoint
CREATE TABLE "mandate_checks" (
	"id" serial PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"agent_id" text NOT NULL,
	"mandate_version" integer NOT NULL,
	"run_id" text NOT NULL,
	"event_id" text,
	"rule_type" text NOT NULL,
	"result" text NOT NULL,
	"detail" text NOT NULL,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mandates" (
	"id" serial PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"agent_id" text NOT NULL,
	"version" integer NOT NULL,
	"autonomy_level" text NOT NULL,
	"rules" jsonb NOT NULL,
	"note" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "people" (
	"tenant_id" text NOT NULL,
	"person_id" text NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	CONSTRAINT "people_tenant_id_person_id_pk" PRIMARY KEY("tenant_id","person_id")
);
--> statement-breakpoint
CREATE TABLE "reconcile_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone NOT NULL,
	"duration_ms" integer NOT NULL,
	"metrics_version" text NOT NULL,
	"events_processed" integer NOT NULL,
	"runs_built" integer NOT NULL,
	"exceptions_found" integer NOT NULL,
	"stats" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "run_steps" (
	"tenant_id" text NOT NULL,
	"root_run_id" text NOT NULL,
	"seq" integer NOT NULL,
	"run_id" text,
	"depth" integer NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"kind" text NOT NULL,
	"lane" text NOT NULL,
	"source_system" text NOT NULL,
	"event_id" text NOT NULL,
	"title" text NOT NULL,
	"tool_id" text,
	"operation_class" text,
	"object_label" text,
	"claimed_result" text,
	"evidence_status" text NOT NULL,
	"evidence_event_id" text,
	"evidence_source" text,
	"evidence_at" timestamp with time zone,
	"link_method" text,
	"link_confidence" double precision,
	"identity" text,
	"identity_type" text,
	"cost" double precision,
	"details" jsonb NOT NULL,
	CONSTRAINT "run_steps_tenant_id_root_run_id_seq_pk" PRIMARY KEY("tenant_id","root_run_id","seq")
);
--> statement-breakpoint
CREATE TABLE "runs" (
	"tenant_id" text NOT NULL,
	"run_id" text NOT NULL,
	"root_run_id" text NOT NULL,
	"parent_run_id" text,
	"agent_id" text NOT NULL,
	"agent_version" text,
	"platform" text,
	"entity" text,
	"initiating_user" text,
	"effective_identity" text,
	"identity_type" text,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"week" text NOT NULL,
	"month" text NOT NULL,
	"runtime_status" text NOT NULL,
	"outcome" text NOT NULL,
	"outcome_at" timestamp with time zone,
	"completed" boolean NOT NULL,
	"invoice_key" text,
	"vendor_ref" text,
	"amount_eur" double precision,
	"invoice_class" text,
	"erp_doc_ref" text,
	"cost_metered" double precision NOT NULL,
	"cost_allocated" double precision NOT NULL,
	"cost_total" double precision NOT NULL,
	"workflow_cost" double precision NOT NULL,
	"model_calls" integer NOT NULL,
	"tool_calls" integer NOT NULL,
	"writes_claimed" integer NOT NULL,
	"writes_confirmed" integer NOT NULL,
	"coverage" double precision,
	"confidence" double precision,
	"confidence_label" text NOT NULL,
	"policy_approval" boolean NOT NULL,
	"human_takeover" boolean NOT NULL,
	"exception_count" integer NOT NULL,
	"mandate_fails" integer NOT NULL,
	"mandate_warns" integer NOT NULL,
	"cycle_minutes" double precision,
	"child_run_ids" jsonb NOT NULL,
	CONSTRAINT "runs_tenant_id_run_id_pk" PRIMARY KEY("tenant_id","run_id")
);
--> statement-breakpoint
CREATE TABLE "tenants" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agents" ADD CONSTRAINT "agents_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collectors" ADD CONSTRAINT "collectors_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingest_batches" ADD CONSTRAINT "ingest_batches_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mandates" ADD CONSTRAINT "mandates_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "people" ADD CONSTRAINT "people_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_log_tenant_time" ON "audit_log" USING btree ("tenant_id","at");--> statement-breakpoint
CREATE INDEX "events_tenant_time" ON "events" USING btree ("tenant_id","occurred_at");--> statement-breakpoint
CREATE INDEX "events_tenant_run" ON "events" USING btree ("tenant_id","run_id");--> statement-breakpoint
CREATE INDEX "mandate_checks_agent" ON "mandate_checks" USING btree ("tenant_id","agent_id","rule_type");--> statement-breakpoint
CREATE UNIQUE INDEX "mandates_agent_version" ON "mandates" USING btree ("tenant_id","agent_id","version");--> statement-breakpoint
CREATE INDEX "runs_agent_time" ON "runs" USING btree ("tenant_id","agent_id","started_at");