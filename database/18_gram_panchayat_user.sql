-- GramOS 6.11.7: restrict existing content_editor role without changing its ID.
-- Existing admin, public, reviewer and tenant-domain policies remain unchanged.
BEGIN;
DROP POLICY IF EXISTS gramos_visual_staff_read ON public.content_items;
DROP POLICY IF EXISTS gramos_visual_staff_insert ON public.content_items;
DROP POLICY IF EXISTS gramos_visual_staff_update ON public.content_items;
CREATE POLICY gramos_visual_staff_read ON public.content_items FOR SELECT TO authenticated
 USING (app_private.is_content_staff(village_id) AND kind IN
 ('banners','gallery','leaders','officials','news','projects','videos','about_blocks','page_elements','about_facts','about_facilities','about_sections'));
CREATE POLICY gramos_visual_staff_insert ON public.content_items FOR INSERT TO authenticated
 WITH CHECK (app_private.is_content_staff(village_id) AND kind IN ('banners','gallery','about_facts','about_facilities'));
CREATE POLICY gramos_visual_staff_update ON public.content_items FOR UPDATE TO authenticated
 USING (app_private.is_content_staff(village_id) AND deleted_at IS NULL AND kind IN
 ('banners','gallery','leaders','officials','news','projects','videos','about_blocks','page_elements','about_facts','about_facilities','about_sections'))
 WITH CHECK (app_private.is_content_staff(village_id) AND deleted_at IS NULL AND kind IN
 ('banners','gallery','leaders','officials','news','projects','videos','about_blocks','page_elements','about_facts','about_facilities','about_sections'));
DROP POLICY IF EXISTS gramos_user_update_village ON public.villages;
CREATE POLICY gramos_user_update_village ON public.villages FOR UPDATE TO authenticated
 USING (app_private.is_content_staff(id) AND status<>'archived')
 WITH CHECK (app_private.is_content_staff(id) AND status<>'archived');
DROP POLICY IF EXISTS gramos_user_read_submissions ON public.submissions;
CREATE POLICY gramos_user_read_submissions ON public.submissions FOR SELECT TO authenticated
 USING (app_private.is_content_staff(village_id));

