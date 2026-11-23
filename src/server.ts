import app from './app';
import { pool } from './config/db';


const port = process.env.PORT || 5000;

async function startServer() {
    try {
        const [rows] = await pool.query(
            'select Database() AS databsename'
        );
        console.log(`Connected to the database successfully?`);
        console.log (rows);

        app.listen(port, () => {
            console.log(`http://localhost:${port}`);
        });

    } catch (error) {
        console.error('Error connecting to the database:', error);
        process.exit(1);
    }
}

startServer();
