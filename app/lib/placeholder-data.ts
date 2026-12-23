// Placeholder data for /seed and scripts/seed.ts (see "Seed data" in
// docs/next-port/data-model.md). Every person has an @example.com address, so nothing can
// ever email a real person. Dates are counted in school days from today (negative is in the
// past); app/lib/seed.ts turns them into real dates. Attendance is generated there too.
import { Role } from '@/app/lib/roles';
import { Grade, LunchPeriod, Weekday } from '@/app/lib/courses';
import { RequestStatus } from '@/app/lib/definitions';

export const PLACEHOLDER_EMAIL_DOMAIN = 'example.com';

type PlaceholderTutor = {
  _id: string;
  email: string;
  studentId: number;
  firstName: string;
  lastName: string;
  grade: Grade;
  returning: boolean;
  lunchPeriod: LunchPeriod;
  daysAvailable: Weekday[];
  classes: string[];
  isActive: boolean;
  pastSessionCount: number;
  role: Role; // for the tutor's users document (inactive tutors get 'student')
};

// 15 tutors, 5 per lunch period; two are inactive, and two are leads.
export const tutors: PlaceholderTutor[] = [
  {
    _id: '66a000000000000000000001',
    email: 'ava.nguyen@example.com',
    studentId: 900101,
    firstName: 'Ava',
    lastName: 'Nguyen',
    grade: 12,
    returning: true,
    lunchPeriod: 4,
    daysAvailable: ['Monday', 'Wednesday', 'Friday'],
    classes: ['Algebra 1', 'Geometry', 'Algebra 2'],
    isActive: true,
    pastSessionCount: 12,
    role: 'lead',
  },
  {
    _id: '66a000000000000000000002',
    email: 'ben.ortiz@example.com',
    studentId: 900102,
    firstName: 'Ben',
    lastName: 'Ortiz',
    grade: 11,
    returning: true,
    lunchPeriod: 4,
    daysAvailable: ['Tuesday', 'Thursday'],
    classes: ['Chemistry', 'Biology'],
    isActive: true,
    pastSessionCount: 4,
    role: 'tutor',
  },
  {
    _id: '66a000000000000000000003',
    email: 'chloe.park@example.com',
    studentId: 900103,
    firstName: 'Chloe',
    lastName: 'Park',
    grade: 10,
    returning: false,
    lunchPeriod: 4,
    daysAvailable: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    classes: ['Spanish 1', 'Spanish 2'],
    isActive: true,
    pastSessionCount: 0,
    role: 'tutor',
  },
  {
    _id: '66a000000000000000000004',
    email: 'diego.ramos@example.com',
    studentId: 900104,
    firstName: 'Diego',
    lastName: 'Ramos',
    grade: 12,
    returning: true,
    lunchPeriod: 4,
    daysAvailable: ['Monday', 'Thursday'],
    classes: ['Precalculus', 'AP Calculus AB'],
    isActive: true,
    pastSessionCount: 8,
    role: 'tutor',
  },
  {
    _id: '66a000000000000000000005',
    email: 'emma.schultz@example.com',
    studentId: 900105,
    firstName: 'Emma',
    lastName: 'Schultz',
    grade: 9,
    returning: false,
    lunchPeriod: 4,
    daysAvailable: ['Wednesday', 'Friday'],
    classes: ['English 1', 'World History'],
    isActive: false,
    pastSessionCount: 0,
    role: 'student',
  },
  {
    _id: '66a000000000000000000006',
    email: 'felix.turner@example.com',
    studentId: 900106,
    firstName: 'Felix',
    lastName: 'Turner',
    grade: 11,
    returning: true,
    lunchPeriod: 5,
    daysAvailable: ['Monday', 'Tuesday', 'Wednesday'],
    classes: ['Geometry', 'Algebra 2', 'Precalculus'],
    isActive: true,
    pastSessionCount: 6,
    role: 'lead',
  },
  {
    _id: '66a000000000000000000007',
    email: 'grace.ueda@example.com',
    studentId: 900107,
    firstName: 'Grace',
    lastName: 'Ueda',
    grade: 12,
    returning: true,
    lunchPeriod: 5,
    daysAvailable: ['Tuesday', 'Thursday', 'Friday'],
    classes: ['Physics', 'AP Physics 1'],
    isActive: true,
    pastSessionCount: 10,
    role: 'tutor',
  },
  {
    _id: '66a000000000000000000008',
    email: 'hannah.vogel@example.com',
    studentId: 900108,
    firstName: 'Hannah',
    lastName: 'Vogel',
    grade: 10,
    returning: false,
    lunchPeriod: 5,
    daysAvailable: ['Monday', 'Wednesday', 'Friday'],
    classes: ['Biology', 'Chemistry'],
    isActive: true,
    pastSessionCount: 0,
    role: 'tutor',
  },
  {
    _id: '66a000000000000000000009',
    email: 'isaac.walsh@example.com',
    studentId: 900109,
    firstName: 'Isaac',
    lastName: 'Walsh',
    grade: 11,
    returning: false,
    lunchPeriod: 5,
    daysAvailable: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    classes: ['English 2', 'American Studies'],
    isActive: true,
    pastSessionCount: 0,
    role: 'tutor',
  },
  {
    _id: '66a00000000000000000000a',
    email: 'jada.xu@example.com',
    studentId: 900110,
    firstName: 'Jada',
    lastName: 'Xu',
    grade: 12,
    returning: true,
    lunchPeriod: 5,
    daysAvailable: ['Tuesday', 'Thursday'],
    classes: ['AP Calculus AB', 'AP Statistics'],
    isActive: true,
    pastSessionCount: 3,
    role: 'tutor',
  },
  {
    _id: '66a00000000000000000000b',
    email: 'kai.young@example.com',
    studentId: 900111,
    firstName: 'Kai',
    lastName: 'Young',
    grade: 11,
    returning: true,
    lunchPeriod: 6,
    daysAvailable: ['Monday', 'Wednesday'],
    classes: ['Spanish 1', 'Spanish 2', 'Spanish 3'],
    isActive: true,
    pastSessionCount: 5,
    role: 'tutor',
  },
  {
    _id: '66a00000000000000000000c',
    email: 'lena.zimmer@example.com',
    studentId: 900112,
    firstName: 'Lena',
    lastName: 'Zimmer',
    grade: 10,
    returning: false,
    lunchPeriod: 6,
    daysAvailable: ['Tuesday', 'Thursday', 'Friday'],
    classes: ['Algebra 1', 'Geometry'],
    isActive: true,
    pastSessionCount: 0,
    role: 'tutor',
  },
  {
    _id: '66a00000000000000000000d',
    email: 'mateo.alvarez@example.com',
    studentId: 900113,
    firstName: 'Mateo',
    lastName: 'Alvarez',
    grade: 12,
    returning: true,
    lunchPeriod: 6,
    daysAvailable: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    classes: ['World History', 'AP Human Geography'],
    isActive: true,
    pastSessionCount: 7,
    role: 'tutor',
  },
  {
    _id: '66a00000000000000000000e',
    email: 'nora.becker@example.com',
    studentId: 900114,
    firstName: 'Nora',
    lastName: 'Becker',
    grade: 9,
    returning: false,
    lunchPeriod: 6,
    daysAvailable: ['Wednesday', 'Friday'],
    classes: ['Honors Chemistry'],
    isActive: true,
    pastSessionCount: 0,
    role: 'tutor',
  },
  {
    _id: '66a00000000000000000000f',
    email: 'owen.castillo@example.com',
    studentId: 900115,
    firstName: 'Owen',
    lastName: 'Castillo',
    grade: 12,
    returning: true,
    lunchPeriod: 6,
    daysAvailable: ['Monday', 'Friday'],
    classes: ['Algebra 2'],
    isActive: false,
    pastSessionCount: 2,
    role: 'student',
  },
];

