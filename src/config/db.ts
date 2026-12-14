import 'dotenv/config';
import { createPool } from 'mysql2/promise';

const env = (name: string) => process.env[name] ?? process.env[name.toLowerCase()];

export const pool = createPool({
  host: env('DB_HOST') || 'localhost',
  port: Number(env('DB_PORT')) || 3306,
  user: env('DB_USER') || 'root',
  password: env('DB_PASSWORD') || '',
  database: env('DB_NAME') || 'Parcel_Flow',
  ssl: {
    minVersion: 'TLSv1.2',
  },

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});