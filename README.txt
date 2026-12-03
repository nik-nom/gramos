GramOS 6.10.6 — guarded edit audit patch

This is a patch archive, NOT a full repository. It targets the leadership1
source inspected on GitHub. Network checkout was blocked in the authoring
runtime. No live browser or Supabase tests have been performed. This patch
is not a guarantee that every admin editor works.

Prerequisites: Node.js and a clean local checkout of nik-nom/gramos.
Keep your current database, authentication and environment configuration.

1. Extract this ZIP to your Downloads directory, so apply.mjs is inside
   ~/Downloads/GramOS-Edit-Audit/ .
2. In Terminal:
   cd ~/gramos
   git status --short
   git pull --ff-only origin main
   node ~/Downloads/GramOS-Edit-Audit/apply.mjs . --check
   node ~/Downloads/GramOS-Edit-Audit/apply.mjs .
   git diff --check
   git diff --stat
   node --test tests
3. Read the diff. If the repository tests fail or the source differs,
   stop. No dependency or migration is required by this patch.
4. Before deployment, use an authorized editor account on a test village:
   - Add a test banner and gallery photo; verify counts on the relevant list.
   - Change order and verify actual public slide order. The separate main
     banner still takes precedence, and labeled sample slides may fill gaps.
   - Remove a test photo, check public view, restore it as draft, republish.
   - Add a CM record, edit both names, upload a JPG/PNG/WebP, save and reload.
   - Replace and remove that photo; ensure the public portrait updates.
   - Check draft/published status and all other fixed official positions.
   - Archive a test official and verify the fixed editor links to Restore.
   - Test another editor changing a record after the form has loaded.
   - Test navigation, autoplay, mobile layout and reduced motion.
   - Smoke-test all other admin pages; don't use real citizen submissions.
   - Verify a viewer/reviewer cannot edit or upload.
5. After validation, commit the six source-file changes and make a complete
   tracked-source ZIP locally (not .git or untracked secrets):
   git add apps/admin
   git commit -m "Harden carousel and leadership editing"
   git archive --format=zip --output="$HOME/Desktop/GramOS-Updated.zip" HEAD
   git push origin main
   (Only push when satisfied with the test results and reviewed the diff.)

Scope: archived/duplicate slot notices and links; deputy position labels;
blocked cards no longer stop saves for other positions; conditional update
on updated_at; photo count explanation; aligned cache keys. Existing photo
sample behavior and animation implementation remain unchanged. Older
custom-slug records remain visible; manual reconciliation is needed before
creating replacement fixed slots, to avoid displaying duplicate people.
Multiple record saves are not atomic, and upload failures may leave unused
storage objects. Database uniqueness, RLS, live upload behavior, deployment
routing and all other editors require real environment testing.

Validation performed here: Node syntax check of the patch, synthetic
source anchor and version handling tests, ZIP integrity. Full repository
source and test suite unavailable in this runtime. Run node test.mjs to
repeat the synthetic tests.
