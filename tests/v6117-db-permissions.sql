-- Run after migration 18 in Supabase SQL Editor using the SQL editor's owner role.
-- Everything, including synthetic accounts, villages and metadata, rolls back.
BEGIN;
INSERT INTO auth.users(id,email,aud,role) VALUES
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad11','gramos-test-user@example.invalid','authenticated','authenticated'),
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad12','gramos-test-admin@example.invalid','authenticated','authenticated');
INSERT INTO public.villages(id,slug,name_mr,status) VALUES
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad21','gramos-permission-test-a','Test A','draft'),
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad22','gramos-permission-test-b','Test B','draft');
INSERT INTO public.village_members(village_id,user_id,role) VALUES
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad21','dd7289ec-1d1f-4b11-8a76-46ca824bad11','content_editor'),
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad21','dd7289ec-1d1f-4b11-8a76-46ca824bad12','editor');
INSERT INTO public.content_items(id,village_id,kind,slug,title_mr,status) VALUES
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad31','dd7289ec-1d1f-4b11-8a76-46ca824bad21','officials','official-1','Test Official','published'),
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad32','dd7289ec-1d1f-4b11-8a76-46ca824bad22','officials','official-1','Other Official','published');
INSERT INTO public.submissions(village_id,sender_name,sender_email,message) VALUES
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad21','Test User','test@example.invalid','Test message, rolled back'),
 ('dd7289ec-1d1f-4b11-8a76-46ca824bad22','Other User','test@example.invalid','Test message, rolled back');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','dd7289ec-1d1f-4b11-8a76-46ca824bad11',true);
DO $$
DECLARE a uuid='dd7289ec-1d1f-4b11-8a76-46ca824bad21'; b uuid='dd7289ec-1d1f-4b11-8a76-46ca824bad22'; n integer;
BEGIN
 UPDATE public.villages SET phone='1234567890',site_settings=site_settings||'{"about_intro_mr":"Test introduction"}'::jsonb WHERE id=a;
 GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'Own village update denied'; END IF;
 UPDATE public.villages SET phone='1234567890' WHERE id=b;
 GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'Cross village update allowed'; END IF;
 BEGIN UPDATE public.villages SET slug='bad-change' WHERE id=a; RAISE EXCEPTION 'Identity change allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE public.villages SET site_settings=site_settings||'{"theme":"bad-change"}'::jsonb WHERE id=a; RAISE EXCEPTION 'Global setting change allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 INSERT INTO storage.objects(bucket_id,name) VALUES ('village-media',a::text||'/dd7289ec-1d1f-4b11-8a76-46ca824bad41.jpg');
 UPDATE public.content_items SET image_url='https://nttnrfyidokwnkqrukdb.supabase.co/storage/v1/object/public/village-media/'||a::text||'/dd7289ec-1d1f-4b11-8a76-46ca824bad41.jpg' WHERE id='dd7289ec-1d1f-4b11-8a76-46ca824bad31';
 GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'Own photo update denied'; END IF;
 BEGIN UPDATE public.content_items SET title_mr='Bad change' WHERE id='dd7289ec-1d1f-4b11-8a76-46ca824bad31'; RAISE EXCEPTION 'Official name update allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE public.content_items SET image_url='https://evil.invalid/photo.jpg' WHERE id='dd7289ec-1d1f-4b11-8a76-46ca824bad31'; RAISE EXCEPTION 'Unapproved URL allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE public.content_items SET sort_order=12 WHERE id='dd7289ec-1d1f-4b11-8a76-46ca824bad31'; RAISE EXCEPTION 'Ordering allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 INSERT INTO public.content_items(village_id,kind,slug,title_mr,details) VALUES (a,'about_facts','total-population','Ignored','{"value":"123"}');
 IF NOT EXISTS(SELECT 1 FROM public.content_items WHERE village_id=a AND slug='total-population' AND title_mr='एकूण लोकसंख्या' AND details->>'value'='123') THEN RAISE EXCEPTION 'About insert not canonical'; END IF;
 BEGIN INSERT INTO public.content_items(village_id,kind,slug,title_mr) VALUES(a,'news','bad-news','Bad News'); RAISE EXCEPTION 'News insert allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 SELECT count(*) INTO n FROM public.submissions WHERE village_id=a; IF n<>1 THEN RAISE EXCEPTION 'Own submissions not readable'; END IF;
 SELECT count(*) INTO n FROM public.submissions WHERE village_id=b; IF n<>0 THEN RAISE EXCEPTION 'Other submissions visible'; END IF;
 UPDATE public.submissions SET status='reviewed' WHERE village_id=a;
 GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'Submission update allowed'; END IF;
 DELETE FROM public.content_items WHERE id='dd7289ec-1d1f-4b11-8a76-46ca824bad31';
 GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'Content deletion allowed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','dd7289ec-1d1f-4b11-8a76-46ca824bad12',true);
DO $$ DECLARE n integer; BEGIN
 UPDATE public.content_items SET title_mr='Admin allowed' WHERE id='dd7289ec-1d1f-4b11-8a76-46ca824bad31';
 GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'Editor regression'; END IF;
END $$;
RESET ROLE;
SELECT 'PASS: own photos, village info, contact, read-only submissions, tenant isolation, admin preserved' AS permission_test;
ROLLBACK;
