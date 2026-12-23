// Reads for the tutor roster.
import { getTutorsCollection, toObjectId, TutorDocument } from '@/app/lib/db';
import { Tutor, TutorContact, TutorSummary, TutorTableRow } from '@/app/lib/definitions';
import { fetchSessionCounts } from '@/app/lib/data/sessions';
import { fetchDaysMissed } from '@/app/lib/data/attendance';

// Convert a stored document into the serializable `Tutor` shape the UI expects.
export function toTutor(doc: TutorDocument): Tutor {
  return {
    _id: doc._id.toString(),
    email: doc.email,
    studentId: doc.studentId,
    firstName: doc.firstName,
    lastName: doc.lastName,
    grade: doc.grade,
    returning: doc.returning,
    lunchPeriod: doc.lunchPeriod,
    daysAvailable: doc.daysAvailable,
    classes: doc.classes,
    isActive: doc.isActive,
    pastSessionCount: doc.pastSessionCount,
  };
}

// The tutor record for an email address (the signed-in tutor's own record), or null.
export async function fetchTutorByEmail(email: string): Promise<Tutor | null> {
  try {
    const collection = await getTutorsCollection();
    const doc = await collection.findOne({ email: email.trim().toLowerCase() });
    return doc ? toTutor(doc) : null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the tutor.');
  }
}

// Every active tutor, by last name then first name.
export async function fetchActiveTutors(): Promise<Tutor[]> {
  try {
    const collection = await getTutorsCollection();
    const docs = await collection
      .find({ isActive: true })
      .sort({ lastName: 1, firstName: 1 })
      .toArray();
    return docs.map(toTutor);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the active tutors.');
  }
}

// The tutor with this student ID, or null.
export async function fetchTutorByStudentId(studentId: number): Promise<Tutor | null> {
  try {
    if (!Number.isInteger(studentId) || studentId <= 0) return null;
    const collection = await getTutorsCollection();
    const doc = await collection.findOne({ studentId });
    return doc ? toTutor(doc) : null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the tutor.');
  }
}

// "Find a tutor": the active tutors who list this class, by last name then first name.
// Only what students need to see.
export async function fetchActiveTutorsForClass(className: string): Promise<TutorSummary[]> {
  try {
    const collection = await getTutorsCollection();
    const docs = await collection
      .find({ classes: className, isActive: true })
      .project<Pick<Tutor, 'firstName' | 'lastName' | 'grade' | 'lunchPeriod' | 'daysAvailable'> & { _id: unknown }>({
        firstName: 1,
        lastName: 1,
        grade: 1,
        lunchPeriod: 1,
        daysAvailable: 1,
      })
      .sort({ lastName: 1, firstName: 1 })
      .toArray();
    return docs.map((doc) => ({
      _id: String(doc._id),
      firstName: doc.firstName,
      lastName: doc.lastName,
      grade: doc.grade,
      lunchPeriod: doc.lunchPeriod,
      daysAvailable: doc.daysAvailable,
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the tutors for that class.');
  }
}

// Every tutor who can be emailed, by last name: the lead's "message tutors" list.
export async function fetchTutorDirectory(): Promise<TutorContact[]> {
  try {
    const collection = await getTutorsCollection();
    const docs = await collection.find({ email: { $ne: '' } }).sort({ lastName: 1, firstName: 1 }).toArray();
    return docs.map((doc) => ({
      _id: doc._id.toString(),
      name: `${doc.firstName} ${doc.lastName}`,
      email: doc.email,
      lunchPeriod: doc.lunchPeriod,
      classes: doc.classes,
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the tutor list.');
  }
}

// One tutor by _id (from the URL), or null.
export async function fetchTutorById(id: string): Promise<Tutor | null> {
  try {
    const _id = toObjectId(id);
    if (!_id) return null;
    const doc = await (await getTutorsCollection()).findOne({ _id });
    return doc ? toTutor(doc) : null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the tutor.');
  }
}

// Every tutor, active or not, with total sessions and days missed: the tutor table.
export async function fetchTutorTable(): Promise<TutorTableRow[]> {
  try {
    const collection = await getTutorsCollection();
    const [docs, sessionCounts, daysMissed] = await Promise.all([
      collection.find({}).sort({ lastName: 1, firstName: 1 }).toArray(),
      fetchSessionCounts(),
      fetchDaysMissed(),
    ]);
    return docs.map((doc) => {
      const id = doc._id.toString();
      return { ...toTutor(doc), totalSessions: sessionCounts[id] ?? doc.pastSessionCount, daysMissed: daysMissed[id] ?? 0 };
    });
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the tutor table.');
  }
}