// Staff who aren't tutors.
export const staff: { email: string; name: string; role: Role }[] = [
  { email: 'terry.teacher@example.com', name: 'Terry Teacher', role: 'teacher' },
  { email: 'alex.admin@example.com', name: 'Alex Admin', role: 'admin' },
];

// Students who ask for tutoring.
export const tutees = [
  { firstName: 'Sam', lastName: 'Lee', email: 'sam.lee@example.com', studentNumber: '900201', grade: '9' },
  { firstName: 'Priya', lastName: 'Shah', email: 'priya.shah@example.com', studentNumber: '900202', grade: '10' },
  { firstName: 'Marcus', lastName: 'Bell', email: 'marcus.bell@example.com', studentNumber: '900203', grade: '9' },
  { firstName: 'Lucia', lastName: 'Romero', email: 'lucia.romero@example.com', studentNumber: '900204', grade: '11' },
  { firstName: 'Theo', lastName: 'Grant', email: 'theo.grant@example.com', studentNumber: '900205', grade: '10' },
  { firstName: 'Maya', lastName: 'Fischer', email: 'maya.fischer@example.com', studentNumber: '900206', grade: '9' },
  { firstName: 'Jonah', lastName: 'Kim', email: 'jonah.kim@example.com', studentNumber: '900207', grade: '12' },
  { firstName: 'Zoe', lastName: 'Patel', email: 'zoe.patel@example.com', studentNumber: '900208', grade: '10' },
];

