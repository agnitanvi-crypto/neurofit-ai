


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE EXTENSION IF NOT EXISTS "pg_cron" WITH SCHEMA "pg_catalog";






CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA "extensions";






COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "public"."notification_type" AS ENUM (
    'info',
    'success',
    'warning',
    'error'
);


ALTER TYPE "public"."notification_type" OWNER TO "postgres";


CREATE TYPE "public"."reminder_type" AS ENUM (
    'workout',
    'medication',
    'checkup',
    'nutrition',
    'sleep',
    'hydration'
);


ALTER TYPE "public"."reminder_type" OWNER TO "postgres";


CREATE TYPE "public"."risk_level" AS ENUM (
    'low',
    'moderate',
    'high',
    'critical'
);


ALTER TYPE "public"."risk_level" OWNER TO "postgres";


CREATE TYPE "public"."risk_type" AS ENUM (
    'hypertension',
    'diabetes',
    'cardiovascular',
    'sleep_disorder',
    'obesity'
);


ALTER TYPE "public"."risk_type" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cleanup_old_notifications"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.notifications
    WHERE created_at < NOW() - INTERVAL '60 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;


ALTER FUNCTION "public"."cleanup_old_notifications"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."cleanup_old_notifications"() IS 'Deletes notifications older than 60 days. Run this via cron job daily.';



CREATE OR REPLACE FUNCTION "public"."cleanup_old_rate_limits"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    DELETE FROM public.rate_limits
    WHERE window_start < NOW() - INTERVAL '1 hour';
END;
$$;


ALTER FUNCTION "public"."cleanup_old_rate_limits"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_unread_notification_count"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    unread_count INTEGER;
BEGIN
    SELECT COUNT(*)
    INTO unread_count
    FROM public.notifications
    WHERE 
        user_id = auth.uid()
        AND read = FALSE;
    
    RETURN unread_count;
END;
$$;


ALTER FUNCTION "public"."get_unread_notification_count"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_unread_notification_count"() IS 'Returns count of unread notifications for the current user';



CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, date_of_birth, age, gender, height_cm, weight_kg)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
        NEW.email,
        (NEW.raw_user_meta_data->>'date_of_birth')::DATE,
        (NEW.raw_user_meta_data->>'age')::INTEGER,
        NEW.raw_user_meta_data->>'gender',
        (NEW.raw_user_meta_data->>'height_cm')::NUMERIC(5,2),
        (NEW.raw_user_meta_data->>'weight_kg')::NUMERIC(5,2)
    );
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_all_notifications_read"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    updated_count INTEGER;
BEGIN
    UPDATE public.notifications
    SET 
        read = TRUE,
        read_at = NOW()
    WHERE 
        user_id = auth.uid()
        AND read = FALSE;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RETURN updated_count;
END;
$$;


ALTER FUNCTION "public"."mark_all_notifications_read"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."mark_all_notifications_read"() IS 'Marks all unread notifications as read for the current user';



