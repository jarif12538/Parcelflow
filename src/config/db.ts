import dotenv from 'dotenv';
import { createPool } from 'mysql2/promise';

dotenv.config({ path: process.env.ENV_FILE || '.env' });

const env = (name: string) => process.env[name] ?? process.env[name.toLowerCase()];

export const pool = createPool({
  host: env('DB_HOST') || 'localhost',
  port: Number(env('DB_PORT')) || 3306,
  user: env('DB_USER') || 'root',
  password: env('DB_PASSWORD') || '',
  database: env('DB_NAME') || 'Parcel_Flow',

  // Enable SSL if the environment variable DB_SSL is set to 'true'
  // localhost connections will not use SSL, but remote connections will require it
  
  ssl: env ('DB_SSL') === 'true' ? {
    minVersion: 'TLSv1.2',
  } : undefined,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});