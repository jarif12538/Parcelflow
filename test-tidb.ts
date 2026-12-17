
import dotenv from 'dotenv';
import { createPool } from 'mysql2/promise';

// Load TiDB environment variables
dotenv.config({ path: '.env.tidb' });

const pool = createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    ssl: {
        minVersion: 'TLSv1.2'
    },

    waitForConnections: true,
    connectionLimit: 5
});

async function testConnection() {
    try {
        const [rows] = await pool.query(
            'SELECT DATABASE() AS databaseName, VERSION() AS version'
        );

        console.log('Successfully connected to TiDB!');
        console.log(rows);

    } catch (error) {
        console.error('TiDB connection failed:', error);

    } finally {
        await pool.end();
    }
}

testConnection();