CREATE OR REPLACE FUNCTION "public"."mark_notification_read"("notification_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    UPDATE public.notifications
    SET 
        read = TRUE,
        read_at = NOW()
    WHERE 
        id = notification_id 
        AND user_id = auth.uid()
        AND read = FALSE;
END;
$$;


ALTER FUNCTION "public"."mark_notification_read"("notification_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."mark_notification_read"("notification_id" "uuid") IS 'Marks a specific notification as read for the current user';



CREATE OR REPLACE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_notification_read_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    IF NEW.read = TRUE AND OLD.read = FALSE THEN
        NEW.read_at = NOW();
    END IF;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."set_notification_read_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_rate_limits_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_rate_limits_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."activities" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "activity_type" "text" NOT NULL,
    "title" "text" NOT NULL,
    "duration_minutes" integer NOT NULL,
    "calories_burned" integer,
    "distance_km" numeric(10,2),
    "steps" integer,
    "intensity" "text",
    "notes" "text",
    "started_at" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "activities_activity_type_check" CHECK (("activity_type" = ANY (ARRAY['running'::"text", 'cycling'::"text", 'swimming'::"text", 'walking'::"text", 'gym'::"text", 'yoga'::"text", 'sports'::"text", 'other'::"text"]))),
    CONSTRAINT "activities_intensity_check" CHECK (("intensity" = ANY (ARRAY['low'::"text", 'moderate'::"text", 'high'::"text", 'very_high'::"text"])))
);


ALTER TABLE "public"."activities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ai_insights" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "insight_type" "text" NOT NULL,
    "title" "text" NOT NULL,
    "content" "text" NOT NULL,
    "score" integer,
    "priority" "text",
    "metadata" "jsonb",
    "is_read" boolean DEFAULT false,
    "generated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "ai_insights_insight_type_check" CHECK (("insight_type" = ANY (ARRAY['health_score'::"text", 'risk_assessment'::"text", 'recommendation'::"text", 'achievement'::"text", 'alert'::"text"]))),
    CONSTRAINT "ai_insights_priority_check" CHECK (("priority" = ANY (ARRAY['low'::"text", 'medium'::"text", 'high'::"text", 'urgent'::"text"]))),
    CONSTRAINT "ai_insights_score_check" CHECK ((("score" >= 0) AND ("score" <= 100)))
);


ALTER TABLE "public"."ai_insights" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."daily_activity_summary" AS
 SELECT "user_id",
    "date"("started_at") AS "activity_date",
    "count"(*) AS "total_activities",
    "sum"("duration_minutes") AS "total_duration_minutes",
    "sum"("calories_burned") AS "total_calories_burned",
    "sum"("steps") AS "total_steps",
    "sum"("distance_km") AS "total_distance_km"
   FROM "public"."activities"
  GROUP BY "user_id", ("date"("started_at"));


ALTER VIEW "public"."daily_activity_summary" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."nutrition" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "meal_type" "text" NOT NULL,
    "meal_name" "text" NOT NULL,
    "calories" integer NOT NULL,
    "protein_g" numeric(10,2),
    "carbs_g" numeric(10,2),
    "fat_g" numeric(10,2),
    "fiber_g" numeric(10,2),
    "notes" "text",
    "consumed_at" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "nutrition_meal_type_check" CHECK (("meal_type" = ANY (ARRAY['breakfast'::"text", 'lunch'::"text", 'dinner'::"text", 'snack'::"text"])))
);


ALTER TABLE "public"."nutrition" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."daily_nutrition_summary" AS
 SELECT "user_id",
    "date"("consumed_at") AS "nutrition_date",
    "count"(*) AS "total_meals",
    "sum"("calories") AS "total_calories",
    "sum"("protein_g") AS "total_protein_g",
    "sum"("carbs_g") AS "total_carbs_g",
    "sum"("fat_g") AS "total_fat_g",
    "sum"("fiber_g") AS "total_fiber_g"
   FROM "public"."nutrition"
  GROUP BY "user_id", ("date"("consumed_at"));


ALTER VIEW "public"."daily_nutrition_summary" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."goals" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "goal_type" "text" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "target_value" numeric(10,2) NOT NULL,
    "current_value" numeric(10,2) DEFAULT 0,
    "unit" "text" NOT NULL,
    "start_date" "date" NOT NULL,
    "target_date" "date" NOT NULL,
    "status" "text" DEFAULT 'active'::"text",
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "goals_goal_type_check" CHECK (("goal_type" = ANY (ARRAY['weight_loss'::"text", 'weight_gain'::"text", 'exercise'::"text", 'nutrition'::"text", 'sleep'::"text", 'hydration'::"text", 'custom'::"text"]))),
    CONSTRAINT "goals_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'completed'::"text", 'paused'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."goals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."health_metrics" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "metric_type" "text" NOT NULL,
    "value" numeric(10,2) NOT NULL,
    "value_secondary" numeric(10,2),
    "unit" "text" NOT NULL,
    "notes" "text",
    "recorded_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "health_metrics_metric_type_check" CHECK (("metric_type" = ANY (ARRAY['blood_pressure'::"text", 'heart_rate'::"text", 'blood_glucose'::"text", 'weight'::"text", 'temperature'::"text", 'oxygen_saturation'::"text", 'cholesterol'::"text"])))
);


