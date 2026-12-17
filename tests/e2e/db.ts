import pg from "pg";
import { E2E_DATABASE_URL } from "./env";

const pool = new pg.Pool({ connectionString: E2E_DATABASE_URL, max: 2 });

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  return (await pool.query(text, params)).rows as T[];
}

export const close = () => pool.end();
