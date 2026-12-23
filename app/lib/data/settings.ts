// Reads for app-wide settings.
import { getSettingsCollection } from '@/app/lib/db';
import { toDateOnlyString } from '@/app/lib/dates';

// The date days missed count from, as stored (12:00 UTC), or null if it was never set.
export async function getSemesterStartDate(): Promise<Date | null> {
  const collection = await getSettingsCollection();
  const settings = await collection.findOne({ _id: 'attendance' });
  return settings?.semesterStart ?? null;
}

// The semester start as "YYYY-MM-DD", or null if it was never set.
export async function fetchSemesterStart(): Promise<string | null> {
  try {
    const date = await getSemesterStartDate();
    return date ? toDateOnlyString(date) : null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the semester start.');
  }
}
