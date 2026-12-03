/* Creates/updates the database tables over HTTPS (port 443) instead of `prisma db push`,
 * which needs port 5432. Run: npm run db:setup */
import { execSync } from "node:child_process";
import { Pool, neonConfig } from "@neondatabase/serverless";

if (typeof WebSocket !== "undefined") neonConfig.webSocketConstructor = WebSocket;

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query(
    "select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name = 'User'",
  );
  if (rows[0].n > 0) {
    console.log("Tables already exist. Nothing to do.");
  } else {
    const sql = execSync("npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script", {
      encoding: "utf8",
    });
    await pool.query(sql);
    console.log("Tables created.");
  }
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