ALTER TABLE "public"."health_metrics" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."health_risk_assessments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "risk_type" "public"."risk_type" NOT NULL,
    "risk_level" "public"."risk_level" NOT NULL,
    "risk_score" numeric(3,2) NOT NULL,
    "factors" "text"[] DEFAULT '{}'::"text"[],
    "recommendations" "text"[] DEFAULT '{}'::"text"[],
    "confidence" numeric(3,2),
    "assessed_at" timestamp with time zone DEFAULT "now"(),
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "health_risk_assessments_confidence_check" CHECK ((("confidence" >= (0)::numeric) AND ("confidence" <= (1)::numeric))),
    CONSTRAINT "health_risk_assessments_risk_score_check" CHECK ((("risk_score" >= (0)::numeric) AND ("risk_score" <= (1)::numeric)))
);


ALTER TABLE "public"."health_risk_assessments" OWNER TO "postgres";


COMMENT ON TABLE "public"."health_risk_assessments" IS 'AI-generated health risk predictions based on user health data';



COMMENT ON COLUMN "public"."health_risk_assessments"."risk_score" IS 'Risk probability from 0.0 (no risk) to 1.0 (certain risk)';



COMMENT ON COLUMN "public"."health_risk_assessments"."factors" IS 'Array of contributing risk factors';



COMMENT ON COLUMN "public"."health_risk_assessments"."recommendations" IS 'Array of actionable health recommendations';



COMMENT ON COLUMN "public"."health_risk_assessments"."confidence" IS 'Model confidence from 0.0 to 1.0';



CREATE TABLE IF NOT EXISTS "public"."medical_records" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "record_type" "text" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "file_url" "text",
    "file_name" "text",
    "file_size_bytes" bigint,
    "doctor_name" "text",
    "facility_name" "text",
    "record_date" "date" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "medical_records_record_type_check" CHECK (("record_type" = ANY (ARRAY['lab_report'::"text", 'prescription'::"text", 'imaging'::"text", 'vaccination'::"text", 'consultation'::"text", 'diagnosis'::"text", 'other'::"text"])))
);


ALTER TABLE "public"."medical_records" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "message" "text" NOT NULL,
    "type" "public"."notification_type" DEFAULT 'info'::"public"."notification_type",
    "read" boolean DEFAULT false,
    "action_url" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "read_at" timestamp with time zone
);


ALTER TABLE "public"."notifications" OWNER TO "postgres";


COMMENT ON TABLE "public"."notifications" IS 'User notifications with auto-cleanup after 60 days';



COMMENT ON COLUMN "public"."notifications"."user_id" IS 'User who receives the notification';



COMMENT ON COLUMN "public"."notifications"."title" IS 'Notification title/headline';



COMMENT ON COLUMN "public"."notifications"."message" IS 'Notification body/description';



COMMENT ON COLUMN "public"."notifications"."type" IS 'Notification type: info, success, warning, error';



COMMENT ON COLUMN "public"."notifications"."read" IS 'Whether user has seen the notification';



COMMENT ON COLUMN "public"."notifications"."action_url" IS 'Optional URL to navigate when notification is clicked';



COMMENT ON COLUMN "public"."notifications"."read_at" IS 'Timestamp when notification was marked as read';



CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "age" integer,
    "gender" "text",
    "height_cm" numeric(5,2),
    "weight_kg" numeric(5,2),
    "avatar_url" "text",
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "date_of_birth" "date",
    CONSTRAINT "profiles_gender_check" CHECK (("gender" = ANY (ARRAY['Male'::"text", 'Female'::"text", 'Other'::"text"])))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."rate_limits" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "identifier" "text" NOT NULL,
    "endpoint" "text" NOT NULL,
    "request_count" integer DEFAULT 1,
    "window_start" timestamp with time zone DEFAULT "now"(),
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."rate_limits" OWNER TO "postgres";


COMMENT ON TABLE "public"."rate_limits" IS 'Tracks API request rates to prevent abuse';



COMMENT ON COLUMN "public"."rate_limits"."identifier" IS 'IP address or user ID making the request';



COMMENT ON COLUMN "public"."rate_limits"."endpoint" IS 'API endpoint path being accessed';



COMMENT ON COLUMN "public"."rate_limits"."request_count" IS 'Number of requests in current window';



COMMENT ON COLUMN "public"."rate_limits"."window_start" IS 'Start time of the current rate limit window';



CREATE TABLE IF NOT EXISTS "public"."scheduled_reminders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "reminder_setting_id" "uuid",
    "reminder_type" "public"."reminder_type" NOT NULL,
    "scheduled_for" timestamp with time zone NOT NULL,
    "sent" boolean DEFAULT false,
    "sent_at" timestamp with time zone,
    "notification_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."scheduled_reminders" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."sleep" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "sleep_start" timestamp with time zone NOT NULL,
    "sleep_end" timestamp with time zone NOT NULL,
    "duration_hours" numeric(4,2) NOT NULL,
    "quality_score" integer,
    "deep_sleep_hours" numeric(4,2),
    "rem_sleep_hours" numeric(4,2),
    "light_sleep_hours" numeric(4,2),
    "awake_time_hours" numeric(4,2),
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "sleep_quality_score_check" CHECK ((("quality_score" >= 0) AND ("quality_score" <= 100)))
);


ALTER TABLE "public"."sleep" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_reminder_settings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "reminder_type" "public"."reminder_type" NOT NULL,
    "enabled" boolean DEFAULT true,
    "time_of_day" time without time zone NOT NULL,
    "days_of_week" integer[] DEFAULT ARRAY[1, 2, 3, 4, 5, 6, 7],
    "custom_message" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."user_reminder_settings" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."weekly_sleep_average" AS
 SELECT "user_id",
    "date_trunc"('week'::"text", "sleep_start") AS "week_start",
    "count"(*) AS "nights_tracked",
    "avg"("duration_hours") AS "avg_duration_hours",
    "avg"("quality_score") AS "avg_quality_score",
    "avg"("deep_sleep_hours") AS "avg_deep_sleep_hours",
    "avg"("rem_sleep_hours") AS "avg_rem_sleep_hours"
   FROM "public"."sleep"
  GROUP BY "user_id", ("date_trunc"('week'::"text", "sleep_start"));


ALTER VIEW "public"."weekly_sleep_average" OWNER TO "postgres";


ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ai_insights"
    ADD CONSTRAINT "ai_insights_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."goals"
    ADD CONSTRAINT "goals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."health_metrics"
    ADD CONSTRAINT "health_metrics_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."health_risk_assessments"
    ADD CONSTRAINT "health_risk_assessments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."medical_records"
    ADD CONSTRAINT "medical_records_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."nutrition"
    ADD CONSTRAINT "nutrition_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rate_limits"
    ADD CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."scheduled_reminders"
    ADD CONSTRAINT "scheduled_reminders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."scheduled_reminders"
    ADD CONSTRAINT "scheduled_reminders_scheduled_for_idx" UNIQUE ("user_id", "reminder_type", "scheduled_for");



ALTER TABLE ONLY "public"."sleep"
    ADD CONSTRAINT "sleep_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_reminder_settings"
    ADD CONSTRAINT "user_reminder_settings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_reminder_settings"
    ADD CONSTRAINT "user_reminder_settings_user_id_reminder_type_key" UNIQUE ("user_id", "reminder_type");



