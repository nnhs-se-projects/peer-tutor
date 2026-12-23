import Image from 'next/image';
import Link from 'next/link';

// The peer tutoring logo at the top of every page. It links to the user's home page.
export default function AppLogo() {
  return (
    <div className="flex items-center justify-center px-4 py-6 sm:px-6 lg:px-8">
      <Link href="/">
        <Image
          src="/img/peer-tutoring-logo.png"
          alt="NNHS Peer Tutoring"
          width={293}
          height={278}
          loading="eager"
          className="h-40 w-auto object-contain transition-all duration-200 hover:scale-105"
        />
      </Link>
    </div>
  );
}
