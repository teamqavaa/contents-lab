// app/(main)/page.tsx — accueil : page d'apprentissage si l'utilisateur est connecté, sinon page vitrine
import type { Metadata } from "next";
import { cookies } from "next/headers";

import { getPublishedCourses } from "@/actions/catalog";
import { getLearningStats, getMyEnrollments } from "@/actions/dashboard";
import { getLabs } from "@/actions/lab-sessions";
import { getConnectedUser } from "@/actions/user";
import HomePage from "@/components/home/Home";
import LearningHome from "@/components/learning/LearningHome";
import { PAGE_DESCRIPTIONS, SITE_NAME } from "@/lib/seo";

// Dépend des cookies de session
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} · Online courses, career tracks and coding labs` },
  description: PAGE_DESCRIPTIONS.home,
};

export default async function Home() {
  // Le cas « connecté + ?redirect= » est géré par proxy.ts
  const token = (await cookies()).get("access_token")?.value;
  if (!token) return <HomePage />;

  const [user, enrollments, stats, catalog, labs] = await Promise.all([
    getConnectedUser(),
    getMyEnrollments(),
    getLearningStats(30),
    getPublishedCourses(),
    getLabs(),
  ]);
  // Token refusé par le SSO (session révoquée) : page vitrine
  if (!user) return <HomePage />;

  return (
    <LearningHome
      user={user}
      enrollments={enrollments}
      stats={stats}
      catalog={catalog}
      labsCount={labs.ok ? labs.labs.length : 0}
    />
  );
}