CREATE INDEX "idx_activities_user_date" ON "public"."activities" USING "btree" ("user_id", "started_at" DESC);



CREATE INDEX "idx_ai_insights_user_date" ON "public"."ai_insights" USING "btree" ("user_id", "generated_at" DESC);



CREATE INDEX "idx_goals_user_status" ON "public"."goals" USING "btree" ("user_id", "status");



CREATE INDEX "idx_health_metrics_user_date" ON "public"."health_metrics" USING "btree" ("user_id", "recorded_at" DESC);



CREATE INDEX "idx_health_risks_assessed_at" ON "public"."health_risk_assessments" USING "btree" ("assessed_at" DESC);



CREATE INDEX "idx_health_risks_user_id" ON "public"."health_risk_assessments" USING "btree" ("user_id");



CREATE INDEX "idx_health_risks_user_type" ON "public"."health_risk_assessments" USING "btree" ("user_id", "risk_type");



CREATE INDEX "idx_medical_records_user_date" ON "public"."medical_records" USING "btree" ("user_id", "record_date" DESC);



CREATE INDEX "idx_notifications_created_at" ON "public"."notifications" USING "btree" ("created_at");



CREATE INDEX "idx_notifications_user_id" ON "public"."notifications" USING "btree" ("user_id");



CREATE INDEX "idx_notifications_user_read" ON "public"."notifications" USING "btree" ("user_id", "read") WHERE ("read" = false);



CREATE INDEX "idx_nutrition_user_date" ON "public"."nutrition" USING "btree" ("user_id", "consumed_at" DESC);



CREATE INDEX "idx_rate_limits_identifier_endpoint" ON "public"."rate_limits" USING "btree" ("identifier", "endpoint");



CREATE INDEX "idx_rate_limits_window_start" ON "public"."rate_limits" USING "btree" ("window_start");



CREATE INDEX "idx_scheduled_reminders_pending" ON "public"."scheduled_reminders" USING "btree" ("scheduled_for", "sent") WHERE ("sent" = false);



CREATE INDEX "idx_scheduled_reminders_user_id" ON "public"."scheduled_reminders" USING "btree" ("user_id");



CREATE INDEX "idx_sleep_user_date" ON "public"."sleep" USING "btree" ("user_id", "sleep_start" DESC);



CREATE INDEX "idx_user_reminder_settings_enabled" ON "public"."user_reminder_settings" USING "btree" ("user_id", "enabled") WHERE ("enabled" = true);



CREATE INDEX "idx_user_reminder_settings_user_id" ON "public"."user_reminder_settings" USING "btree" ("user_id");



CREATE OR REPLACE TRIGGER "set_rate_limits_updated_at" BEFORE UPDATE ON "public"."rate_limits" FOR EACH ROW EXECUTE FUNCTION "public"."update_rate_limits_updated_at"();



CREATE OR REPLACE TRIGGER "trigger_set_notification_read_at" BEFORE UPDATE ON "public"."notifications" FOR EACH ROW EXECUTE FUNCTION "public"."set_notification_read_at"();



CREATE OR REPLACE TRIGGER "trigger_update_reminder_settings_updated_at" BEFORE UPDATE ON "public"."user_reminder_settings" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_goals_updated_at" BEFORE UPDATE ON "public"."goals" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ai_insights"
    ADD CONSTRAINT "ai_insights_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."goals"
    ADD CONSTRAINT "goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."health_metrics"
    ADD CONSTRAINT "health_metrics_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."health_risk_assessments"
    ADD CONSTRAINT "health_risk_assessments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."medical_records"
    ADD CONSTRAINT "medical_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."nutrition"
    ADD CONSTRAINT "nutrition_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."scheduled_reminders"
    ADD CONSTRAINT "scheduled_reminders_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id");



