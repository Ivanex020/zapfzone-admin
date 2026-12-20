#!/usr/bin/env bash
# Fresh local test database zz_e2e: Supabase stub + all app migrations (from ../zapfzone-app).
set -eo pipefail
APP="${APP_DIR:-$(cd "$(dirname "$0")/../../../zapfzone-app" && pwd)}"
q(){ su postgres -c "PGOPTIONS=-cclient_min_messages=warning psql -q -At -v ON_ERROR_STOP=1 -d $1 -f $2" >/dev/null; }
su postgres -c "dropdb --if-exists --force zz_e2e" && su postgres -c "createdb zz_e2e"
q zz_e2e "$APP/supabase/tests/local_supabase_stub.sql"
for f in "$APP"/supabase/migrations/*.sql; do q zz_e2e "$f"; done
echo "zz_e2e ready"
