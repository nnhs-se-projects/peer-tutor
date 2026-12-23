import Image from 'next/image';
import Link from 'next/link';

// The peer tutoring logo at the top of every page. As in legacy, it links to the
// leaderboard for everyone but students, whose logo is just a picture.
export default function AppLogo({ href }: { href?: string }) {
  const image = (
    <Image
      src="/img/peer-tutoring-logo.png"
      alt="NNHS Peer Tutoring"
      width={293}
      height={278}
      loading="eager"
      className={`h-40 w-auto object-contain ${href ? 'transition-all duration-200 hover:scale-105' : ''}`}
    />
  );
  return (
    <div className="flex items-center justify-center px-4 py-6 sm:px-6 lg:px-8">
      {href ? <Link href={href}>{image}</Link> : image}
    </div>
  );
}
