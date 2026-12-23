import Placeholder from '@/app/ui/placeholder';

export default function Page() {
  return (
    <Placeholder
      title="Home"
      phase={2}
      description="Phase 2 sends each signed-in user from here to their own home page. Until then, this page links to every home page."
      links={[
        { label: 'Student Home', href: '/student' },
        { label: 'Tutor Home', href: '/tutor' },
        { label: 'Lead Home', href: '/lead' },
        { label: 'Teacher Home', href: '/teacher' },
        { label: 'Admin Home', href: '/admin' },
        { label: 'Leaderboard', href: '/leaderboard' },
      ]}
    />
  );
}
