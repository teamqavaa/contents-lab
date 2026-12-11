@AGENTS.md

# CLAUDE.md — contents-lab (front Ignite, service Cloud Run `qi-front-app`)

Front Next.js 16 (App Router, React 19, Tailwind 4) du catalogue de cours Ignite.
L'authentification passe par le SSO Qavaa (voir le `CLAUDE.md` de `qavaa-innovate-sso`, §6) ;
les cours, paniers, commandes et la progression viennent de `courses-api`.

## Configuration

| Fichier | Rôle |
|---|---|
| `lib/sso.ts` | URLs du SSO (`SSO_API_URL`, `SSO_FRONT_URL`), client OAuth2 selon le domaine (`getSsoClient` : `LIVE_SSO_CLIENT_ID`, `LIVE_SSO_CLIENT_SECRET`, `LIVE_REDIRECT_URI` sur `learn2ignite.com`, sinon les variables de test), cookies de session |
| `lib/coursesApi.ts` | `COURSES_API_URL` (`COURSES_API_URL` ou `NEXT_PUBLIC_CART_API_URL`, défaut Cloud Run `contents-lab-api`) |
| `proxy.ts` | routes protégées (`/dashboard`, `/course/`, …), vérification de session SSO toutes les 60 s |
| `lib/roles.ts` | droits de l'utilisateur (admin, instructeur) |
| `lib/curriculum.ts`, `lib/format.ts` | calculs sur les modules/leçons publiés, formats de durée et de date |

Les appels aux API se font **côté serveur** (server actions dans `actions/`) avec le cookie
httpOnly `access_token` envoyé en `Authorization: Bearer`. Ne jamais exposer ce token au navigateur.

## Prise en main rapide

```bash
npm install && npm run dev            # http://localhost:3000, branché sur les API de production par défaut
# Contre une pile locale (SSO sur :8000, courses-api sur :8080) :
NEXT_PUBLIC_SSO_API_URL=http://localhost:8000 COURSES_API_URL=http://localhost:8080 npm run dev
npm run build                         # vérifie les types (à lancer avant chaque push)
```

| Page | Qui | Fichiers principaux |
|---|---|---|
| `/` visiteur | tout le monde | `components/home/Home.tsx`, `components/banner/Banner.tsx` |
| `/` connecté | utilisateur connecté | `app/(main)/page.tsx` → `components/learning/LearningHome.tsx` |
| `/career-tracks` | tout le monde | `app/(main)/career-tracks/page.tsx`, `components/career-tracks/` |
| `/career-tracks/<slug>` | tout le monde | `app/(main)/career-tracks/[slug]/page.tsx` (learning path) |
| `/courses/<slug>` | tout le monde | `app/(main)/courses/[slug]/page.tsx`, `components/courses/details/` |
| Recherche du header | tout le monde | `components/search/SearchModal.tsx` → `/career-tracks?q=` |
| `/dashboard…` | connecté | `app/dashboard/`, `components/dashboard/` |
| `/dashboard/manage-courses…` | instructeur, admin | `app/dashboard/manage-courses/`, `components/dashboard/manage/`, `actions/manageCourses.ts` |
| `/dashboard/manage-labs…` | instructeur (ses labs), admin (tous) | `app/dashboard/manage-labs/`, `LabForm.tsx`, `LabActions.tsx`, `actions/manageLabs.ts` |

Règles à retenir :
- **Toutes les données viennent des API** (SSO et courses-api) via les server actions de `actions/`.
  Aucune donnée de cours n'est écrite en dur.
- **Droits** : `lib/roles.ts` (`isAdmin`, `isInstructor`, `canManageCourses`). Admin = rôle
  `admin`/`superadmin`/`superuser` **ou** `is_staff`/`is_superuser` du SSO. Le front ne fait que masquer :
  courses-api revérifie tout.
- Un nouvel appel d'API authentifié lit le cookie httpOnly `access_token` côté serveur
  (voir `apiCall` dans `actions/manageCourses.ts` ou `getJson` dans `actions/dashboard.ts`).
- Textes de l'interface en anglais, commentaires en français.
- **Boutons** : toujours `className="btn btn-<variante>"` (voir ci-dessous), jamais de `rounded-*`
  sur un bouton.

