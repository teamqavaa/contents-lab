
## Course form: required fields and creation 

- **Every field of the course form is required**: title, subtitle, description, prerequisites, *Who is this course
  for?*, category, level, language, pricing, price and discounted price (paid course only), status, thumbnail
  (image URL **or** uploaded file) and promo video. Labels show `*`.
  - Exception: the thumbnail of an **existing** course can be removed (*Remove thumbnail*); learners then see the
    default image.
  - Browser check: `validateCourseForm` in `components/dashboard/manage/CourseForm.tsx` reports every missing field at
    once under the field, moves the focus to the first one, treats whitespace-only text as empty and clears an error
    as soon as the field is corrected.
  - Server check: `REQUIRED_COURSE_FIELDS` in `saveCourseAction` (`actions/manageCourses.ts`).
  - Existing courses with an empty field must be completed before they can be saved again.
- **Faster, clearer creation**: `saveCourseAction` no longer calls `redirect()` after a creation (it made the browser
  wait for the whole editor page to render). It returns `createdSlug`; the form shows *Course created* at once, then
  opens `/dashboard/manage-courses/<slug>?created=1`.
- On that page, a green banner confirms the creation and the course details are folded away (*Edit details*), so the
  submitted data no longer looks like an unsaved form.
- **Timeouts and fewer calls**: `apiCall` (`lib/manageApi.ts`) gives up after 30 s with a readable message; the SSO
  profile call gives up after 10 s. `getConnectedUser` (`actions/user.ts`) is cached per request with React `cache`,
  so the dashboard layout and the page share one SSO call.

## Lesson preview (TC-06)

- New component `components/courses/lessons/LessonPreview.tsx`: a **Preview** button that opens the lesson in a
  window — embedded video, article / document text, attached lab, quiz note, description, attachments. Closes with
  Escape, the close button or a click outside.
- Course editor: a Preview button on every lesson (`audience="manager"`, with the lab link and attachments).
- Public course page (`components/courses/details/CourseTabs.tsx`): the *Preview* label of free-preview lessons is
  now a button opening the same window (`audience="public"`: no lab link, no attachments).
- The green "preview" tag and the *Free preview* checkbox were removed from the lesson editor. Saving a lesson keeps
  its existing free-preview value; new lessons can no longer be marked as free previews from the editor.

## Publishing 

- **Status after publishing **: the course form is rebuilt when the status changes (`key` = status in
  `app/dashboard/manage-courses/[slug]/page.tsx`). Before, its *Status* field kept *Draft*, and saving the form would
  have put the course back into draft. The *course created* banner only shows while the course is a draft, and
  `CourseActions` removes `?created=1` from the URL after a status change.
- **Empty courses**: the refusal comes from courses-api (see the last section). `CourseActions` now shows
  refusals in a visible red box with the API message, which names the empty modules.
- **Import** (`lib/courseTransfer.ts`): a row with status `published` is first saved without its status, then
  published once its modules and lessons are imported (`publishDeferred`). A refusal is reported on that row as
  *Saved, but not published: …*.

## Quizzes 

- **Create quiz on every lesson**: in the course editor, each non-quiz lesson has a *Create quiz* button.
  `createQuizAfter` (`CurriculumEditor.tsx`) creates a quiz lesson named *Quiz: \<lesson title\>* placed **right after**
  that lesson (created at the end of the module, then moved with `reorderLessonsAction`) and opens the quiz editor.
- No *Add quiz* button at the bottom of a module: *Create quiz* on a lesson is the only way to add a quiz.
- *Quiz* is no longer offered in the *Lesson type* list of a new or non-quiz lesson (quizzes are created with
  *Create quiz*). It stays only for a lesson that is already a quiz, so its type is not switched to *Video* on save. The amber "no quiz" tag was removed from the lesson list; the highlighted *Create quiz*
  button already shows that the quiz is still to be written.
- Saving a quiz lesson that has no quiz yet opens the quiz editor straight away (`saveLessonAction` now returns
  `lessonId`).
- A quiz lesson shows *Create quiz* (highlighted) / *Edit quiz* both in the list and inside its edit form
  (`LessonTypeFields.tsx`).
- `LessonQuizButton.tsx` now exports `QuizDialog`, rendered in a portal (outside the lesson form). A quiz created in
  the window is reused if it is reopened before the page refreshes (no duplicate).
- **Question list**: `QuizEditor.tsx` shows saved questions folded — text, type, points, correct answer — each
  with *Edit*. A new question opens ready to fill in, *Done* folds it, everything folds after a successful save, and
  everything unfolds after an error.

## Tests

- New: `components/dashboard/manage/CourseForm.test.tsx`, `components/courses/lessons/LessonPreview.test.tsx`,
  `lib/courseTransfer.test.ts`.
- Updated: `CurriculumEditor.test.tsx`, `LessonTypeFields.test.tsx`, `QuizEditor.test.tsx`. Test files that render a
  portal call `afterEach(cleanup)`: `vitest-setup.ts` empties `document.body` without unmounting React.
- Fixed an intermittent failure (older than this branch) in `QuizLesson.test.tsx` › *resumes an attempt in progress and
  shows the timer*: the countdown appeared one render after the questions (set by an effect). `QuizLesson.tsx` now
  computes the time left from the deadline on the first render, so the timer shows together with the questions.

