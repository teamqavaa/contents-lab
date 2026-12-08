import type { Metadata } from "next";

import CourseBanner from "@/components/courses/CourseBanner";
import { PAGE_DESCRIPTIONS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Browse courses",
  description: PAGE_DESCRIPTIONS.courses,
};

export default function CoursesPage() {
  return (
    <>
      <CourseBanner />
    </>
  );
}
