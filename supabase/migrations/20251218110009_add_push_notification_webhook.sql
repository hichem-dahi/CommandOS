-- Enable pg_net extension for HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Create function to send push notification
-- NOTE: For production, run as superuser:
-- ALTER DATABASE postgres SET app.settings.supabase_url = 'https://your-project.supabase.co';
CREATE OR REPLACE FUNCTION public.notify_push()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  request_id bigint;
  function_url text;
  supabase_url text;
BEGIN
  -- Get Supabase URL from database settings, fallback to local development URL
  supabase_url := COALESCE(
    current_setting('app.settings.supabase_url', true),
    'http://192.168.1.16:54321'
  );
  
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
$$;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_notification_insert ON public.notifications;

-- Create trigger on notifications table
CREATE TRIGGER on_notification_insert
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_push();

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.notify_push() TO postgres;
GRANT EXECUTE ON FUNCTION public.notify_push() TO service_role;

COMMENT ON FUNCTION public.notify_push() IS 'Triggers push notification via edge function when a new notification is inserted';