ALTER TABLE ONLY "public"."scheduled_reminders"
    ADD CONSTRAINT "scheduled_reminders_reminder_setting_id_fkey" FOREIGN KEY ("reminder_setting_id") REFERENCES "public"."user_reminder_settings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."scheduled_reminders"
    ADD CONSTRAINT "scheduled_reminders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."sleep"
    ADD CONSTRAINT "sleep_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_reminder_settings"
    ADD CONSTRAINT "user_reminder_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Service role can insert health risk assessments" ON "public"."health_risk_assessments" FOR INSERT TO "service_role" WITH CHECK (true);



CREATE POLICY "Service role can insert notifications" ON "public"."notifications" FOR INSERT TO "service_role" WITH CHECK (true);



CREATE POLICY "Service role can manage rate limits" ON "public"."rate_limits" TO "service_role" USING (true) WITH CHECK (true);



CREATE POLICY "Service role can manage scheduled reminders" ON "public"."scheduled_reminders" TO "service_role" WITH CHECK (true);



CREATE POLICY "Users can delete own notifications" ON "public"."notifications" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can delete own reminder settings" ON "public"."user_reminder_settings" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can delete their own activities" ON "public"."activities" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can delete their own goals" ON "public"."goals" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can delete their own health metrics" ON "public"."health_metrics" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can delete their own medical records" ON "public"."medical_records" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can delete their own nutrition" ON "public"."nutrition" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can delete their own sleep" ON "public"."sleep" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert own reminder settings" ON "public"."user_reminder_settings" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert their own activities" ON "public"."activities" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert their own goals" ON "public"."goals" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert their own health metrics" ON "public"."health_metrics" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert their own medical records" ON "public"."medical_records" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert their own nutrition" ON "public"."nutrition" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert their own profile" ON "public"."profiles" FOR INSERT WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "Users can insert their own sleep" ON "public"."sleep" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own notifications" ON "public"."notifications" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own reminder settings" ON "public"."user_reminder_settings" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update their own activities" ON "public"."activities" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update their own ai insights" ON "public"."ai_insights" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update their own goals" ON "public"."goals" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update their own health metrics" ON "public"."health_metrics" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update their own medical records" ON "public"."medical_records" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update their own nutrition" ON "public"."nutrition" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update their own profile" ON "public"."profiles" FOR UPDATE USING (("auth"."uid"() = "id"));



CREATE POLICY "Users can update their own sleep" ON "public"."sleep" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own health risk assessments" ON "public"."health_risk_assessments" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own notifications" ON "public"."notifications" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own reminder settings" ON "public"."user_reminder_settings" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own scheduled reminders" ON "public"."scheduled_reminders" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own activities" ON "public"."activities" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own ai insights" ON "public"."ai_insights" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own goals" ON "public"."goals" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own health metrics" ON "public"."health_metrics" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own medical records" ON "public"."medical_records" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own nutrition" ON "public"."nutrition" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own profile" ON "public"."profiles" FOR SELECT USING (("auth"."uid"() = "id"));



CREATE POLICY "Users can view their own sleep" ON "public"."sleep" FOR SELECT USING (("auth"."uid"() = "user_id"));



ALTER TABLE "public"."activities" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."ai_insights" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."goals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."health_metrics" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."health_risk_assessments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."medical_records" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."nutrition" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."rate_limits" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."scheduled_reminders" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."sleep" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_reminder_settings" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";








GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";














































































































































































GRANT ALL ON FUNCTION "public"."cleanup_old_notifications"() TO "anon";
GRANT ALL ON FUNCTION "public"."cleanup_old_notifications"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."cleanup_old_notifications"() TO "service_role";



GRANT ALL ON FUNCTION "public"."cleanup_old_rate_limits"() TO "anon";
GRANT ALL ON FUNCTION "public"."cleanup_old_rate_limits"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."cleanup_old_rate_limits"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_unread_notification_count"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_unread_notification_count"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_unread_notification_count"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."mark_all_notifications_read"() TO "anon";
GRANT ALL ON FUNCTION "public"."mark_all_notifications_read"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."mark_all_notifications_read"() TO "service_role";



