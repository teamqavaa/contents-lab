// app/sitemap.ts — /sitemap.xml : pages publiques + chaque cours, learning path et lab publiés
import type { MetadataRoute } from "next";

import { getPublishedCourses } from "@/actions/catalog";
import { getLabs } from "@/actions/lab-sessions";

const SITE_URL = "https://learn2ignite.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, labs] = await Promise.all([getPublishedCourses(), getLabs()]);

  const pages = ["", "/courses", "/career-tracks", "/labs"].map((path) => ({
    url: `${SITE_URL}${path}`,
  }));

  const coursePages = courses.flatMap((course) => [
    { url: `${SITE_URL}/courses/${course.slug}`, lastModified: course.updated_at },
    { url: `${SITE_URL}/career-tracks/${course.slug}`, lastModified: course.updated_at },
  ]);

  const labPages = labs.ok
    ? labs.labs.map((lab) => ({ url: `${SITE_URL}/labs/${lab.slug}` }))
    : [];

  return [...pages, ...coursePages, ...labPages];
}