// Requests in every state: pending ones in the coming days (one for a class no tutor
// has), one whose date has passed, accepted ones and completed ones (each completed one
// has the session that completed it, below).
export const requests: {
  _id: string;
  tutee: number; // index in tutees
  subject: string;
  className: string;
  topic: string;
  notes: string;
  schoolDaysFromToday: number;
  preferredPeriod: LunchPeriod;
  status: RequestStatus;
  tutorId: string | null;
  responseMessage: string;
}[] = [
  {
    _id: '66b000000000000000000001',
    tutee: 0,
    subject: 'Math',
    className: 'Algebra 1',
    topic: 'Solving two-step equations',
    notes: 'I have a quiz on Friday.',
    schoolDaysFromToday: 1,
    preferredPeriod: 4,
    status: 'pending',
    tutorId: null,
    responseMessage: '',
  },
  {
    _id: '66b000000000000000000002',
    tutee: 1,
    subject: 'Science',
    className: 'Chemistry',
    topic: 'Balancing equations',
    notes: '',
    schoolDaysFromToday: 2,
    preferredPeriod: 4,
    status: 'pending',
    tutorId: null,
    responseMessage: '',
  },
  {
    _id: '66b000000000000000000003',
    tutee: 2,
    subject: 'World & Classical Language',
    className: 'Spanish 2',
    topic: 'Preterite vs. imperfect',
    notes: '',
    schoolDaysFromToday: 3,
    preferredPeriod: 6,
    status: 'pending',
    tutorId: null,
    responseMessage: '',
  },
  {
    _id: '66b000000000000000000004',
    tutee: 3,
    subject: 'Math',
    className: 'AP Calculus AB',
    topic: 'Related rates',
    notes: 'Bring the review packet.',
    schoolDaysFromToday: 1,
    preferredPeriod: 5,
    status: 'pending',
    tutorId: null,
    responseMessage: '',
  },
  {
    _id: '66b000000000000000000005',
    tutee: 4,
    subject: 'Fine Arts',
    className: 'AP Art History',
    topic: 'Unit 3 image set',
    notes: '',
    schoolDaysFromToday: 2,
    preferredPeriod: 5,
    status: 'pending',
    tutorId: null,
    responseMessage: '',
  },
  {
    _id: '66b000000000000000000006',
    tutee: 5,
    subject: 'Math',
    className: 'Geometry',
    topic: 'Proofs with congruent triangles',
    notes: '',
    schoolDaysFromToday: -2,
    preferredPeriod: 4,
    status: 'pending',
    tutorId: null,
    responseMessage: '',
  },
  {
    _id: '66b000000000000000000007',
    tutee: 6,
    subject: 'Math',
    className: 'Precalculus',
    topic: 'Unit circle',
    notes: '',
    schoolDaysFromToday: 1,
    preferredPeriod: 5,
    status: 'accepted',
    tutorId: '66a000000000000000000006',
    responseMessage: 'See you in the library at the start of lunch!',
  },
  {
    _id: '66b000000000000000000008',
    tutee: 7,
    subject: 'World & Classical Language',
    className: 'Spanish 1',
    topic: 'Vocabulary for the chapter test',
    notes: '',
    schoolDaysFromToday: 2,
    preferredPeriod: 6,
    status: 'accepted',
    tutorId: '66a00000000000000000000b',
    responseMessage: 'I will bring flash cards.',
  },
  {
    _id: '66b000000000000000000009',
    tutee: 0,
    subject: 'Math',
    className: 'Geometry',
    topic: 'Area of composite figures',
    notes: '',
    schoolDaysFromToday: -5,
    preferredPeriod: 4,
    status: 'completed',
    tutorId: '66a000000000000000000001',
    responseMessage: 'Sounds good.',
  },
  {
    _id: '66b00000000000000000000a',
    tutee: 2,
    subject: 'Science',
    className: 'Physics',
    topic: 'Free-body diagrams',
    notes: '',
    schoolDaysFromToday: -8,
    preferredPeriod: 5,
    status: 'completed',
    tutorId: '66a000000000000000000007',
    responseMessage: 'Happy to help!',
  },
];

