// Load the placeholder data from the command line, for the test site, where /seed is
// turned off (the server runs in production mode). See "Seed data" in
// docs/next-port/data-model.md.
//
//   npx tsx scripts/seed.ts --developer you@naperville203.org
//
// It uses the database named in MONGODB_URI, and refuses any database whose name doesn't
// start with peer-tutor-next-dev. --developer gives that email the developer role, so
// someone can hand out roles on the test site.
import { loadEnv } from './load-env';

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);
  let developerEmail: string | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--developer') developerEmail = args[++i];
    else fail(`Unknown option "${args[i]}". Usage: npx tsx scripts/seed.ts [--developer <email>]`);
  }
  if (args.includes('--developer') && !developerEmail?.includes('@')) {
    fail('--developer needs an email address.');
  }

  const envFile = loadEnv();
  if (!process.env.MONGODB_URI) fail(`MONGODB_URI is not set (looked in ${envFile}).`);
  // Imported after the settings are loaded, because the MongoDB client reads MONGODB_URI as
  // soon as it loads.
  const { seedDatabase, SeedRefusedError } = await import('@/app/lib/seed');
  const { default: client } = await import('@/app/lib/mongodb');
  try {
    const result = await seedDatabase({ developerEmail });
    console.log(`Seeded "${result.database}":`);
    for (const [name, count] of Object.entries(result.counts)) {
      console.log(`  ${name.padEnd(18)} ${count}`);
    }
    if (developerEmail) console.log(`${developerEmail.toLowerCase()} is a developer.`);
  } catch (error) {
    if (error instanceof SeedRefusedError) fail(error.message);
    throw error;
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
