// Reads for users (everyone who has signed in or been given a role).
import { getUsersCollection, UserDocument } from '@/app/lib/db';
import { User } from '@/app/lib/definitions';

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
