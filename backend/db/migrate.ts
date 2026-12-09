import { connect, migrate } from "./migrator.js";

const client = connect();
await client.connect();
try {
  await migrate(client);
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await client.end();
}
