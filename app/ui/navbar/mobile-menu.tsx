'use client';

import { usePathname } from 'next/navigation';

// The navbar's menu on small screens. A <details> element opens and closes without any
// JavaScript of our own. The layout stays mounted when you move between pages, so the key
// changes with the page: React then renders a fresh, closed menu after a link is followed.
export default function MobileMenu({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <details key={pathname} className="md:hidden">
      {children}
    </details>
  );
}
