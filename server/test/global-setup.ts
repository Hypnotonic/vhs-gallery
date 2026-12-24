import { execSync } from 'node:child_process';
import 'dotenv/config';
import pg from 'pg';

/** Tests get a database of their own next to the working one: "<name>_test". */
export default async function globalSetup() {
  const url = new URL(process.env.DATABASE_URL ?? '');
  const name = `${url.pathname.slice(1)}_test`;
  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  const { rowCount } = await client.query(
    'SELECT 1 FROM pg_database WHERE datname = $1',
    [name],
  );
  if (!rowCount) await client.query(`CREATE DATABASE "${name}"`);
  await client.end();

  url.pathname = `/${name}`;
  process.env.DATABASE_URL = url.href;
  execSync('npx prisma migrate deploy', { stdio: 'pipe' });
}
