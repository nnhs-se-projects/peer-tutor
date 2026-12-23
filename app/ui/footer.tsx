// The credits at the bottom of every page, as in the legacy app.
export default function Footer() {
  return (
    <footer className="group mt-auto w-full border-t border-white/10 py-6 text-white">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="rounded-lg text-center transition-all duration-300 group-hover:-translate-y-1 group-hover:bg-[rgba(10,59,140,0.8)] group-hover:p-2.5 group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.3)]">
          <p>&copy; {new Date().getFullYear()} NNHS Peer Tutoring. All rights reserved.</p>
          <p className="mt-2 text-sm opacity-70">Last updated April 2026</p>
          <p className="mt-1 text-sm opacity-70">
            Designed by:
            <br />
            Maksim Fedorovskiy, Om Bhide, James Wu, and Ethan Qin (MOJE) - 2026
            <br />
            Mika Chang, Izel Diaz, Rakshita Ruparel, and Jackie Yang - 2025
          </p>
        </div>
      </div>
    </footer>
  );
}
