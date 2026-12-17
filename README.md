# Backend deployment

The backend build runs `db:migrate` before TypeScript compilation. The migration
creates the tables in `sql-commands.md` when they do not already exist. A
database connection or schema error fails the build rather than being ignored.

For Vercel, set the project Root Directory to `backend` and configure these
environment variables for the build:

- `DB_HOST`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
- `DB_PORT` (optional; defaults to `3306`)

The database and user must already exist, and the user must have permission to
create tables. Deployments run the migration again safely because the schema
uses `CREATE TABLE IF NOT EXISTS`.

// For local development, you can run the migration manually with:
ENV_FILE=.env.tidb npx auth@latest migrate --config ./src/auth.ts
