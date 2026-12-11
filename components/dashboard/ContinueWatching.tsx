'use client';

import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import type { Enrollment } from '@/actions/dashboard';
import CourseCard from '@/components/courses/CourseCard';
import EmptyEnrollments from './EmptyEnrollments';
import { enrollmentToCourse, progressProps } from './mappers';

/** Carrousel des cours inscrits avec leur barre de progression de lecture. */
export default function ContinueWatching({ enrollments, canManage = false }: { enrollments: Enrollment[]; canManage?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (track) track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-neutral-900">Continue Watching</h2>
        {enrollments.length > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scroll(-1)}
              aria-label="Previous courses"
              className="btn btn-light btn-icon btn-sm text-neutral-500 hover:text-neutral-900"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll(1)}
              aria-label="Next courses"
              className="btn btn-primary btn-icon btn-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {enrollments.length ? (
        <div ref={trackRef} className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none]">
          {enrollments.map((enrollment) => (
            <div key={enrollment.id} className="snap-start shrink-0 w-[85%] sm:w-[calc(50%-8px)] xl:w-[calc(33.333%-11px)]">
              <CourseCard course={enrollmentToCourse(enrollment)} progress={progressProps(enrollment)} />
            </div>
          ))}
        </div>
      ) : (
        <EmptyEnrollments canManage={canManage} />
      )}
    </section>
  );
}