// About 40 sessions over the past month.
export const sessions: {
  _id: string;
  tutorId: string;
  tutee: number; // index in tutees
  schoolDaysFromToday: number;
  period: string;
  department: string;
  className: string;
  focus: string;
  workAccomplished: string;
  isMakeup: boolean;
  requestId: string | null;
}[] = [
  { _id: '66c000000000000000000001', tutorId: '66a000000000000000000001', tutee: 0, schoolDaysFromToday: -5, period: '4th', department: 'Math', className: 'Geometry', focus: 'Concept review', workAccomplished: 'Worked through the problems from the request.', isMakeup: false, requestId: '66b000000000000000000009' },
  { _id: '66c000000000000000000002', tutorId: '66a000000000000000000007', tutee: 2, schoolDaysFromToday: -8, period: '5th', department: 'Science', className: 'Physics', focus: 'Concept review', workAccomplished: 'Worked through the problems from the request.', isMakeup: false, requestId: '66b00000000000000000000a' },
  { _id: '66c000000000000000000003', tutorId: '66a000000000000000000001', tutee: 0, schoolDaysFromToday: -1, period: '4th', department: 'Math', className: 'Algebra 1', focus: 'Homework help', workAccomplished: 'Worked through the practice problems together.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000004', tutorId: '66a000000000000000000007', tutee: 1, schoolDaysFromToday: -8, period: '5th', department: 'Science', className: 'AP Physics 1', focus: 'Test review', workAccomplished: 'Reviewed notes and made a study guide.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000005', tutorId: '66a000000000000000000006', tutee: 2, schoolDaysFromToday: -15, period: '5th', department: 'Math', className: 'Precalculus', focus: 'Quiz corrections', workAccomplished: 'Corrected the missed quiz questions.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000006', tutorId: '66a000000000000000000002', tutee: 3, schoolDaysFromToday: -2, period: '4th', department: 'Science', className: 'Biology', focus: 'Concept review', workAccomplished: 'Explained the main ideas with examples.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000007', tutorId: '66a000000000000000000004', tutee: 4, schoolDaysFromToday: -9, period: '4th', department: 'Math', className: 'Precalculus', focus: 'Project help', workAccomplished: 'Planned the project outline.', isMakeup: true, requestId: null },
  { _id: '66c000000000000000000008', tutorId: '66a00000000000000000000b', tutee: 5, schoolDaysFromToday: -16, period: 'WIN', department: 'World & Classical Language', className: 'Spanish 3', focus: 'Homework help', workAccomplished: 'Worked through the practice problems together.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000009', tutorId: '66a00000000000000000000d', tutee: 6, schoolDaysFromToday: -3, period: '6th', department: 'Social Studies', className: 'World History', focus: 'Test review', workAccomplished: 'Reviewed notes and made a study guide.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000000a', tutorId: '66a00000000000000000000a', tutee: 7, schoolDaysFromToday: -10, period: 'RAT', department: 'Math', className: 'AP Statistics', focus: 'Quiz corrections', workAccomplished: 'Corrected the missed quiz questions.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000000b', tutorId: '66a000000000000000000008', tutee: 0, schoolDaysFromToday: -17, period: '5th', department: 'Science', className: 'Biology', focus: 'Concept review', workAccomplished: 'Explained the main ideas with examples.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000000c', tutorId: '66a000000000000000000003', tutee: 1, schoolDaysFromToday: -4, period: '4th', department: 'World & Classical Language', className: 'Spanish 2', focus: 'Project help', workAccomplished: 'Planned the project outline.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000000d', tutorId: '66a00000000000000000000c', tutee: 2, schoolDaysFromToday: -11, period: '6th', department: 'Math', className: 'Algebra 1', focus: 'Homework help', workAccomplished: 'Worked through the practice problems together.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000000e', tutorId: '66a000000000000000000009', tutee: 3, schoolDaysFromToday: -18, period: '5th', department: 'English', className: 'American Studies', focus: 'Test review', workAccomplished: 'Reviewed notes and made a study guide.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000000f', tutorId: '66a00000000000000000000e', tutee: 4, schoolDaysFromToday: -5, period: '6th', department: 'Science', className: 'Honors Chemistry', focus: 'Quiz corrections', workAccomplished: 'Corrected the missed quiz questions.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000010', tutorId: '66a000000000000000000001', tutee: 5, schoolDaysFromToday: -12, period: '4th', department: 'Math', className: 'Geometry', focus: 'Concept review', workAccomplished: 'Explained the main ideas with examples.', isMakeup: true, requestId: null },
  { _id: '66c000000000000000000011', tutorId: '66a000000000000000000007', tutee: 6, schoolDaysFromToday: -19, period: '5th', department: 'Science', className: 'Physics', focus: 'Project help', workAccomplished: 'Planned the project outline.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000012', tutorId: '66a000000000000000000006', tutee: 7, schoolDaysFromToday: -6, period: '5th', department: 'Math', className: 'Geometry', focus: 'Homework help', workAccomplished: 'Worked through the practice problems together.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000013', tutorId: '66a000000000000000000004', tutee: 0, schoolDaysFromToday: -13, period: 'WIN', department: 'Math', className: 'Precalculus', focus: 'Test review', workAccomplished: 'Reviewed notes and made a study guide.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000014', tutorId: '66a00000000000000000000d', tutee: 1, schoolDaysFromToday: -20, period: '6th', department: 'Social Studies', className: 'AP Human Geography', focus: 'Quiz corrections', workAccomplished: 'Corrected the missed quiz questions.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000015', tutorId: '66a00000000000000000000b', tutee: 2, schoolDaysFromToday: -7, period: '6th', department: 'World & Classical Language', className: 'Spanish 1', focus: 'Concept review', workAccomplished: 'Explained the main ideas with examples.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000016', tutorId: '66a000000000000000000002', tutee: 3, schoolDaysFromToday: -14, period: '4th', department: 'Science', className: 'Biology', focus: 'Project help', workAccomplished: 'Planned the project outline.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000017', tutorId: '66a00000000000000000000a', tutee: 4, schoolDaysFromToday: -1, period: 'RAT', department: 'Math', className: 'AP Calculus AB', focus: 'Homework help', workAccomplished: 'Worked through the practice problems together.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000018', tutorId: '66a000000000000000000008', tutee: 5, schoolDaysFromToday: -8, period: '5th', department: 'Science', className: 'Chemistry', focus: 'Test review', workAccomplished: 'Reviewed notes and made a study guide.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000019', tutorId: '66a000000000000000000001', tutee: 6, schoolDaysFromToday: -15, period: '4th', department: 'Math', className: 'Geometry', focus: 'Quiz corrections', workAccomplished: 'Corrected the missed quiz questions.', isMakeup: true, requestId: null },
  { _id: '66c00000000000000000001a', tutorId: '66a000000000000000000007', tutee: 7, schoolDaysFromToday: -2, period: '5th', department: 'Science', className: 'AP Physics 1', focus: 'Concept review', workAccomplished: 'Explained the main ideas with examples.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000001b', tutorId: '66a000000000000000000006', tutee: 0, schoolDaysFromToday: -9, period: '5th', department: 'Math', className: 'Geometry', focus: 'Project help', workAccomplished: 'Planned the project outline.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000001c', tutorId: '66a00000000000000000000d', tutee: 1, schoolDaysFromToday: -16, period: '6th', department: 'Social Studies', className: 'AP Human Geography', focus: 'Homework help', workAccomplished: 'Worked through the practice problems together.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000001d', tutorId: '66a000000000000000000004', tutee: 2, schoolDaysFromToday: -3, period: '4th', department: 'Math', className: 'Precalculus', focus: 'Test review', workAccomplished: 'Reviewed notes and made a study guide.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000001e', tutorId: '66a00000000000000000000b', tutee: 3, schoolDaysFromToday: -10, period: 'WIN', department: 'World & Classical Language', className: 'Spanish 1', focus: 'Quiz corrections', workAccomplished: 'Corrected the missed quiz questions.', isMakeup: false, requestId: null },
  { _id: '66c00000000000000000001f', tutorId: '66a000000000000000000003', tutee: 4, schoolDaysFromToday: -17, period: '4th', department: 'World & Classical Language', className: 'Spanish 1', focus: 'Concept review', workAccomplished: 'Explained the main ideas with examples.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000020', tutorId: '66a000000000000000000009', tutee: 5, schoolDaysFromToday: -4, period: '5th', department: 'English', className: 'American Studies', focus: 'Project help', workAccomplished: 'Planned the project outline.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000021', tutorId: '66a00000000000000000000c', tutee: 6, schoolDaysFromToday: -11, period: '6th', department: 'Math', className: 'Algebra 1', focus: 'Homework help', workAccomplished: 'Worked through the practice problems together.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000022', tutorId: '66a00000000000000000000e', tutee: 7, schoolDaysFromToday: -18, period: '6th', department: 'Science', className: 'Honors Chemistry', focus: 'Test review', workAccomplished: 'Reviewed notes and made a study guide.', isMakeup: true, requestId: null },
  { _id: '66c000000000000000000023', tutorId: '66a000000000000000000001', tutee: 0, schoolDaysFromToday: -5, period: '4th', department: 'Math', className: 'Algebra 2', focus: 'Quiz corrections', workAccomplished: 'Corrected the missed quiz questions.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000024', tutorId: '66a000000000000000000007', tutee: 1, schoolDaysFromToday: -12, period: 'RAT', department: 'Science', className: 'AP Physics 1', focus: 'Concept review', workAccomplished: 'Explained the main ideas with examples.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000025', tutorId: '66a000000000000000000006', tutee: 2, schoolDaysFromToday: -19, period: '5th', department: 'Math', className: 'Algebra 2', focus: 'Project help', workAccomplished: 'Planned the project outline.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000026', tutorId: '66a00000000000000000000d', tutee: 3, schoolDaysFromToday: -6, period: '6th', department: 'Social Studies', className: 'AP Human Geography', focus: 'Homework help', workAccomplished: 'Worked through the practice problems together.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000027', tutorId: '66a00000000000000000000f', tutee: 4, schoolDaysFromToday: -19, period: '6th', department: 'Math', className: 'Algebra 2', focus: 'Test review', workAccomplished: 'Reviewed notes and made a study guide.', isMakeup: false, requestId: null },
  { _id: '66c000000000000000000028', tutorId: '66a000000000000000000005', tutee: 5, schoolDaysFromToday: -20, period: '4th', department: 'Social Studies', className: 'World History', focus: 'Quiz corrections', workAccomplished: 'Corrected the missed quiz questions.', isMakeup: false, requestId: null },
];
