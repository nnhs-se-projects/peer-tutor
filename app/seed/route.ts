// Route Handler that loads placeholder data for development.
// Visit /seed to replace the data in your development database with the placeholders in
// app/lib/placeholder-data.ts. Your own user is kept, so you keep your role. It refuses to
// run in production, and refuses any database that isn't a development one (see
// app/lib/seed.ts). On the test site, use scripts/seed.ts instead.
import { seedDatabase, SeedRefusedError } from '@/app/lib/seed';

export async function GET() {
  if (process.env.NODE_ENV === 'production') {
    return Response.json(
      { error: 'The seed route is turned off in production. On the test site, run scripts/seed.ts.' },
      { status: 403 },
    );
  }

  try {
    const result = await seedDatabase();
    return Response.json({ message: 'Database seeded successfully', ...result });
  } catch (error) {
    if (error instanceof SeedRefusedError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    console.error('Seed Error:', error);
    return Response.json({ error: String(error) }, { status: 500 });
  }
}
