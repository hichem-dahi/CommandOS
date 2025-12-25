
  create table "public"."push_config" (
    "id" integer not null default 1,
    "supabase_url" text not null,
    "updated_at" timestamp with time zone default now()
      );


CREATE UNIQUE INDEX push_config_pkey ON public.push_config USING btree (id);

alter table "public"."push_config" add constraint "push_config_pkey" PRIMARY KEY using index "push_config_pkey";

alter table "public"."push_config" add constraint "single_row" CHECK ((id = 1)) not valid;

alter table "public"."push_config" validate constraint "single_row";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.notify_push()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  request_id bigint;
  function_url text;
  supabase_url text;
BEGIN
  -- Get Supabase URL from config table
  SELECT pc.supabase_url INTO supabase_url
  FROM public.push_config pc
  WHERE pc.id = 1;
  
  -- If no config found, skip notification
  IF supabase_url IS NULL THEN
    RAISE WARNING 'Push notification skipped: supabase_url not configured in push_config table';
    RETURN NEW;
  END IF;
  
  -- Construct the push function URL
  function_url := supabase_url || '/functions/v1/push';

  -- Make async HTTP request to push edge function
  -- Note: No Authorization header needed for internal webhook calls
  SELECT INTO request_id net.http_post(
    url := function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', TG_TABLE_NAME,
      'record', row_to_json(NEW),
      'schema', TG_TABLE_SCHEMA
    ),
    timeout_milliseconds := 5000
  );

  -- Always return NEW to allow the insert to proceed
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the insert
    RAISE WARNING 'Failed to trigger push notification: %', SQLERRM;
    RETURN NEW;
END;
$function$
;

grant delete on table "public"."push_config" to "anon";

grant insert on table "public"."push_config" to "anon";

grant references on table "public"."push_config" to "anon";

grant select on table "public"."push_config" to "anon";

grant trigger on table "public"."push_config" to "anon";

grant truncate on table "public"."push_config" to "anon";

grant update on table "public"."push_config" to "anon";

grant delete on table "public"."push_config" to "authenticated";

grant insert on table "public"."push_config" to "authenticated";

grant references on table "public"."push_config" to "authenticated";

grant select on table "public"."push_config" to "authenticated";

grant trigger on table "public"."push_config" to "authenticated";

grant truncate on table "public"."push_config" to "authenticated";

grant update on table "public"."push_config" to "authenticated";

grant delete on table "public"."push_config" to "postgres";

grant insert on table "public"."push_config" to "postgres";

grant references on table "public"."push_config" to "postgres";

grant select on table "public"."push_config" to "postgres";

grant trigger on table "public"."push_config" to "postgres";

grant truncate on table "public"."push_config" to "postgres";

grant update on table "public"."push_config" to "postgres";

grant delete on table "public"."push_config" to "service_role";

grant insert on table "public"."push_config" to "service_role";

grant references on table "public"."push_config" to "service_role";

grant select on table "public"."push_config" to "service_role";

grant trigger on table "public"."push_config" to "service_role";

grant truncate on table "public"."push_config" to "service_role";

grant update on table "public"."push_config" to "service_role";


