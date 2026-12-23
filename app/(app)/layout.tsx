import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/lib/session';
import AppLogo from '@/app/ui/app-logo';
import Navbar from '@/app/ui/navbar/navbar';
import Footer from '@/app/ui/footer';

// Every signed-in page: the logo, the navbar and the footer around the page. The layout
// only reads the user to choose the navbar's links; each page checks access itself with
// requireRole(), because layouts don't re-render on every navigation.
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <>
      <AppLogo href={user.role === 'student' ? undefined : '/leaderboard'} />
      <Navbar user={user} />
      <div className="grow">{children}</div>
      <Footer />
    </>
  );
}