## Boutons (`app/globals.css`)

Un seul rayon pour tout le site : `--radius-btn` (4 px). Classes à combiner :

| Classe | Rôle |
|---|---|
| `btn` | base obligatoire (hauteur 40 px, gras, focus visible, état `disabled`) |
| `btn-primary` / `btn-dark` / `btn-secondary` / `btn-light` / `btn-ghost` / `btn-danger` / `btn-success` | variantes (indigo, noir, bordure blanche, blanc, transparent, suppression, panier ajouté) |
| `btn-sm` (32 px) / `btn-lg` (48 px) | tailles |
| `btn-icon` | bouton carré contenant seulement une icône (+ `aria-label`) |
| `btn-block` | pleine largeur |

Exemple : `<Link href="/carts" className="btn btn-primary btn-lg btn-block">`. Le composant shadcn
`components/ui/button.tsx` utilise le même rayon. Les onglets de navigation et éléments de menu
reprennent `rounded-[var(--radius-btn)]`.

## Recherche

- API : `GET /api/courses/search/?q=` de courses-api (cours publiés ; titre, description, formateur,
  catégorie, tags, modules, leçons), action `searchCourses()` dans `actions/catalog.ts`.
- Header : loupe ou **⌘K / Ctrl+K** → `SearchModal` (suggestions en direct, flèches + Entrée).
  Entrée ou *See all results* ouvre **`/career-tracks?q=<recherche>`** ; une suggestion ouvre son
  learning path.
- `/career-tracks` : le champ de recherche interroge la même API (250 ms après la frappe) et met
  l'URL à jour (`?q=`), partageable.

## Page d'un cours (`/courses/<slug>`)

Maquette « catalogue » : bandeau sombre (fil d'Ariane, niveau, *Career track · N modules*, titre,
note, apprenants, formateur, date de mise à jour, langue), vidéo de présentation, onglets, carte d'achat.

