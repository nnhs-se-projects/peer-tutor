'use server';

import { ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getUsersCollection, toObjectId } from '@/app/lib/db';
import { FormState } from '@/app/lib/definitions';
import { isAllowedEmail, ROLES } from '@/app/lib/roles';
import { CurrentUser, requireRole } from '@/app/lib/session';

// Only someone acting as a developer (not viewing as anything else) can give the developer
// role or change a developer's role.
const actingAsDeveloper = (user: CurrentUser) => user.realRole === 'developer' && user.role === 'developer';
const ONLY_DEVELOPERS = "Only a developer can give the developer role or change a developer's role.";

// An admin changes someone's role on the User roles page. It applies on that person's next
// page load. Nobody can change their own role, so an admin can't lock themselves out.
export async function changeRole(userId: string, prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole('admin');
  const id = toObjectId(userId);
  const role = z.enum(ROLES).safeParse(formData.get('role'));
  if (!id || !role.success) return { message: 'Please choose a role.' };

  try {
    const users = await getUsersCollection();
    const target = await users.findOne({ _id: id });
    if (!target) return { message: 'That user no longer exists.' };
    if (target.email === user.email) return { message: "You can't change your own role." };
    if ((role.data === 'developer' || target.role === 'developer') && !actingAsDeveloper(user)) return { message: ONLY_DEVELOPERS };
    await users.updateOne({ _id: id }, { $set: { role: role.data } });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to change the role.' };
  }

  revalidatePath('/admin/users');
  return { ok: true, message: 'Saved.' };
}

const AddUserSchema = z.object({
  email: z.string().trim().toLowerCase().refine(isAllowedEmail, { message: 'Please enter a District 203 email address.' }),
  role: z.enum(ROLES, { message: 'Please choose a role.' }),
});

// An admin adds someone who hasn't signed in yet (a new teacher, say) with a role. Their
// name comes from Google when they first sign in.
export async function addUser(prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole('admin');
  const validated = AddUserSchema.safeParse({ email: formData.get('email') ?? '', role: formData.get('role') ?? '' });
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors, message: 'The person was not added.', values: { email: String(formData.get('email') ?? ''), role: String(formData.get('role') ?? '') } };
  }
  const { email, role } = validated.data;
  if (role === 'developer' && !actingAsDeveloper(user)) return { message: ONLY_DEVELOPERS, values: { email, role } };

  try {
    const users = await getUsersCollection();
    if (await users.findOne({ email })) {
      return { errors: { email: ['That person is already in the table below. Change their role there.'] }, message: 'The person was not added.', values: { email, role } };
    }
    await users.insertOne({ _id: new ObjectId(), email, name: email.split('@')[0], role, googleId: null, createdAt: new Date(), lastSignInAt: null });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to add the person.', values: { email, role } };
  }

  revalidatePath('/admin/users');
  return { ok: true, message: `Added ${email} as ${role}.` };
}
