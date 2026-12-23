// Reads for users (everyone who has signed in or been given a role).
import { getTutorsCollection, getUsersCollection, UserDocument } from '@/app/lib/db';
import { User, UserRow } from '@/app/lib/definitions';

export function toUser(doc: UserDocument): User {
  return {
    _id: doc._id.toString(),
    email: doc.email,
    name: doc.name,
    role: doc.role,
  };
}

// The user with this email address, or null if they have never signed in or been added.
export async function fetchUserByEmail(email: string): Promise<User | null> {
  try {
    const collection = await getUsersCollection();
    const doc = await collection.findOne({ email: email.trim().toLowerCase() });
    return doc ? toUser(doc) : null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the user.');
  }
}

// Every user, by name, with whether they're an active or inactive tutor: the User roles page.
export async function fetchUsersWithTutorStatus(): Promise<UserRow[]> {
  try {
    const [users, tutors] = await Promise.all([
      (await getUsersCollection()).find({}).sort({ name: 1, email: 1 }).toArray(),
      (await getTutorsCollection()).find({}, { projection: { email: 1, isActive: 1 } }).toArray(),
    ]);
    const tutorActive = new Map(tutors.map((tutor) => [tutor.email, tutor.isActive]));
    return users.map((doc) => ({
      ...toUser(doc),
      tutorStatus: tutorActive.has(doc.email) ? (tutorActive.get(doc.email) ? 'Active' : 'Inactive') : null,
      lastSignInAt: doc.lastSignInAt?.toISOString() ?? null,
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the users.');
  }
}
