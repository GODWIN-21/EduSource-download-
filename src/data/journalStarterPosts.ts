import { JournalPost } from "../types";
import heroTeacherImg from "../assets/images/hero_teacher_classroom_1796574477792.jpg";
import workbooksDeskImg from "../assets/images/showcase_workbooks_desk_1796574478230.jpg";
import studentsLearningImg from "../assets/images/showcase_students_learning_1796574478083.jpg";
import schoolLibraryImg from "../assets/images/showcase_school_library_1796574478141.jpg";

export const STARTER_JOURNAL_POSTS: JournalPost[] = [
  {
    id: "starter-journal-1",
    title: "Structuring Weekly Schemes of Work for Consistent Classroom Pacing",
    excerpt:
      "Practical methods for breaking termly syllabi into manageable weekly milestones, topic guides, and formative checkpoints.",
    content: [
      "Planning an entire 12-week term without feeling rushed in Week 10 starts with mapping core learning objectives backwards from final assessments. Rather than packing every topic tightly into the early weeks, build explicit buffer sessions at Week 6 and Week 11 for consolidation and remediation.",
      "Each weekly unit works best when organized around three consistent anchors: a single driving inquiry question, two core classroom activities (one guided, one collaborative), and a 5-minute exit check that verifies understanding before advancing.",
      "Teachers using EduSource can pair their weekly Schemes of Work with matching Lesson Plans and Printable Workbooks organized directly by Class and Term so substitute educators and co-teachers always stay aligned.",
    ].join("\n\n"),
    category: "Lesson Planning",
    coverImageUrl: heroTeacherImg,
    galleryImages: [workbooksDeskImg, schoolLibraryImg],
    authorName: "Dr. Kwesi Mensah",
    authorRole: "Curriculum Lead",
    readTime: "5 min read",
    status: "published",
    viewCount: 0,
    createdAt: "2026-05-12",
  },
  {
    id: "starter-journal-2",
    title: "Organizing Printed Workbooks & Assessments for Active Student Practice",
    excerpt:
      "A clear framework for combining guided student workbooks, mid-term quizzes, and transparent marking rubrics across Terms 1–3.",
    content: [
      "Well-designed workbooks reduce cognitive overload by giving students structured workspace right alongside worked examples. Instead of separating theory handouts from exercise sheets, pair one concise worked model with three tiered practice problems.",
      "When designing termly assessments, balance recall items (30%), applied problem-solving (50%), and open reasoning prompts (20%). Publishing clear marking rubrics alongside each test helps students understand how partial credit is awarded and speeds up grading across departments.",
      "Administrators can attach branded front-page covers to every workbook and test packet in EduSource so printed materials look unified across every grade and subject.",
    ].join("\n\n"),
    category: "Assessments",
    coverImageUrl: workbooksDeskImg,
    galleryImages: [studentsLearningImg],
    authorName: "Sarah Jenkins, M.Ed",
    authorRole: "Assessment Specialist",
    readTime: "6 min read",
    status: "published",
    viewCount: 0,
    createdAt: "2026-05-08",
  },
  {
    id: "starter-journal-3",
    title: "10 Interactive Warm-Up Routines to Boost Engagement in Science & Math",
    excerpt:
      "Transform morning classroom routines with rapid 5-minute inquiry exercises, visual prompts, and short demonstration clips.",
    content: [
      "The first five minutes of a lesson set the intellectual tone for the entire period. Replacing administrative silence with a visible 'Notice & Wonder' prompt immediately activates prior knowledge and gets students talking in academic vocabulary.",
      "Try rotating three low-prep routines across the week: 'Which One Doesn't Belong' for conceptual classification, '2-Minute Hypothesis Sketch' before science demonstrations, and 'Error Hunt' where students spot and correct a deliberate mistake in a worked solution.",
      "Pairing quick hands-on warm-ups with visual diagrams and short instructional video clips helps visual and kinesthetic learners engage from the opening bell.",
    ].join("\n\n"),
    category: "Classroom Tips",
    coverImageUrl: studentsLearningImg,
    galleryImages: [heroTeacherImg, schoolLibraryImg],
    authorName: "Michael Sterling",
    authorRole: "STEM Coordinator",
    readTime: "4 min read",
    status: "published",
    viewCount: 0,
    createdAt: "2026-04-29",
  },
];