-- This is the public storage origin for the existing gramos-clean Supabase project.
-- If migrating to a different project, adjust only this origin.
CREATE OR REPLACE FUNCTION app_private.gramos_user_photo_ok(p_village uuid,p_url text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT p_url='' OR (
  p_url ~ ('^https://nttnrfyidokwnkqrukdb\.supabase\.co/storage/v1/object/public/village-media/'||p_village::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$')
  AND EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='village-media'
    AND o.name=substring(p_url from length('https://nttnrfyidokwnkqrukdb.supabase.co/storage/v1/object/public/village-media/')+1))
 );
$$;
REVOKE ALL ON FUNCTION app_private.gramos_user_photo_ok(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION app_private.gramos_user_photo_ok(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION app_private.gramos_visual_staff_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE slot record; category text; k text; value_text text;
BEGIN
 IF TG_OP='UPDATE' THEN
  IF app_private.can_edit_village(OLD.village_id) THEN
   IF NEW.village_id IS DISTINCT FROM OLD.village_id AND NOT app_private.can_edit_village(NEW.village_id) THEN
    RAISE EXCEPTION 'Cannot transfer content into an inaccessible village';
   END IF;
   RETURN NEW;
  END IF;
 ELSE
  IF app_private.can_edit_village(NEW.village_id) THEN RETURN NEW; END IF;
 END IF;
 IF auth.uid() IS NULL THEN RETURN NEW; END IF;
 IF NOT app_private.is_content_staff(NEW.village_id) THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 IF TG_OP='UPDATE' THEN
  IF OLD.deleted_at IS NOT NULL OR NEW.village_id IS DISTINCT FROM OLD.village_id OR NEW.kind IS DISTINCT FROM OLD.kind THEN RAISE EXCEPTION 'Content identity cannot change' USING ERRCODE='42501'; END IF;
  IF OLD.kind IN ('banners','gallery','leaders','officials','news','projects','videos','about_blocks','page_elements') THEN
   IF OLD.kind IN ('page_elements','about_blocks') AND coalesce(OLD.details->>'element','')<>'image' THEN RAISE EXCEPTION 'Not an image section' USING ERRCODE='42501'; END IF;
   IF (to_jsonb(NEW)-ARRAY['image_url','updated_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['image_url','updated_at']) THEN RAISE EXCEPTION 'Only photograph may change' USING ERRCODE='42501'; END IF;
   IF NEW.image_url IS DISTINCT FROM OLD.image_url AND NOT coalesce(app_private.gramos_user_photo_ok(NEW.village_id,NEW.image_url),false) THEN RAISE EXCEPTION 'Upload a photo to the assigned village first' USING ERRCODE='42501'; END IF;
   RETURN NEW;
  ELSIF OLD.kind='about_sections' THEN
   IF (to_jsonb(NEW)-ARRAY['body_mr','body_en','updated_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['body_mr','body_en','updated_at']) OR length(NEW.body_mr)>8000 OR length(NEW.body_en)>8000 THEN RAISE EXCEPTION 'Only About text may change' USING ERRCODE='42501'; END IF;
   RETURN NEW;
  ELSIF OLD.kind IN ('about_facts','about_facilities') THEN
   IF (to_jsonb(NEW)-ARRAY['details','updated_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['details','updated_at']) OR
    (coalesce(NEW.details,'{}')-ARRAY['value','value_mr','value_en']) IS DISTINCT FROM (coalesce(OLD.details,'{}')-ARRAY['value','value_mr','value_en']) THEN RAISE EXCEPTION 'Only About value may change' USING ERRCODE='42501'; END IF;
  ELSE RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 ELSE
  IF NEW.kind IN ('gallery','banners') THEN
   IF NEW.slug !~ '^user-photo-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR NEW.image_url='' OR NOT coalesce(app_private.gramos_user_photo_ok(NEW.village_id,NEW.image_url),false) THEN RAISE EXCEPTION 'Upload a photo to the assigned village first' USING ERRCODE='42501'; END IF;
   category=coalesce(NEW.details->>'gallery_type','meetings');
   IF NEW.kind='gallery' AND category NOT IN ('meetings','campaigns','development','cultural','press') THEN RAISE EXCEPTION 'Invalid photo category' USING ERRCODE='42501'; END IF;
   NEW.id=gen_random_uuid();NEW.title_mr='फोटो';NEW.title_en='Photo';NEW.subtitle_mr='';NEW.subtitle_en='';NEW.body_mr='';NEW.body_en='';NEW.external_url='';NEW.status='published';NEW.deleted_at=NULL;NEW.created_at=now();NEW.updated_at=now();
   SELECT coalesce(max(sort_order),-1)+1 INTO NEW.sort_order FROM public.content_items WHERE village_id=NEW.village_id AND kind=NEW.kind AND deleted_at IS NULL;
   NEW.details=CASE WHEN NEW.kind='gallery' THEN jsonb_build_object('gallery_type',category) ELSE '{}'::jsonb END;
   RETURN NEW;
  ELSIF NEW.kind IN ('about_facts','about_facilities') THEN
   SELECT * INTO slot FROM (VALUES
    ('about_facts','village-area','गावाचे क्षेत्रफळ','Village area',0,'basic'),
    ('about_facts','established-year','स्थापना वर्ष','Year established',1,'basic'),
    ('about_facts','total-population','एकूण लोकसंख्या','Total population',2,'population'),
    ('about_facts','male-population','पुरुष लोकसंख्या','Male population',3,'population'),
    ('about_facts','female-population','महिला लोकसंख्या','Female population',4,'population'),
    ('about_facts','households','एकूण कुटुंब संख्या','Total households',5,'population'),
    ('about_facilities','population','ग्रामपंचायतीची लोकसंख्या','Gram Panchayat Population',0,NULL),
    ('about_facilities','households','एकूण कुटुंब संख्या','Total Households',1,NULL),
    ('about_facilities','job-card-households','जॉबकार्ड धारक कुटुंब संख्या','Job Card Holder Households',2,NULL),
    ('about_facilities','cctv','बसविण्यात आलेले CCTV','Installed CCTV Cameras',3,NULL)
   ) AS s(kind,slug,mr,en,sortval,grp) WHERE s.kind=NEW.kind AND s.slug=NEW.slug;
   IF NOT FOUND THEN RAISE EXCEPTION 'Unknown fixed About field' USING ERRCODE='42501'; END IF;
   NEW.id=gen_random_uuid();NEW.title_mr=slot.mr;NEW.title_en=slot.en;NEW.sort_order=slot.sortval;NEW.subtitle_mr='';NEW.subtitle_en='';NEW.body_mr='';NEW.body_en='';NEW.external_url='';NEW.image_url='';NEW.status='published';NEW.deleted_at=NULL;NEW.created_at=now();NEW.updated_at=now();
   NEW.details=jsonb_strip_nulls(jsonb_build_object('group',slot.grp,'value',NEW.details->'value','value_mr',NEW.details->'value_mr','value_en',NEW.details->'value_en'));
  ELSE RAISE EXCEPTION 'Cannot create this record' USING ERRCODE='42501'; END IF;
 END IF;
 IF jsonb_typeof(NEW.details)<>'object' THEN RAISE EXCEPTION 'Invalid About values' USING ERRCODE='42501'; END IF;
 FOREACH k IN ARRAY ARRAY['value','value_mr','value_en'] LOOP
  IF NEW.details ? k AND (jsonb_typeof(NEW.details->k)<>'string' OR length(NEW.details->>k)>2000) THEN RAISE EXCEPTION 'Invalid About value' USING ERRCODE='42501'; END IF;
 END LOOP;
 IF NOT (NEW.details ? 'value' OR NEW.details ? 'value_mr' OR NEW.details ? 'value_en') THEN RAISE EXCEPTION 'About value required' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION app_private.gramos_visual_staff_guard() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION app_private.gramos_user_village_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE k text; settings_keys text[]:=ARRAY['about_intro_mr','about_intro_en','office_hours_mr','office_hours_en','contact_map_url','contact_map_embed_url'];
BEGIN
 IF auth.uid() IS NULL OR app_private.can_edit_village(OLD.id) THEN RETURN NEW; END IF;
 IF NOT app_private.is_content_staff(OLD.id) OR OLD.status='archived' OR
 (to_jsonb(NEW)-ARRAY['address_mr','address_en','phone','email','hero_image_url','site_settings','updated_at']) IS DISTINCT FROM
 (to_jsonb(OLD)-ARRAY['address_mr','address_en','phone','email','hero_image_url','site_settings','updated_at']) OR
 (coalesce(NEW.site_settings,'{}')-settings_keys) IS DISTINCT FROM (coalesce(OLD.site_settings,'{}')-settings_keys) THEN RAISE EXCEPTION 'Only village contact, About introduction and photos may change' USING ERRCODE='42501'; END IF;
 IF NEW.hero_image_url IS DISTINCT FROM OLD.hero_image_url AND NOT coalesce(app_private.gramos_user_photo_ok(NEW.id,NEW.hero_image_url),false) THEN RAISE EXCEPTION 'Upload a photo to this village first' USING ERRCODE='42501'; END IF;
 IF length(NEW.address_mr)>2000 OR length(NEW.address_en)>2000 OR length(NEW.phone)>100 OR length(NEW.email)>254 OR (NEW.email<>'' AND NEW.email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') THEN RAISE EXCEPTION 'Invalid contact information' USING ERRCODE='42501'; END IF;
 FOREACH k IN ARRAY settings_keys LOOP
  IF NEW.site_settings->k IS DISTINCT FROM OLD.site_settings->k THEN
   IF NOT (NEW.site_settings ? k) OR jsonb_typeof(NEW.site_settings->k)<>'string' OR length(NEW.site_settings->>k)>2000 THEN RAISE EXCEPTION 'Invalid setting' USING ERRCODE='42501'; END IF;
   IF k='contact_map_url' AND NEW.site_settings->>k<>'' AND NEW.site_settings->>k !~ '^https://(www\.google\.com|maps\.google\.com|maps\.app\.goo\.gl)/' THEN RAISE EXCEPTION 'Use a Google Maps URL' USING ERRCODE='42501'; END IF;
   IF k='contact_map_embed_url' AND NEW.site_settings->>k<>'' AND NEW.site_settings->>k !~ '^https://((www\.google\.com|maps\.google\.com)/maps/embed([/?]|$)|maps\.google\.com/maps(\?|$))' THEN RAISE EXCEPTION 'Use a Google Maps embed URL' USING ERRCODE='42501'; END IF;
  END IF;
 END LOOP;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION app_private.gramos_user_village_guard() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS gramos_user_village_guard ON public.villages;
CREATE TRIGGER gramos_user_village_guard BEFORE UPDATE ON public.villages FOR EACH ROW EXECUTE FUNCTION app_private.gramos_user_village_guard();

NOTIFY pgrst,'reload schema';
COMMIT;
