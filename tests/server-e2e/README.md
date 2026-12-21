# Server section end-to-end test (local, free)

Tests the "Kunden & Kasse" section (js/server.js) with the real supabase-js against a local copy
of the app's database: PostgreSQL 16 + all migrations from `../zapfzone-app/supabase/migrations`,
PostgREST 12 and the auth mock from `../zapfzone-app/tests/backend-e2e/mockauth.cjs`.
Nothing here talks to the real Supabase project.

```bash
./tests/server-e2e/reset-db.sh                 # fresh database zz_e2e
postgrest pg.conf &                            # see ../zapfzone-app/tests/backend-e2e/README.md
JWT_SECRET=... node ../zapfzone-app/tests/backend-e2e/mockauth.cjs &
python3 -m http.server 8765                    # from the folder with zapfzone-admin/ and zapfzone-app/
node tests/server-e2e/server-e2e.cjs           # 97 checks (needs migrations up to 000006)
```
