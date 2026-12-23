// Check the app's settings and database before (and after) starting it on a server. It
// prints no secrets, sends no email and changes no data.
//
//   npx tsx scripts/check-production.ts
//   npx tsx scripts/check-production.ts --skip-email   (don't log in to Gmail)
//
// It exits with code 1 if something needs fixing.
import { loadEnv } from './load-env';

const problems: string[] = [];
const warnings: string[] = [];
const ok = (message: string) => console.log(`  ok    ${message}`);

async function main() {
  const envFile = loadEnv();
  console.log(`Settings from ${envFile}\n`);
  const onServer = envFile === '.env.production.local';
  const emailMode = process.env.EMAIL_MODE ?? '(not set)';

  // 1. Settings
  console.log('Settings');
  const required = ['MONGODB_URI', 'AUTH_SECRET', 'AUTH_GOOGLE_ID', 'AUTH_GOOGLE_SECRET'];
  if (emailMode === 'send') required.push('EMAIL_USER', 'EMAIL_PASSWORD');
  for (const key of required) {
    if (process.env[key]) ok(`${key} is set`);
    else problems.push(`${key} is not set.`);
  }
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length < 32) {
    problems.push('AUTH_SECRET is too short: generate one with `openssl rand -base64 32`.');
  }
  if (onServer) {
    if (process.env.AUTH_TRUST_HOST !== 'true') {
      problems.push('AUTH_TRUST_HOST=true is needed behind nginx, or Google sign-in fails.');
    } else ok('AUTH_TRUST_HOST is true');
    if (!process.env.AUTH_URL?.startsWith('https://')) {
      problems.push('AUTH_URL must be the site\'s https address, e.g. https://peertutornextdev.nnhsse.org, or Google sign-in comes back to "localhost".');
    } else ok(`AUTH_URL is ${process.env.AUTH_URL}`);
  }
  if (emailMode === 'send') ok('EMAIL_MODE is send');
  else if (emailMode === 'log' || emailMode === '(not set)') {
    if (onServer) warnings.push(`EMAIL_MODE is ${emailMode}, so emails are only printed. That's right for the test site; the live app needs EMAIL_MODE=send.`);
    else ok(`EMAIL_MODE is ${emailMode} (emails are printed, not sent)`);
  } else problems.push(`EMAIL_MODE is "${emailMode}"; it must be log or send.`);

  // 2. Database
  console.log('\nDatabase');
  if (process.env.MONGODB_URI) {
    const { default: client } = await import('@/app/lib/mongodb');
    try {
      await client.connect();
      const db = client.db();
      const name = db.databaseName;
      ok(`connected; the app uses the database "${name}"`);
      if (name === 'test') {
        problems.push('MONGODB_URI names no database, or "test", the legacy one. Add the new database name, e.g. .../peer-tutor?retryWrites=true');
      }

      const count = (collection: string, filter = {}) => db.collection(collection).countDocuments(filter);
      const [users, admins, tutors, active, sessions, requests, attendance, settings] = await Promise.all([
        count('users'),
        count('users', { role: { $in: ['admin', 'developer'] } }),
        count('tutors'),
        count('tutors', { isActive: true }),
        count('tutoringSessions'),
        count('tutoringRequests'),
        count('attendance'),
        db.collection('settings').findOne({ _id: 'attendance' as never }),
      ]);
      ok(`${users} users (${admins} admins or developers), ${tutors} tutors (${active} active), ${sessions} sessions, ${requests} requests, ${attendance} attendance records`);
      if (admins === 0) {
        problems.push('No user is an admin or developer, so nobody can hand out roles. Run scripts/seed.ts --developer <email> (test site) or the migration with --developer <email>.');
      }
      if (!settings) warnings.push('There is no semester start yet, so days missed count every record. The migration and the seed set it.');
      const indexes = (await db.collection('users').indexes()).map((index) => index.name);
      if (!indexes.includes('email_1')) problems.push('The indexes are missing. The migration and the seed create them.');
      else ok('indexes are in place');
    } catch (error) {
      problems.push(`Could not use the database: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      await client.close();
    }
  }

  // 3. Email
  console.log('\nEmail');
  if (process.argv.includes('--skip-email')) {
    console.log('  skipped (--skip-email)');
  } else if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
    const { default: nodemailer } = await import('nodemailer');
    try {
      // Logs in to Gmail without sending anything.
      await nodemailer
        .createTransport({ service: 'gmail', auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD } })
        .verify();
      ok(`Gmail accepts the login for ${process.env.EMAIL_USER}`);
    } catch (error) {
      problems.push(`Gmail refused the login for ${process.env.EMAIL_USER}: ${error instanceof Error ? error.message : String(error)}. EMAIL_PASSWORD must be a 16-character app password.`);
    }
  } else {
    console.log('  not checked (EMAIL_USER and EMAIL_PASSWORD are not set)');
  }

  // 4. Things this script can't check
  console.log('\nCheck by hand');
  console.log(`  -     the Google OAuth client lists ${process.env.AUTH_URL || 'http://localhost:3000'}/api/auth/callback/google as a redirect URI`);
  console.log('  -     the OAuth consent screen is Internal, or published ("In production"), or students are refused');

  console.log('');
  for (const warning of warnings) console.log(`WARNING  ${warning}`);
  for (const problem of problems) console.log(`PROBLEM  ${problem}`);
  if (problems.length === 0) console.log(warnings.length ? 'No problems, but see the warnings.' : 'All checks passed.');
  process.exit(problems.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
