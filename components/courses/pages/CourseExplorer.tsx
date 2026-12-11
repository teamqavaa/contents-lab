'use client';

import { useState, useMemo, useEffect } from 'react';
import CourseCard, { CourseItem } from './CourseCard';
import FilterSidebar, { FilterState } from './FilterSidebar';
import { getPopularCourses } from '@/actions/courses';
import { getMyEnrollments } from '@/actions/dashboard';
import { LOGIN_URL } from '@/components/header/navigation';
import { safeImageUrl } from '@/lib/media';
import { useFavorites } from '@/lib/useFavorites';
import { useSessionUser } from '@/lib/useSessionUser';

type Tab = 'Discover' | 'All courses' | 'Favorites' | 'In progress';

// Onglets : Discover = cours auxquels l'apprenant n'est pas inscrit (les mieux notés d'abord),
// All courses = tout le catalogue, Favorites = cœurs enregistrés (courses-api),
// In progress = inscriptions non terminées (courses-api /api/enrollments/).
const TAB_TITLES: Record<Tab, string> = {
  Discover: 'Recommended for you',
  'All courses': 'All courses',
  Favorites: 'Your favourites',
  'In progress': 'Continue learning',
};

export default function CourseExplorer() {
  const [activeTab, setActiveTab] = useState<Tab>('Discover');
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  // Favoris enregistrés par courses-api : conservés après un rechargement
  const { favoriteIds, toggleFavorite } = useFavorites();
  const session = useSessionUser();
  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    selectedTypes: [],
    selectedDifficulties: [],
    selectedTopics: [],
  });

  /*
    CHARGEMENT DES DONNÉES DEPUIS LE SERVER ACTION :
    Appel de getPopularCourses() et transformation au format CourseItem
  */
  useEffect(() => {
    async function fetchCourses() {
      try {
        setIsLoading(true);
        // Inscriptions : vide pour un visiteur (pas de token) ou si l'API est injoignable
        const [data, enrollments] = await Promise.all([getPopularCourses(), getMyEnrollments().catch(() => [])]);
        const progressById = new Map(enrollments.map((e) => [e.course.id, e.progress_percentage]));

        // Adaptation du format Server Action -> CourseItem
        const formattedCourses: CourseItem[] = data.map((item: any) => ({
          id: item.id,
          slug: item.slug || item.id, // <-- AJOUT DU SLUG ICI
          title: item.title,
          description: item.subtitle || item.description || '',
          badge: item.category_details?.name || 'Course',
          courseType: item.category_details?.name || 'Course',
          difficulty: item.level ? item.level.charAt(0).toUpperCase() + item.level.slice(1) : 'Beginner',
          topic: item.category_details?.name || 'General',
          orgName: 'E-Learning Platform',
          orgLogo: '/career.jpg',
          image: safeImageUrl(item.image || item.thumbnail) || '/career.jpg',
          price: item.price ?? 0,
          originalPrice: item.originalPrice,
          percentOff: item.percentOff,
          isFavorite: false,
          isEnrolled: progressById.has(item.id),
          isInProgress: progressById.has(item.id) && (progressById.get(item.id) ?? 0) < 100,
          progressPercent: progressById.get(item.id),
        }));

        setCourses(formattedCourses);
      } catch (error) {
        console.error('Erreur lors de la récupération des cours:', error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchCourses();
  }, []);

  const coursesWithFavorites = useMemo(
    () => courses.map((course) => ({ ...course, isFavorite: favoriteIds.has(course.id) })),
    [courses, favoriteIds],
  );

  // Logique de filtrage dynamique
  const filteredCourses = useMemo(() => {
    return coursesWithFavorites.filter((course) => {
      // 1. Onglets
      if (activeTab === 'Discover' && course.isEnrolled) return false;
      if (activeTab === 'Favorites' && !course.isFavorite) return false;
      if (activeTab === 'In progress' && !course.isInProgress) return false;

      // 2. Recherche Textuelle
      if (
        filters.searchQuery.trim() !== '' &&
        !course.title.toLowerCase().includes(filters.searchQuery.toLowerCase()) &&
        !course.description.toLowerCase().includes(filters.searchQuery.toLowerCase())
      ) {
        return false;
      }

      // 3. Types de Cours
      if (filters.selectedTypes.length > 0 && !filters.selectedTypes.includes(course.courseType)) {
        return false;
      }

      // 4. Difficulté
      if (filters.selectedDifficulties.length > 0 && !filters.selectedDifficulties.includes(course.difficulty)) {
        return false;
      }

      // 5. Sujets / Topics
      if (filters.selectedTopics.length > 0 && !filters.selectedTopics.includes(course.topic)) {
        return false;
      }

      return true;
    });
  }, [coursesWithFavorites, activeTab, filters]);

  const hasActiveFilters =
    filters.searchQuery.trim() !== '' ||
    filters.selectedTypes.length > 0 ||
    filters.selectedDifficulties.length > 0 ||
    filters.selectedTopics.length > 0;

  const resetFilters = () => {
    setFilters({
      searchQuery: '',
      selectedTypes: [],
      selectedDifficulties: [],
      selectedTopics: [],
    });
  };

  return (
    <div className="w-full bg-[#f8fafc] min-h-screen pt-8 pb-8 px-4 sm:px-6 lg:px-12">
      <div className="max-w-7xl mx-auto flex flex-col gap-8">

        {/* Navigation par Onglets Supérieurs */}
        <div className="static lg:sticky lg:top-20 z-30 bg-[#f8fafc] pt-2 flex items-center gap-8 border-b border-neutral-200 text-sm font-semibold text-neutral-500 overflow-x-auto no-scrollbar">
          {(['Discover', 'All courses', 'Favorites', 'In progress'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`pb-3 relative transition-colors cursor-pointer shrink-0 ${
                activeTab === tab ? 'text-[#1677ff] font-bold' : 'hover:text-neutral-800'
              }`}
            >
              {tab}
              {activeTab === tab && (
                <span className="absolute bottom-0 left-0 w-full h-0.5 bg-[#1677ff] rounded-full" />
              )}
            </button>
          ))}
        </div>

        {/* Disposition Principale : Sidebar + Grid */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">

          {/* Barre de Filtre */}
          <FilterSidebar filters={filters} setFilters={setFilters} onReset={resetFilters} />

          {/* Zone des Cartes */}
          <main className="flex-1 w-full flex flex-col gap-4">
            <h2 className="text-xl font-bold text-neutral-900">{TAB_TITLES[activeTab]}</h2>

            {/* GESTION DU CHARGEMENT / AFFICHAGE */}
            {isLoading ? (
              <div className="p-8 text-center text-neutral-500 text-sm">
                Loading...
              </div>
            ) : filteredCourses.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredCourses.map((course) => (
                  <CourseCard key={course.id} course={course} onToggleFavorite={toggleFavorite} />
                ))}
              </div>
            ) : (
              <EmptyState
                tab={activeTab}
                authenticated={session.authenticated}
                filtered={hasActiveFilters}
                onReset={resetFilters}
                onDiscover={() => setActiveTab('Discover')}
              />
            )}
          </main>

        </div>

      </div>
    </div>
  );
}

