import '@/app/ui/global.css';
import { inter } from '@/app/ui/fonts';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    template: '%s | NNHS Peer Tutoring',
    default: 'NNHS Peer Tutoring',
  },
  description:
    'Naperville North High School peer tutoring: find a tutor, request help, and track tutoring sessions and attendance.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${inter.className} tutor-background flex min-h-screen flex-col antialiased`}
      >
        {/* The orange line pattern drawn over the background (see global.css) */}
        <div aria-hidden="true" className="tutor-background-lines" />
        <div className="relative z-10 flex grow flex-col">{children}</div>
      </body>
    </html>
  );
}
