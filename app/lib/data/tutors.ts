// Reads for the tutor roster.
import { getTutorsCollection, TutorDocument } from '@/app/lib/db';
import { Tutor } from '@/app/lib/definitions';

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
