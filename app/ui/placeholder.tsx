import Link from 'next/link';

// A page that hasn't been built yet, in the legacy page style: a white heading over a
// white card. Each phase of the port replaces the placeholders it builds.
export default function Placeholder({
  title,
  phase,
  description,
  links = [],
}: {
  title: string;
  phase: number;
  description: string;
  links?: { label: string; href: string }[];
}) {
  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-center text-4xl font-bold text-white">{title}</h1>
      <div className="w-full rounded-lg bg-white/95 p-6 shadow-lg">
        <p className="text-gray-700">{description}</p>
        <p className="mt-2 text-sm text-gray-500">
          Placeholder: built in phase {phase} of the port.
        </p>
        {links.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex w-full items-center justify-center rounded-lg bg-blue-500 px-4 py-3 font-bold text-white transition duration-200 hover:bg-blue-600"
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
