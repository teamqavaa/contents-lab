'use client';

import { useState, useEffect } from 'react';
import { useFavorites } from '@/lib/useFavorites';
import { getRecentCourses } from '@/actions/courses';
import CourseCard, { CourseItem } from './pages/CourseCard';

// Les 4 derniers cours publiés, affichés avec les mêmes cartes que la grille « Top Rated »
export default function RecentlyAddedCourses() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Favoris enregistrés par courses-api, partagés avec la grille « Top Rated »
  const { favoriteIds, toggleFavorite } = useFavorites();

  useEffect(() => {
    async function fetchData() {
      try {
        setIsLoading(true);
        const data = await getRecentCourses(4);

        const formattedCourses: CourseItem[] = data.map((item) => ({
          id: item.id,
          slug: item.slug || item.id,
          title: item.title,
          description: item.subtitle || item.description || '',
          badge: item.category_details?.name || 'Course',
          courseType: 'Course',
          difficulty: (item.level
            ? item.level.charAt(0).toUpperCase() + item.level.slice(1)
            : 'Beginner') as CourseItem['difficulty'],
          topic: item.category_details?.name || 'General',
          orgName: 'E-Learning Platform',
          orgLogo: '/career.jpg',
          image: item.image || '/career.jpg',
          price: item.price ?? 0,
          originalPrice: item.originalPrice,
          percentOff: item.percentOff,
          isFavorite: false,
          isInProgress: false,
        }));

        setCourses(formattedCourses);
      } catch (error) {
        console.error('Error loading recent courses:', error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, []);


  if (!isLoading && courses.length === 0) {
    return null;
  }

  return (
    <section className="w-full bg-[#f8fafc] pb-6 px-4 sm:px-6 lg:px-12">
      <div className="max-w-7xl mx-auto flex flex-col gap-4">
        <h2 className="text-xl font-bold text-neutral-900">
          Recently added
        </h2>

        {isLoading ? (
          <div className="p-8 text-center text-neutral-500 text-sm">Loading...</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {courses.map((course) => (
              <CourseCard
                key={course.id}
                course={{ ...course, isFavorite: favoriteIds.has(course.id) }}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
