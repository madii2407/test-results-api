import type { TestResult } from "./results.js";

// Anything that can run SQL. The live app passes in Postgres, the tests pass in PGlite.
export type Database = {
  query(sql: string, values?: unknown[]): Promise<{ rows: unknown[] }>;
};

export async function createTable(db: Database) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS results (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name TEXT NOT NULL,
      status TEXT NOT NULL,
      duration DOUBLE PRECISION NOT NULL
    )
  `);
}

// $1, $2 and $3 are filled in by the database, so user input is never run as SQL.
export async function saveResult(db: Database, result: TestResult) {
  await db.query(
    "INSERT INTO results (name, status, duration) VALUES ($1, $2, $3)",
    [result.name, result.status, result.duration],
  );
}

export async function getAll(db: Database) {
  const { rows } = await db.query(
    "SELECT name, status, duration FROM results ORDER BY id",
  );
  return rows as TestResult[];
}

export async function getFailed(db: Database) {
  const { rows } = await db.query(
    "SELECT name, status, duration FROM results WHERE status = 'failed' ORDER BY id",
  );
  return rows as TestResult[];
}

export async function getPassed(db: Database) {
  const { rows } = await db.query(
    "SELECT name, status, duration FROM results WHERE status = 'passed' ORDER BY id",
  );
  return rows as TestResult[];
}

export async function getSlow(db: Database) {
  const { rows } = await db.query(
    "SELECT name, status, duration FROM results WHERE duration > 200 ORDER BY id",
  );
  return rows as TestResult[];
}

export async function getFast(db: Database) {
  const { rows } = await db.query(
    "SELECT name, status, duration FROM results WHERE duration <= 200 ORDER BY id",
  );
  return rows as TestResult[];
}
