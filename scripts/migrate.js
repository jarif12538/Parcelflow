import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: process.env.ENV_FILE || '.env' });

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const env = (name) => process.env[name] ?? process.env[name.toLowerCase()];

async function migrate() {
  const required = ['DB_HOST', 'DB_USER', 'DB_NAME'];
  const missing = required.filter((name) => !env(name));

  if (missing.length > 0) {
    throw new Error(`Missing required database environment variables: ${missing.join(', ')}`);
  }
// this comes from the sql-commands.md file which contains the SQL commands to create the database schema
  const schemaPath = path.resolve(__dirname, '../sql-commands.md');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  const statements = schema
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);

  const connection = await mysql.createConnection({
    host: env('DB_HOST'),
    port: Number(env('DB_PORT')) || 3306,
    user: env('DB_USER'),
    password: env('DB_PASSWORD') ?? env('db_password') ?? '',
    database: env('DB_NAME'),
    ssl: {
      minVersion: 'TLSv1.2',
    },
  });

  try {
    for (const statement of statements) {
      await connection.query(statement);
    }

    console.log(`Database schema is ready (${statements.length} statements).`);
  } finally {
    await connection.end();
  }
}

migrate().catch((error) => {
  console.error('Database schema migration failed:', error);
  process.exitCode = 1;
});
