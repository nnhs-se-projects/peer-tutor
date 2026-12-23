import { Metadata } from 'next';
import AppLogo from '@/app/ui/app-logo';
import Footer from '@/app/ui/footer';

export const metadata: Metadata = {
  title: 'Log in',
};

export default function LoginPage() {
  return (
    <>
      <AppLogo />
      <main className="flex grow justify-center p-4 pb-16">
        <div className="w-full max-w-100 self-start rounded-lg border border-white/20 bg-tutor-orange-dark p-8 shadow-2xl backdrop-blur-[5px]">
          <div className="mb-8 text-center">
            <h2 className="mb-2 text-2xl font-semibold text-white">Huskie Peer Tutoring</h2>
            <h1 className="mb-8 text-4xl font-bold text-white">NNHS LOGIN</h1>
            <div className="mx-auto h-1 w-24 bg-white" />
          </div>
          {/* Phase 2 replaces this with the journal's LoginForm (Google sign-in). */}
          <p className="text-center text-white">
            Placeholder: Google sign-in is added in phase 2.
          </p>
          <div className="mt-12 border-t border-white/20 pt-6 text-center">
            <p className="text-sm text-white/70">District 203 account access required.</p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