| Élément | Donnée (courses-api `GET /api/courses/<slug>/`) |
|---|---|
| Vidéo de présentation | `promo_video_url` → `lib/video.ts` (`toVideoSource`) : YouTube/Vimeo convertis en URL **embed**, fichiers en `<video>`. **Lecture automatique en muet** (les navigateurs bloquent l'autoplay avec le son). L'ancienne page mettait l'URL `watch?v=` dans un iframe, ce que YouTube refuse : la vidéo ne s'affichait jamais. |
| Carte d'achat | `price` / `discount_price` (prix barré + %), `AddToCartButton size="lg" block` (*Go to course* si inscrit), contenu inclus calculé depuis les modules/leçons publiés et `resources`, lien vers le learning path |
| Aperçu | `learning_points` + `outcomes` (*What you'll learn*), `description`, `highlights`, `prerequisites`, `target_audience` |
| Programme | modules et leçons publiés, durées, badge *Preview* |
| Formateur | `instructor_name`, ses autres cours publiés et leur total d'apprenants (même `user_id`) |
| Avis | `average_rating`, `total_reviews` (pas encore d'API d'avis détaillés) |
| FAQ | questions générées **à partir des données du cours** (durée, niveau, langue, aperçus, ressources) |

`actions/courseDetail.ts` ne contient plus aucune valeur inventée : un champ vide est masqué.
Un brouillon reste visible par son auteur et les admins, avec un badge *Draft · only visible to you*.

## Paiement et politique de remboursement

- `/checkout/payment` : commande `PAID` → redirection vers la confirmation `/qavaa?order_id=` ; `CANCELLED` /
  `REFUNDED` → `/carts` ; `FAILED` → message « declined or cancelled, not charged », nouvel essai possible.
  Lien *Cancel and return to cart*.
- Double clic sur *Pay Now* : verrou `useRef` dans `PaymentFormClient.tsx` ; l'API refuse de toute façon un second
  paiement (`409 already_paid`), et `initiatePayment` (`actions/checkout.ts`) redirige alors vers la confirmation.
- Politique de remboursement : `lib/refundPolicy.ts` (30 jours, `support@learn2ignite.com`), page `/refund-policy`,
  rappel sur la carte d'achat du cours (`PurchaseCard.tsx`), la page de paiement et le pied de page.

## SEO, pages légales et statut

- `app/robots.ts` (`/robots.txt`) et `app/sitemap.ts` (`/sitemap.xml`, pages fixes + `/courses/<slug>` et
  `/career-tracks/<slug>` des cours publiés). URL canonique : `SITE_URL` (`lib/seo.ts`, défaut learn2ignite.com).
- Aperçus de partage : `metadataBase`, `openGraph`, `twitter` dans `app/layout.tsx` ; image par défaut générée par
  `app/opengraph-image.tsx` ; pages cours et learning path : `shareMetadata()` (`lib/seo.ts`) avec la miniature.
- Pages légales (brouillons à faire relire) : `/privacy`, `/terms`, `/refund-policy` (`components/legal/LegalPage.tsx`),
  liées dans le pied de page.
- `/status` : contrôle en direct du SSO et de courses-api (`lib/status.ts`) ; le badge du pied de page y mène.

## Header du site (`components/header/`)

- `navigation.ts` : onglets (*Home*, *Browse Courses*, *Explore Careers*) et liens du menu utilisateur.
- `laptop/Header.tsx` : logo Ignite à gauche, onglets dans une pilule au centre ; à droite,
  *Log In* / *Sign Up* pour un visiteur, **panier + `UserMenu`** pour un utilisateur connecté.
- `laptop/UserMenu.tsx` : avatar (photo du profil SSO sinon initiales) avec **point vert « connecté »**,
  prénom, menu *Dashboard*, *My courses*, *My labs* (`/dashboard/labs`), *Manage courses* et *Manage labs*
  (si autorisé), *Settings*, *Sign out* — liste unique : `accountLinks()` de `navigation.ts`
  (`signOut()` = déconnexion globale SSO).
- `mobile/MobileHeaderBar.tsx` : même logique dans un menu plein écran.
- La session côté client vient de `lib/useSessionUser.ts` → `GET /api/auth/me`
  (`{authenticated, user: {name, email, avatarUrl, canManageCourses}}`, jamais le token).
- `components/CartButton.tsx` : nombre d'articles du panier (courses-api), rafraîchi sur l'événement
  `cartUpdate`.

## Accueil

- **Visiteur** : `Banner.tsx` (titre, CTA *Start Learning* / *Explore Career Tracks*, photo et badges).
  Nombre de cours, d'apprenants (`total_students`) et de catégories : `getPublishedCourses()`.
  `Home.tsx` charge une seule fois `getPublishedCourses()` + `getLabs()` pour les sections suivantes :
  - `PracticeLabSection.tsx` (*Learn it. Practise it.*) : aperçu construit depuis un lab publié
    (`GET /api/labs/`, étapes + code de départ) ; sans lab, depuis les leçons du career track qui en a le plus.
  - `CareerPathsSection.tsx` (*Explore Career Paths*) : cours publiés regroupés par catégorie (3 premières),
    nombre de cours, titres, modules/durée, tags (`tags_details`) ; lien vers le learning path (1 cours)
    ou `/career-tracks?category=<catégorie>` (filtre présélectionné).
  - `ReadyToLearnSection.tsx` : CTA final, nombre de cours et de catégories.
- **Connecté** : `LearningHome.tsx` (maquette « Trenning » adaptée) :

| Bloc | Donnée |
|---|---|
| *Good morning, <prénom>* | SSO `GET /api/users/me/` |
| Courses / Lessons done / Completed | courses-api `/api/enrollments/stats/?days=30` |
| Bandeau *New* | dernier cours publié (`/api/courses/`) |
| *In progress learning content* | `/api/enrollments/` (cours non terminés, bouton Start/Continue → reprise) |
| *New courses* | cours publiés auxquels l'utilisateur n'est pas inscrit |
| Learning content / Learning time | somme des leçons des inscriptions / `learning_minutes` |
| Goals | progression moyenne + série de jours actifs (`lib/streak.ts`) |

  Le *Leaderboard* de la maquette n'est pas repris : aucune API ne classe les utilisateurs.

## Career tracks

Chaque **cours publié** sert de parcours métier (pas de modèle dédié).
- `/career-tracks` : filtres recherche (API, voir *Recherche*), *Course type* (durée totale : < 3 h, 3-10 h, 10 h+, voir
  `TRACK_TYPES` dans `lib/curriculum.ts`), difficulté, catégories ; cartes **sans prix**, avec la
  catégorie et un bouton *Learning path*.
- `/career-tracks/<slug>` : modules publiés dans l'ordre (étapes reliées), leçons dépliables, coches
  sur les leçons terminées si l'utilisateur est inscrit ; bloc final *Continue the path* (inscrit) ou
  *Add to cart* (sinon).

## Gestion des cours (`/dashboard/manage-courses`)

L'onglet *Manage courses* du dashboard n'apparaît que si `canManageCourses(user)`. Un étudiant qui
ouvre l'URL est redirigé vers `/dashboard`.

| | Instructeur | Administrateur |
|---|---|---|
| Liste | ses cours | tous les cours (+ auteur), filtres de statut et recherche |
| Créer / modifier / supprimer | ses cours | tous |
| Statut | *Submit for review* (draft → review), *Back to draft* | *Validate & publish*, *Move to draft* |
| Programme (modules, leçons, vidéo) | ses cours | tous |

Statuts : `draft` (brouillon) → `review` (en attente de validation) → `published` (visible au catalogue).
Le formulaire du cours contient aussi *Prerequisites* et *Who is this course for?* (affichés sur la
page du cours).
**Import / export (admins)** : boutons *Export Excel*, *Export CSV*, *Import* de la liste
(`components/dashboard/manage/CourseTransfer.tsx`). Export = route `GET /api/courses/export?format=xlsx|csv`
(Excel : une feuille par table ; CSV : `.zip` d'un `<table>.csv` par table) ; import = `importCoursesAction`
(`actions/courseTransfer.ts`, accepte `.xlsx`, `.zip` ou un `.csv` seul nommé d'après sa table).
Tables : cours (+ tags), modules, leçons (+ vidéo), highlights, learning points, outcomes, ressources,
codes promo. Colonnes : `lib/courseSpreadsheet.ts` ; logique : `lib/courseTransfer.ts`.
Une ligne dont l'`id` (le `slug` pour un cours) existe est mise à jour, sinon créée ; une colonne absente
n'efface rien ; **rien n'est supprimé**. Références par `course_slug`, et id ou titre pour module / leçon.
Le fichier d'une ressource ne s'importe pas (seulement `external_url`).
**Types de leçon et quiz** (`CurriculumEditor.tsx`) : le select *Lesson type* propose aussi *Lab*.
`LessonTypeFields.tsx` (dans le formulaire de leçon, écoute le select sans le modifier) affiche selon le type :
*Lesson text* (`content`, ARTICLE / DOCUMENT), *Practice lab* (`lab`, labs **publiés** de
`getLessonLabOptions()` = `/api/labs/manage/?status=published` + catalogue `/api/labs/`), ou un rappel pour
QUIZ. Ces champs ne sont envoyés que s'ils sont affichés, et le lab seulement s'il change : une leçon vidéo
est enregistrée exactement comme avant. Dans la liste, une leçon QUIZ a un bouton *Quiz* / *Create quiz*
(`LessonQuizButton.tsx`) qui ouvre en modale `QuizEditor.tsx` : réglages (score de réussite, tentatives,
durée, mélange), questions ordonnées (type, énoncé, points, explication), choix et bonnes réponses (choix
unique : une seule), réponses acceptées (réponse courte), langage, code de départ et tests stdin / sortie
attendue (code, 10 max). Actions : `actions/manageQuizzes.ts` → `getManagedQuiz`, `saveQuizAction` (POST ou
PATCH `/api/quizzes/manage/`, puis `PATCH /api/lessons/<id>/ {quiz}` à la création) ; erreurs DRF imbriquées
lisibles via `lib/quizErrors.ts`. Les droits restent vérifiés par courses-api.

Écrans : liste (`page.tsx`), création (`new/page.tsx`, redirige vers l'éditeur), éditeur
(`[slug]/page.tsx` = `CourseForm` + `CurriculumEditor`). Un cours déjà commandé ne peut pas être
supprimé (409) : le passer en brouillon.

## Éditeur de cours : règles et fichiers

- Règles partagées avec courses-api : `lib/courseRules.ts` (`LIMITS`, `isSupportedVideoUrl`, `checkImageFile`,
  `checkDocumentFile`) ; champs à compteur `components/dashboard/manage/LimitedField.tsx`.
- `CourseForm.tsx` : *Pricing* Free / Paid (gratuit = prix 0), miniature vérifiée et prévisualisée avant l'envoi,
  vidéo de présentation YouTube / Vimeo. Envoi par `onSubmit` (pas `action`) : React 19 viderait sinon le
  formulaire après une erreur.
- `CurriculumEditor.tsx` : flèches ↑ ↓ (`reorderModulesAction`, `reorderLessonsAction`), lien vidéo obligatoire
  et vérifié pour une leçon vidéo, texte obligatoire pour article / document, pièces jointes
  (`LessonAttachments.tsx` → `addLessonResourceAction`, `deleteResourceAction`).
- Modifications non enregistrées : `lib/useUnsavedChanges.ts` (fermeture d'onglet et clic sur un lien interne).
- Fichiers servis par courses-api (`/api/files/<id>/`) : autorisés pour `next/image` dans `next.config.ts`
  (`*.a.run.app`) ; `serverActions.bodySizeLimit` = 11 MB.
- Cours gratuit : `AddToCartButton isFree` → *Enrol for free* (`enrollFreeCourseAction`, puis lecteur).
- Dashboard sans inscription : `EmptyEnrollments.tsx` (message et lien *Manage courses* pour instructeurs / admins).
- Lecteur : onglet *Resources* = pièces jointes de la leçon ouverte puis du cours.

## Catalogue `/courses` (onglets)

`CourseExplorer.tsx` : *Discover* = cours non suivis, *All courses* = catalogue, *Favorites* = cœurs (courses-api),
*In progress* = inscriptions non terminées (`getMyEnrollments`). Un cours suivi montre sa progression et
*Start / Continue / Review* au lieu du prix. Chaque onglet vide a son message (visiteur → *Log in*).
La page d'un cours a aussi un bouton favori (`details/FavoriteButton.tsx`, même hook `useFavorites`).

## Labs : sauvegarde et exécution

`lab-workspace.tsx` enregistre l'espace de travail complet (code par étape, statut des étapes, indices) dans
`localStorage` **et** dans courses-api (`workspace` de la session). Au chargement : copie locale d'abord (même si
la session a expiré), puis celle du serveur si elle est plus récente (autre appareil, reconnexion).
Exécution : code vide refusé, sortie tronquée à 20 000 caractères, Piston indisponible → message
*Code execution is temporarily unavailable…*. `/dashboard/labs` affiche le statut (`getMyLabProgress`, `/api/progress/`).

## Labs : accès et libre pratique

- **Lab d'un cours** (utilisé par une leçon LAB) : réservé aux inscrits du cours (courses-api). `getLab` renvoie
  alors `status 403` + `course` : `/labs/<slug>` affiche *This lab is part of a course* et *View the course*.
- `getLabs()` envoie le token s'il existe (les labs d'un cours suivi apparaissent dans *My labs*) mais ne garde
  que les labs **publiés** (un admin recevrait aussi les brouillons).
- **Lab sans étape** = libre pratique : `toLab` (`actions/lab-sessions.ts`) crée une étape *Free practice* avec la
  description et le code de départ du lab.
- Titre de lab unique (insensible à la casse) : erreur de l'API affichée sous le champ.
- `readErrors` (`lib/manageApi.ts`) : message « Title: … » (libellé lisible), erreurs imbriquées lues.

## Gestion des labs (`/dashboard/manage-labs`)

Onglet *Manage labs* visible si `canManageLabs(user)` (= `canManageCourses`). Admin (rôle admin /
superadmin / superuser, `is_staff`, `is_superuser`) : tous les labs, publier / dépublier / supprimer.
Instructeur : seulement ses labs, *Submit for review*. Étudiant : `/dashboard/labs` et `/labs/<slug>`
(labs publiés). Formulaire : infos du lab, compétences (`GET /api/skills/`), étapes ordonnées
(titre, consignes, indice, code de départ). *Preview* ouvre `/labs/<slug>` : `getLab` envoie le token,
donc l'auteur et les admins voient un brouillon. `getLabs()` (accueil, *My Labs*) ne garde
que les labs publiés (voir *Labs : accès et libre pratique*). Routes API : voir le `CLAUDE.md` de courses-api.

## Dashboard (`/dashboard`)

Page d'arrivée après la connexion SSO quand on ne vient d'aucune page du site. Sinon `/api/auth/login` renvoie
vers `?redirect=` ou, à défaut, la page d'origine (`returnPathFromReferer`, `lib/sso.ts`, Referer du même site,
hors `/api/`) ; `safeInternalPath` refuse tout chemin externe.

```
app/dashboard/
├── layout.tsx            # Sidebar + Topbar (utilisateur SSO + avatar du profil)
├── page.tsx              # → components/dashboard/Dashboard.tsx
├── courses/page.tsx      # onglet « Courses » : ?q= (recherche) & ?status=in-progress|not-started|completed
├── manage-courses/       # onglet « Manage courses » (instructeurs, admins) : liste, new/, [slug]/
└── settings/page.tsx     # onglet « Setting » : Account / Profile / Security
components/dashboard/
├── Sidebar.tsx, MobileNav.tsx, navigation.ts   # onglets : Dashboard, Courses, [Manage courses] | Setting, Logout
├── Topbar.tsx            # recherche (GET /dashboard/courses?q=), cloche, initiales + nom
├── IgniteLogo.tsx        # logo Ignite (éclair noir + « IGNITE »)
├── UserAvatar.tsx        # photo de profil sinon initiales (lib/initials.ts)
├── HeroBanner.tsx        # bannière « Online course » → /courses
├── CourseProgressChips.tsx  # 3 derniers cours consultés : « x/y watched »
├── ContinueWatching.tsx  # carrousel de CourseCard en mode progression
├── StatisticCard.tsx, ActivityChart.tsx, Greeting.tsx  # anneau de progression, salutation, activité 7 j
├── MyCourses.tsx         # liste filtrable des cours inscrits
├── SettingsForms.tsx     # formulaires (useActionState + actions/settings.ts)
├── manage/               # StatusBadge, CourseActions, CourseForm, CurriculumEditor
└── mappers.ts            # Enrollment → props de CourseCard, lien de reprise
```

Bandeau **email non vérifié** (`VerifyEmailBanner.tsx`, dans `layout.tsx`) : affiché si le SSO renvoie
`email_verified: false` (sauf adresse technique `.local`) ; *Resend email* → `resendVerificationEmailAction`
(`actions/user.ts`, SSO `POST /api/auth/email/verify/resend/`, 1 envoi / minute, `detail` de l'API affiché en cas d'échec).

Sections volontairement absentes de la maquette d'origine : *Your mentor*, *Your lesson*, *Friends*
et l'icône de messagerie.

### Provenance des données

| Donnée | Source | Action serveur |
|---|---|---|
| Nom, email, téléphone, rôles, `auth_provider` | SSO `GET /api/users/me/` | `actions/user.ts` → `getConnectedUser` |
| Avatar, bio, date de naissance, langue | SSO `GET /api/profile/me/` | `actions/settings.ts` → `getMyProfile` |
| Cours inscrits + progression | courses-api `GET /api/enrollments/` | `actions/dashboard.ts` → `getMyEnrollments` |
| Statistiques (totaux, activité quotidienne) | courses-api `GET /api/enrollments/stats/?days=7` | `getLearningStats` |
| Modifier nom / téléphone | SSO `PATCH /api/users/<id>/` | `updateAccountAction` |
| Modifier profil + avatar | SSO `PATCH /api/profile/me/` (multipart, `avatar_file`) | `updateProfileAction` |
| Changer le mot de passe | SSO `POST /api/users/me/change-password/` | `changePasswordAction` |
| Droits (onglet Manage courses) | SSO `GET /api/users/me/` (`roles`, `is_staff`, `is_superuser`) | `lib/roles.ts` |
| Cours gérables | courses-api `GET /api/courses/manage/?status=&search=` | `actions/manageCourses.ts` → `getManagedCourses` |
| Créer / modifier / supprimer un cours | `POST`/`PATCH`/`DELETE /api/courses/<slug>/` | `saveCourseAction`, `deleteCourseAction` |
| Statut (soumettre, publier, brouillon) | `POST /api/courses/<slug>/status/` | `setCourseStatusAction` |
| Modules, leçons, vidéos | `/api/modules/`, `/api/lessons/`, `/api/videos/` | `saveModuleAction`, `saveLessonAction`, … |

Seuls les cours **auxquels l'utilisateur est inscrit** apparaissent (inscriptions filtrées par le
`sub` du token dans courses-api). Si une API est injoignable, les sections s'affichent vides avec
un message, sans casser la page.

### Barre de progression de lecture

- `components/courses/CourseCard.tsx` est le composant de la page d'accueil. Avec la prop
  `progress` (`percentage`, `completedLessons`, `totalLessons`, `href`, `category`), il affiche la
  catégorie, une barre de progression et un bouton *Start course / Continue / Watch again* à la
  place du prix et du bouton panier. Sans `progress` (accueil), l'image, le titre et le bouton
  *Details* mènent à `/career-tracks/<slug>`.
- La progression est **enregistrée par le lecteur** `components/courses/CoursePlayerClient.tsx`
  (page `/course/<slug>/learn`, qui reçoit l'inscription via `getEnrollment(slug)`) :
  - ouverture d'une leçon → elle devient la « dernière leçon » (reprise depuis le dashboard) ;
  - lecture YouTube → position sauvegardée toutes les 15 s et à chaque pause ;
  - fin de la vidéo ou bouton *Mark as complete* → leçon terminée, pourcentage recalculé par l'API ;
  - à la réouverture, le lecteur reprend sur la dernière leçon à la position enregistrée
    (le lien *Continue* pointe vers `/course/<slug>/learn#<leçon>`).
- Le pourcentage = leçons publiées terminées / leçons publiées du cours (calculé par courses-api).

### Leçons texte, lab et quiz (lecteur `/course/<slug>/learn`)

`CoursePlayerClient.tsx` choisit le panneau selon `lesson.lesson_type` (voir « Types de leçon » dans le
`CLAUDE.md` de courses-api). Le panneau **remplace la zone vidéo** ; sinon le rendu vidéo d'origine est inchangé.

| Leçon | Panneau (`components/courses/lessons/`) | *Mark as complete* |
|---|---|---|
| `LAB` | `LabLesson.tsx` : lien *Open the lab* → `/labs/<slug>?course=<slug du cours>&lesson=<id>` ; la page du lab affiche alors un bouton fixe *Back to lesson* (`app/labs/[labSlug]/page.tsx`, paramètres validés) | masqué : la leçon se termine quand le lab est réussi (courses-api, signal `activity_completed`) ; la progression est relue au retour dans le lecteur |
| `QUIZ` **avec** `quiz` | `QuizLesson.tsx` : intro (tentatives, meilleur score), questions (radio, cases, texte, éditeur CodeMirror `components/lab/code-editor.tsx` pour le code), minuteur et soumission automatique si `time_limit_min`, résultat avec corrections et explications, *Try again* si des tentatives restent, *Next lesson* après réussite | masqué ; à la réussite, `onPassed` relit l'inscription (`getEnrollment`) |
| `ARTICLE` / `DOCUMENT` **avec** `content` | `TextLesson.tsx` (texte affiché tel quel, `whitespace-pre-wrap`) | affiché |
| autres (dont `QUIZ` sans quiz et texte vide : toutes les leçons existantes) | zone vidéo d'origine | affiché |

Server actions des quiz : `actions/quizzes.ts` → `getQuiz`, `startQuizAttempt`, `submitQuizAttempt`,
`getQuizAttempt` (cookie `access_token`, identifiants validés en UUID ; jamais de bonne réponse avant correction).
Tests : `components/courses/CoursePlayerClient.test.tsx`, `components/courses/lessons/QuizLesson.test.tsx`.

### Couleurs

Accent du dashboard : `#6d5deb` (fond clair `#ece9fd`, texte `#4f3fd6`), fond de page `#f5f5fa`.

## Commandes

```bash
npm run dev       # http://localhost:3000
npm run build     # vérifie les types et génère le build standalone (Dockerfile)
npx eslint <fichiers>
```

`next.config.ts` : `serverActions.bodySizeLimit = 11mb` (avatar, miniatures, pièces jointes de 10 MB).