/** Message d'un onglet vide : explique pourquoi et propose l'action utile (nouvel apprenant, visiteur, filtres). */
function EmptyState({
  tab,
  authenticated,
  filtered,
  onReset,
  onDiscover,
}: {
  tab: Tab;
  authenticated: boolean;
  filtered: boolean;
  onReset: () => void;
  onDiscover: () => void;
}) {
  let title = 'No courses match your filters.';
  let text = 'Try removing a filter or changing your search.';
  let action: React.ReactNode = (
    <button type="button" onClick={onReset} className="btn btn-dark btn-sm">
      Reset filters
    </button>
  );

  if (!filtered && (tab === 'Favorites' || tab === 'In progress') && !authenticated) {
    title = tab === 'Favorites' ? 'Sign in to see your favourites' : 'Sign in to see your courses in progress';
    text = 'Your favourites and progress are saved to your account and available on all your devices.';
    action = (
      <a href={`${LOGIN_URL}&redirect=${encodeURIComponent('/courses')}`} className="btn btn-dark btn-sm">
        Log in
      </a>
    );
  } else if (!filtered && tab === 'Favorites') {
    title = 'No favourites yet';
    text = 'Tap the heart on a course to save it here. Your favourites are kept on all your devices.';
    action = (
      <button type="button" onClick={onDiscover} className="btn btn-dark btn-sm">
        Discover courses
      </button>
    );
  } else if (!filtered && tab === 'In progress') {
    title = 'You have no course in progress';
    text = 'Enrol in a course to start learning: it will appear here until you complete it.';
    action = (
      <button type="button" onClick={onDiscover} className="btn btn-dark btn-sm">
        Discover courses
      </button>
    );
  } else if (!filtered && tab === 'Discover') {
    title = 'You are enrolled in every course';
    text = 'New courses will appear here as soon as they are published. Find your courses in the In progress tab.';
    action = null;
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-8 text-center">
      <p className="text-base font-bold text-neutral-900">{title}</p>
      <p className="max-w-md text-sm text-neutral-500">{text}</p>
      {action}
    </div>
  );
}
