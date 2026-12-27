import pg from "pg";
import { createApp } from "./app.js";
import { createTable } from "./db.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. See the README.");
}

const db = new pg.Pool({ connectionString });
// The database closes idle connections. Without this line, that would crash the app.
db.on("error", (err) => console.error("Idle database connection closed:", err.message));

await createTable(db);

const port = Number(process.env.PORT ?? 3000);

createApp(db).listen(port, () => {
  console.log(`Listening on http://localhost:${port}`);
});