GRANT ALL ON FUNCTION "public"."mark_notification_read"("notification_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."mark_notification_read"("notification_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."mark_notification_read"("notification_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "anon";
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "service_role";



GRANT ALL ON FUNCTION "public"."set_notification_read_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."set_notification_read_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_notification_read_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_rate_limits_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_rate_limits_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_rate_limits_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";
























GRANT ALL ON TABLE "public"."activities" TO "anon";
GRANT ALL ON TABLE "public"."activities" TO "authenticated";
GRANT ALL ON TABLE "public"."activities" TO "service_role";



GRANT ALL ON TABLE "public"."ai_insights" TO "anon";
GRANT ALL ON TABLE "public"."ai_insights" TO "authenticated";
GRANT ALL ON TABLE "public"."ai_insights" TO "service_role";



GRANT ALL ON TABLE "public"."daily_activity_summary" TO "anon";
GRANT ALL ON TABLE "public"."daily_activity_summary" TO "authenticated";
GRANT ALL ON TABLE "public"."daily_activity_summary" TO "service_role";



GRANT ALL ON TABLE "public"."nutrition" TO "anon";
GRANT ALL ON TABLE "public"."nutrition" TO "authenticated";
GRANT ALL ON TABLE "public"."nutrition" TO "service_role";



GRANT ALL ON TABLE "public"."daily_nutrition_summary" TO "anon";
GRANT ALL ON TABLE "public"."daily_nutrition_summary" TO "authenticated";
GRANT ALL ON TABLE "public"."daily_nutrition_summary" TO "service_role";



GRANT ALL ON TABLE "public"."goals" TO "anon";
GRANT ALL ON TABLE "public"."goals" TO "authenticated";
GRANT ALL ON TABLE "public"."goals" TO "service_role";



GRANT ALL ON TABLE "public"."health_metrics" TO "anon";
GRANT ALL ON TABLE "public"."health_metrics" TO "authenticated";
GRANT ALL ON TABLE "public"."health_metrics" TO "service_role";



GRANT ALL ON TABLE "public"."health_risk_assessments" TO "anon";
GRANT ALL ON TABLE "public"."health_risk_assessments" TO "authenticated";
GRANT ALL ON TABLE "public"."health_risk_assessments" TO "service_role";



GRANT ALL ON TABLE "public"."medical_records" TO "anon";
GRANT ALL ON TABLE "public"."medical_records" TO "authenticated";
GRANT ALL ON TABLE "public"."medical_records" TO "service_role";



GRANT ALL ON TABLE "public"."notifications" TO "anon";
GRANT ALL ON TABLE "public"."notifications" TO "authenticated";
GRANT ALL ON TABLE "public"."notifications" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."rate_limits" TO "anon";
GRANT ALL ON TABLE "public"."rate_limits" TO "authenticated";
GRANT ALL ON TABLE "public"."rate_limits" TO "service_role";



GRANT ALL ON TABLE "public"."scheduled_reminders" TO "anon";
GRANT ALL ON TABLE "public"."scheduled_reminders" TO "authenticated";
GRANT ALL ON TABLE "public"."scheduled_reminders" TO "service_role";



GRANT ALL ON TABLE "public"."sleep" TO "anon";
GRANT ALL ON TABLE "public"."sleep" TO "authenticated";
GRANT ALL ON TABLE "public"."sleep" TO "service_role";



GRANT ALL ON TABLE "public"."user_reminder_settings" TO "anon";
GRANT ALL ON TABLE "public"."user_reminder_settings" TO "authenticated";
GRANT ALL ON TABLE "public"."user_reminder_settings" TO "service_role";



GRANT ALL ON TABLE "public"."weekly_sleep_average" TO "anon";
GRANT ALL ON TABLE "public"."weekly_sleep_average" TO "authenticated";
GRANT ALL ON TABLE "public"."weekly_sleep_average" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";



































CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


