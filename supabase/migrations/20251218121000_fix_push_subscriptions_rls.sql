-- Fix push_subscriptions RLS policy to allow inserts
-- Allow authenticated users to insert push subscriptions
-- This is necessary because push subscriptions are created client-side

drop policy if exists "Users can only access push_subscriptions from their organizatio" on "public"."push_subscriptions";

-- Allow any authenticated user to manage push subscriptions
create policy "Authenticated users can manage push subscriptions"
on "public"."push_subscriptions"
as permissive
for all
to authenticated
using (true)
with check (true);

