-- Additive release. Run only after backing up the production database and
-- applying existing GramOS migrations through the V5 admin experience.
BEGIN;
ALTER TABLE public.village_members DROP CONSTRAINT IF EXISTS village_members_role_check;
ALTER TABLE public.village_members ADD CONSTRAINT village_members_role_check
 CHECK (role IN ('owner','editor','reviewer','content_editor'));
CREATE OR REPLACE FUNCTION app_private.is_content_staff(p_village uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS (SELECT 1 FROM public.village_members
 WHERE village_id=p_village AND user_id=(SELECT auth.uid()) AND role='content_editor');
$$;
REVOKE ALL ON FUNCTION app_private.is_content_staff(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_content_staff(uuid) TO authenticated;
CREATE POLICY gramos_visual_staff_village ON public.villages
 FOR SELECT TO authenticated USING (app_private.is_content_staff(id));
CREATE POLICY gramos_visual_staff_read ON public.content_items
 FOR SELECT TO authenticated USING (app_private.is_content_staff(village_id) AND kind IN ('leaders','officials','news','gallery'));
CREATE POLICY gramos_visual_staff_insert ON public.content_items
 FOR INSERT TO authenticated WITH CHECK (app_private.is_content_staff(village_id) AND kind IN ('leaders','officials','news','gallery'));
CREATE POLICY gramos_visual_staff_update ON public.content_items
 FOR UPDATE TO authenticated
 USING (app_private.is_content_staff(village_id) AND kind IN ('leaders','officials','news','gallery'))
 WITH CHECK (app_private.is_content_staff(village_id) AND kind IN ('leaders','officials','news','gallery'));
-- Never widen the existing can_edit_village or complaint-review helpers.
-- Row policies alone cannot protect individual fields or stop moving records.
CREATE OR REPLACE FUNCTION app_private.gramos_visual_staff_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE slot record;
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
 -- Service-role/migration writes are not subject to the scoped staff restriction.
 IF auth.uid() IS NULL THEN RETURN NEW; END IF;
 IF NOT app_private.is_content_staff(NEW.village_id) OR NEW.kind NOT IN ('leaders','officials','news','gallery') THEN
  RAISE EXCEPTION 'Content staff cannot edit this record';
 END IF;
 IF TG_OP='UPDATE' THEN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.village_id IS DISTINCT FROM OLD.village_id
     OR NEW.kind IS DISTINCT FROM OLD.kind OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
   RAISE EXCEPTION 'Content identity cannot change';
  END IF;
  IF OLD.kind IN ('leaders','officials') AND
    (OLD.deleted_at IS NOT NULL OR
     (to_jsonb(NEW)-ARRAY['title_mr','title_en','image_url','updated_at']) IS DISTINCT FROM
     (to_jsonb(OLD)-ARRAY['title_mr','title_en','image_url','updated_at'])) THEN
    RAISE EXCEPTION 'Only official names and images may be changed';
  END IF;
 ELSIF NEW.kind IN ('leaders','officials') THEN
  SELECT * INTO slot FROM (VALUES
   ('leaders','chief-minister','मुख्यमंत्री','Chief Minister',0),
   ('leaders','minister-1','उपमुख्यमंत्री','Deputy Chief Minister',1),
   ('leaders','minister-2','उपमुख्यमंत्री','Deputy Chief Minister',2),
   ('leaders','minister-3','ग्रामविकास मंत्री','Rural Development Minister',3),
   ('leaders','minister-4','ग्रामविकास राज्यमंत्री','Minister of State, Rural Development',4),
   ('leaders','minister-5','प्रधान सचिव ग्रामविकास विभाग','Principal Secretary, Rural Development',5),
   ('officials','official-1','सरपंच','Sarpanch',0),
   ('officials','official-2','उपसरपंच','Deputy Sarpanch',1),
   ('officials','official-3','ग्रामपंचायत अधिकारी','Gram Panchayat Officer',2)
  ) AS s(kind,slug,mr,en,sortval) WHERE s.kind=NEW.kind AND s.slug=NEW.slug;
  IF NOT FOUND THEN RAISE EXCEPTION 'Only existing fixed official positions can be created'; END IF;
  NEW.subtitle_mr=slot.mr;NEW.subtitle_en=slot.en;NEW.sort_order=slot.sortval;
  NEW.body_mr='';NEW.body_en='';NEW.external_url='';NEW.status='published';NEW.deleted_at=NULL;
  NEW.details=CASE WHEN NEW.kind='officials' THEN jsonb_build_object('about_group',CASE WHEN NEW.slug='official-3' THEN 'staff' ELSE 'representatives' END) ELSE '{}'::jsonb END;
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION app_private.gramos_visual_staff_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER gramos_visual_staff_guard BEFORE INSERT OR UPDATE ON public.content_items
 FOR EACH ROW EXECUTE FUNCTION app_private.gramos_visual_staff_guard();
-- Restrict to images in the assigned village folder. No update, delete or private file permission.
CREATE POLICY gramos_visual_staff_images ON storage.objects FOR INSERT TO authenticated
 WITH CHECK (bucket_id='village-media' AND array_length(storage.foldername(name),1)=1
 AND storage.extension(name) IN ('jpg','png','webp')
 AND EXISTS (SELECT 1 FROM public.villages v WHERE v.id::text=(storage.foldername(name))[1]
  AND app_private.is_content_staff(v.id)));
NOTIFY pgrst,'reload schema';
COMMIT;
