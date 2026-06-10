import dotenv from 'dotenv';
dotenv.config();

import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

// We make sure the pool is created only once in development to prevent hot-reload from exhausting DB connections.
let pool;
if (process.env.NODE_ENV === 'production') {
  pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
  });
} else {
  if (!global.dbPool) {
    global.dbPool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }
  pool = global.dbPool;
}

export const db = drizzle(pool, { schema });
