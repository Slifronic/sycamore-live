// Dev and test only: mint a signed-in session for a seeded account on a LOCAL
// database, so end-to-end tests and QA can act as a volunteer or an org
// without the email-code round trip. Refuses any non-local DATABASE_URL.
//   node tests/e2e/dev-session.mjs vol ana@example.test   → prints sm_vol=<token>
//   node tests/e2e/dev-session.mjs org sam@riverside.test → prints sm_org=<token>
import { createHash, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import postgres from 'postgres';

if (!process.env.DATABASE_URL && existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = new URL(process.env.DATABASE_URL ?? '');
if (!['localhost', '127.0.0.1', '::1'].includes(url.hostname)) {
  console.error(`dev-session refuses a non-local database (${url.hostname}).`);
  process.exit(1);
}
const [kind, email] = process.argv.slice(2);
if (!['vol', 'org'].includes(kind) || !email) {
  console.error('usage: node tests/e2e/dev-session.mjs vol|org <email>');
  process.exit(1);
}
const sql = postgres(url.toString(), { max: 1 });
const token = randomBytes(32).toString('hex');
const hash = createHash('sha256').update(token).digest('hex');
try {
  if (kind === 'vol') {
    const [v] = await sql`select id from volunteer where lower(email) = lower(${email})`;
    if (!v) throw new Error(`No volunteer ${email}`);
    await sql`insert into auth_session (token_hash, kind, volunteer_id, expires_at, user_agent)
      values (${hash}, 'vol', ${v.id}, now() + interval '1 day', 'dev-session')`;
  } else {
    const [o] = await sql`select id from org where lower(contact_email) = lower(${email})`;
    if (!o) throw new Error(`No org ${email}`);
    await sql`insert into auth_session (token_hash, kind, org_id, expires_at, user_agent)
      values (${hash}, 'org', ${o.id}, now() + interval '1 day', 'dev-session')`;
  }
  console.log(`${kind === 'vol' ? 'sm_vol' : 'sm_org'}=${token}`);
} finally {
  await sql.end();
}
