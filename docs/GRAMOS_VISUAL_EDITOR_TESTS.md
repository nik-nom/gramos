# GramOS 6.10.8 visual editor — verification
Base: upstream 7f68f6b509d137f56b81aa02a36c34218eaf651e + Simple Admin 6.10.7.

Local verification:
- All JavaScript modules in both split apps pass node --check.
- tests/v6108-visual.mjs passes: actual renderer output using mocked database, gallery visibility in both apps, preserving uploaded photos, optional official placeholders and checklist, news and projects, page and custom-page selectors, admin and content staff routes, reviewer denial, restricted form guard.
- tests/v6107-simple-admin.mjs passes unchanged.
- Existing suite excluding optional browser integration: 9 pass and 6 fail. The same failures existed in the prior base: v6102-fast-render, v69-media-edit, v69-template-pdfs, v693-public-startup, v697-deployment, v699-startup. Do not interpret this as a fully green suite.
- Browser integration is supplied but not executed successfully: Playwright found, Chromium launcher has no executable in this environment. Run on a machine with a working Chromium (see command below).
- SQL has been reviewed statically only; production database is not connected and no migration has been executed.

## Before production
1. Back up the existing Supabase project. Record current policies/roles and confirm migrations through V5 are present. Apply database/16_visual_editor_content_staff.sql to a staging copy first. Do not run rollback unless necessary.
2. Create test staff accounts in two test villages and one platform admin. Verify via actual app and a regular authenticated Supabase session (never service-role): Content staff can insert/update news and photos, and replace official names/photos; cannot update their designation, order, status or move records across villages. Try direct PostgREST changes to another village, content kinds such as notices, villages settings, membership, submissions, private storage; all must fail. Reviewer must remain read-only, and normal editor/platform admin must retain permissions. Test anonymous public reads and no draft leakage.
3. Test staging both admin and public deployments: click Homepage banner, welcome, official cards; save, refresh preview; select another page; click a gallery category/record, add a photo, reorder, remove and restore; select custom pages; verify hiding empty photos doesn't delete records; turn placeholders back on; check real photos still show, text-only records remain readable, and original carousel works. Test mobile, desktop, translations, citizen submissions, domain and SEO.
4. Test preview does not submit citizen forms. Test cancel unsaved edits and publishing with pending unrelated settings drafts.
5. If staging passes, apply SQL to production then deploy both apps from the same Git commit. Assign a test restricted user before assigning real staff.
6. Verify real official positions in existing villages before editing, and review duplicate or legacy official slugs. Existing content remains stored.

Optional browser test: install Playwright separately in the development environment, then set CHROMIUM_PATH to a working Chromium executable and run node tests/v6108-visual-browser.mjs. All network requests in that test are blocked except the local test server; it mocks Supabase.

Rollback: deploy your previous Git commit (both apps), then execute database/16_visual_editor_content_staff_rollback.sql if necessary. Limited memberships remain dormant to avoid granting complaint access, until explicitly reassigned by Super Admin. Content and storage files are not removed.
