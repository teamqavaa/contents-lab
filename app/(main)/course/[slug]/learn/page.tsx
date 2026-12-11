import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getMyEnrolledCourses } from '@/actions/cart';
import { getEnrollment } from '@/actions/dashboard';
import CoursePlayerClient from '@/components/courses/CoursePlayerClient';
import { checkUserEnrollment } from '@/lib/enrollmentCheck';
import { getCourseBySlug } from '@/lib/courseService';

// Page privée (session requise) : hors des moteurs de recherche
export const metadata: Metadata = {
  title: 'Course player',
  robots: { index: false, follow: false },
};


interface LearnPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function CourseLearnPage({ params }: LearnPageProps) {
  const { slug } = await params;

  // 1. Récupérer les cours auxquels l'utilisateur est inscrit
  const enrolledCourses = await getMyEnrolledCourses().catch(() => []);

  // 2. Vérifier si l'utilisateur est inscrit à ce cours
  const isEnrolled = checkUserEnrollment(enrolledCourses, slug);

  // 3. Non inscrit : retour à la page du cours (achat ou inscription gratuite)
  if (!isEnrolled) {
    redirect(`/courses/${encodeURIComponent(slug)}`);
  }

  // 4. Charger les détails complets du cours et la progression de lecture de l'utilisateur
  const [course, enrollment] = await Promise.all([getCourseBySlug(slug), getEnrollment(slug)]);

  if (!course) {
    notFound();
  }

  // 5. Rendu du lecteur interactif client
  return <CoursePlayerClient course={course} enrollment={enrollment} />;
}
