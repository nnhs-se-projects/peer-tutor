'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// A dropdown built on <details>, which opens and closes without any JavaScript of our own.
// Two small additions: a click anywhere else closes it (as the legacy menus did), and
// because the layout stays mounted from page to page, the key changes with the page so a
// fresh, closed menu is rendered after a link is followed.
export default function MenuDetails({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      const details = ref.current;
      if (details?.open && !details.contains(event.target as Node)) details.open = false;
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, []);

  return (
    <details key={pathname} ref={ref} className={className}>
      {children}
    </details>
  );
}
