// components/home/Home.tsx — page d'accueil des visiteurs
import { getPublishedCourses } from "@/actions/catalog";
import { getLabs } from "@/actions/lab-sessions";
import Banner from "../banner/Banner";
import PopularCoursesSection from "../body/PopularCoursesSection";
import CourseGrid from "../courses/CourseGrid";
import CareerPathsSection from "./CareerPathsSection";
import PracticeLabSection from "./PracticeLabSection";
import ReadyToLearnSection from "./ReadyToLearnSection";

const HOME_API_TIMEOUT_MS = 3000;

export default async function HomePage(){
    // Cours publiés (= career tracks) et labs publics de courses-api, chargés une seule fois.
    // Délai maximal : l'accueil doit répondre en moins de 5 s même si l'API démarre à froid.
    const [courses, labs] = await Promise.all([
        getPublishedCourses(HOME_API_TIMEOUT_MS),
        getLabs(HOME_API_TIMEOUT_MS),
    ]);
    const categories = new Set(courses.map((course) => course.category_details?.name).filter(Boolean)).size;

    return(
    <>
        <Banner/>
        <PopularCoursesSection/>
        <CourseGrid/>
        <PracticeLabSection labs={labs.ok ? labs.labs : []} courses={courses}/>
        <CareerPathsSection courses={courses}/>
        <ReadyToLearnSection courses={courses.length} categories={categories}/>
    </>
    )
}
