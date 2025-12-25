-- Fix RLS policies to allow INSERT operations
-- Add WITH CHECK clause to all policies

-- Drop existing policies
drop policy if exists "Users can only access deliveries from their organization" on "public"."deliveries";
drop policy if exists "Users can only access individuals from their organization" on "public"."individuals";
drop policy if exists "Users can only access notifications from their organization" on "public"."notifications";
drop policy if exists "Users can only access order_lines from their organization" on "public"."order_lines";
drop policy if exists "Users can only access orders from their organization" on "public"."orders";
drop policy if exists "Users can only access payments from their organization" on "public"."payments";
drop policy if exists "Users can only access products from their organization" on "public"."products";
drop policy if exists "Users can only access products_categories from their organizati" on "public"."products_categories";
drop policy if exists "Users can only access products_qty from their organization" on "public"."products_qty";
drop policy if exists "Users can only access push_subscriptions from their organizatio" on "public"."push_subscriptions";
drop policy if exists "Users can only access stock_movements from their organization" on "public"."stock_movements";

-- Recreate policies with WITH CHECK clause for INSERT operations

create policy "Users can only access deliveries from their organization"
on "public"."deliveries"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = deliveries.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = deliveries.org_id))));

create policy "Users can only access individuals from their organization"
on "public"."individuals"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = individuals.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = individuals.org_id))));

create policy "Users can only access notifications from their organization"
on "public"."notifications"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = notifications.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = notifications.org_id))));

create policy "Users can only access order_lines from their organization"
on "public"."order_lines"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = order_lines.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = order_lines.org_id))));

create policy "Users can only access orders from their organization"
on "public"."orders"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = orders.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = orders.org_id))));

create policy "Users can only access payments from their organization"
on "public"."payments"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = payments.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = payments.org_id))));

create policy "Users can only access products from their organization"
on "public"."products"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = products.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = products.org_id))));

create policy "Users can only access products_categories from their organization"
on "public"."products_categories"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = products_categories.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = products_categories.org_id))));

create policy "Users can only access products_qty from their organization"
on "public"."products_qty"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = products_qty.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = products_qty.org_id))));

create policy "Users can only access push_subscriptions from their organization"
on "public"."push_subscriptions"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = push_subscriptions.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = push_subscriptions.org_id))));

create policy "Users can only access stock_movements from their organization"
on "public"."stock_movements"
as permissive
for all
to public
using ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = stock_movements.org_id))))
with check ((auth.uid() IN ( SELECT organizations.user_id FROM organizations WHERE (organizations.id = stock_movements.org_id))));

