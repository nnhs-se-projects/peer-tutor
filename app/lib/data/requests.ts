// Reads for tutoring requests.
import { getTutoringRequestsCollection, toObjectId, TutoringRequestDocument } from '@/app/lib/db';
import { RequestRow, RequestStatus, TutoringRequest } from '@/app/lib/definitions';
import { parseDateOnly, todayInSchoolZone, toDateOnlyString } from '@/app/lib/dates';

export function toRequest(doc: TutoringRequestDocument): TutoringRequest {
  return {
    _id: doc._id.toString(),
    studentFirstName: doc.studentFirstName,
    studentLastName: doc.studentLastName,
    subject: doc.subject,
    className: doc.className,
    topic: doc.topic,
    preferredDate: toDateOnlyString(doc.preferredDate),
    preferredPeriod: doc.preferredPeriod,
    notes: doc.notes,
    status: doc.status,
    tutorName: doc.tutorName,
    createdAt: doc.createdAt.toISOString(),
  };
}

// The requests a tutor has claimed and not logged yet, soonest first.
export async function fetchClaimedRequests(tutorId: string): Promise<TutoringRequest[]> {
  try {
    const id = toObjectId(tutorId);
    if (!id) return [];
    const collection = await getTutoringRequestsCollection();
    const docs = await collection
      .find({ tutorId: id, status: 'accepted' })
      .sort({ preferredDate: 1, createdAt: 1 })
      .toArray();
    return docs.map(toRequest);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch your claimed requests.');
  }
}

// The general request board for a tutor: pending requests for classes the tutor can help
// with, whose date hasn't passed (in Chicago), newest first.
export async function fetchOpenRequestsForTutor(tutor: { classes: string[] }): Promise<TutoringRequest[]> {
  try {
    if (tutor.classes.length === 0) return [];
    const collection = await getTutoringRequestsCollection();
    const docs = await collection
      .find({
        status: 'pending',
        className: { $in: tutor.classes },
        preferredDate: { $gte: parseDateOnly(todayInSchoolZone())! },
      })
      .sort({ createdAt: -1 })
      .toArray();
    return docs.map(toRequest);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the request board.');
  }
}

// Every request (or those with one status), newest first: the admin requests page.
export async function fetchAllRequests(status?: RequestStatus): Promise<RequestRow[]> {
  try {
    const collection = await getTutoringRequestsCollection();
    const docs = await collection.find(status ? { status } : {}).sort({ createdAt: -1 }).toArray();
    return docs.map((doc) => ({ ...toRequest(doc), studentEmail: doc.studentEmail }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the tutoring requests.');
  }
}
