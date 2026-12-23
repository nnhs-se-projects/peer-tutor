import AppLogo from '@/app/ui/app-logo';
import Navbar from '@/app/ui/navbar/navbar';
import Footer from '@/app/ui/footer';

// Every signed-in page: the logo, the navbar and the footer around the page.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppLogo />
      <Navbar />
      <div className="grow">{children}</div>
      <Footer />
    </>
  );
}
