import type { Metadata } from "next";

import CourseBanner from "@/components/courses/CourseBanner";

export const metadata: Metadata = {
  title: "Browse courses · Ignite",
  description:
    "Explore Ignite courses in development, data, design and marketing. Compare levels, prices and content, and find your next course.",
};

export default function CoursesPage() {
  return (
    <>
      <CourseBanner />
    </>
  );
}
