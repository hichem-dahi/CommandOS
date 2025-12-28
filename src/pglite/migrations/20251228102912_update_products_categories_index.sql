alter table "public"."products_categories" drop constraint "productsCategories_name_key";

drop index if exists "public"."productsCategories_name_key";

CREATE UNIQUE INDEX productscategories_name_org_id_key ON public.products_categories USING btree (name, org_id);

alter table "public"."products_categories" add constraint "productscategories_name_org_id_key" UNIQUE using index "productscategories_name_org_id_key";


