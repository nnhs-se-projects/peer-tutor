import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-xl rounded-lg bg-white/95 p-6 text-center shadow-lg">
        <h2 className="mb-2 text-2xl font-bold text-gray-800">Tutor not found</h2>
        <p className="mb-4 text-gray-600">That tutor doesn&apos;t exist, or was deleted.</p>
        <Link href="/tutors" className="rounded-lg bg-blue-500 px-4 py-2 font-medium text-white hover:bg-blue-600">
          Back to the tutor table
        </Link>
      </div>
    </main>
  );
}
