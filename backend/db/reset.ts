import { connect, migrate } from "./migrator.js";

if (!process.argv.includes("--yes")) {
  console.error("This deletes ALL data in the database. Run again with --yes to confirm: npm run db:reset -- --yes");
  process.exit(1);
}

const client = connect();
await client.connect();
try {
  await client.query("DROP SCHEMA public CASCADE");
  await client.query("CREATE SCHEMA public");
  console.log("Schema public dropped and recreated.");
  await migrate(client);
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await client.end();
}
