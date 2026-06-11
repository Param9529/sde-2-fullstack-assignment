import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { env } from '../src/config/env';

async function setup() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    multipleStatements: true,
  });

  try {
    console.log('Running schema.sql...');
    const schema = fs.readFileSync(path.join(__dirname, '../src/db/schema.sql'), 'utf8');
    await connection.query(schema);

    console.log('Running seed.sql...');
    const seed = fs.readFileSync(path.join(__dirname, '../src/db/seed.sql'), 'utf8');
    await connection.query(seed);

    console.log('Database setup complete.');
  } finally {
    await connection.end();
  }
}

setup().catch((err) => {
  console.error(err);
  process.exit(1);
});
