-- Requires migration 16. Only extends the existing restricted User fixed-position allowlist.
BEGIN;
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
   ('officials','official-3','ग्रामपंचायत अधिकारी','Gram Panchayat Officer',2),
   ('officials','district-ceo','मुख्य कार्यकारी अधिकारी, जिल्हा परिषद','Chief Executive Officer, Zilla Parishad',3),
   ('officials','district-deputy-ceo','उपमुख्य कार्यकारी अधिकारी (ग्रामपंचायत), जिल्हा परिषद','Deputy CEO (Gram Panchayat), Zilla Parishad',4),
   ('officials','district-bdo','गटविकास अधिकारी, पंचायत समिती','Block Development Officer, Panchayat Samiti',5)
  ) AS s(kind,slug,mr,en,sortval) WHERE s.kind=NEW.kind AND s.slug=NEW.slug;
  IF NOT FOUND THEN RAISE EXCEPTION 'Only existing fixed official positions can be created'; END IF;
  NEW.subtitle_mr=slot.mr;NEW.subtitle_en=slot.en;NEW.sort_order=slot.sortval;
  NEW.body_mr='';NEW.body_en='';NEW.external_url='';NEW.status='published';NEW.deleted_at=NULL;
  NEW.details=CASE WHEN NEW.kind='officials' THEN jsonb_build_object('about_group',CASE WHEN NEW.slug IN ('district-ceo','district-deputy-ceo','district-bdo') THEN 'district' WHEN NEW.slug='official-3' THEN 'staff' ELSE 'representatives' END) ELSE '{}'::jsonb END;
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION app_private.gramos_visual_staff_guard() FROM PUBLIC,anon,authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
