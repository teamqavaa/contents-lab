import type { Metadata } from 'next';

import { getMyProfile } from '@/actions/settings';
import { getConnectedUser } from '@/actions/user';
import Sidebar from '@/components/dashboard/Sidebar';
import Topbar from '@/components/dashboard/Topbar';
import VerifyEmailBanner from '@/components/dashboard/VerifyEmailBanner';
import { canManageCourses } from '@/lib/roles';

export const metadata: Metadata = {
  title: 'Dashboard',
  // Espace personnel : hors des moteurs de recherche
  robots: { index: false, follow: false },
};

/**
 * Coque du dashboard : sidebar (Dashboard, Courses, [Manage courses], Setting, Logout) + en-tête.
 * « Manage courses » n'apparaît que pour les instructeurs et les administrateurs.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [user, profile] = await Promise.all([getConnectedUser(), getMyProfile()]);
  const canManage = canManageCourses(user);
  // Compte créé par téléphone : adresse technique en .local, rien à vérifier
  const needsVerification =
    user?.email_verified === false && Boolean(user.email) && !user.email.endsWith('.local');

  return (
    <div className="flex min-h-screen w-full bg-[#f5f5fa]">
      <Sidebar canManage={canManage} />
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        <Topbar name={user?.name} email={user?.email} avatarUrl={profile?.avatar} canManage={canManage} />
        {needsVerification && <VerifyEmailBanner email={user.email} />}
        {children}
      </main>
    </div>
  );
}
