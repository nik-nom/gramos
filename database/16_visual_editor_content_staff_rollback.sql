-- Revoke limited content editing. Existing limited memberships are retained
-- but become read-only reviewers only if you explicitly choose that conversion.
-- For least privilege, delete ONLY the newly created limited-role memberships,
-- after exporting their user_id/village_id for restoration; no content is deleted.
BEGIN;
DROP POLICY IF EXISTS gramos_visual_staff_images ON storage.objects;
DROP POLICY IF EXISTS gramos_visual_staff_update ON public.content_items;
DROP POLICY IF EXISTS gramos_visual_staff_insert ON public.content_items;
DROP POLICY IF EXISTS gramos_visual_staff_read ON public.content_items;
DROP POLICY IF EXISTS gramos_visual_staff_village ON public.villages;
DROP TRIGGER IF EXISTS gramos_visual_staff_guard ON public.content_items;
DROP FUNCTION IF EXISTS app_private.gramos_visual_staff_guard();
DROP FUNCTION IF EXISTS app_private.is_content_staff(uuid);
-- Keep dormant content_editor role values to avoid silently giving complaint access.
NOTIFY pgrst,'reload schema';
COMMIT;
