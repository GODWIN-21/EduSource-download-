export type GradeLevel =
  | "All Grades"
  | "Kindergarten"
  | "Grade 1-3 (Primary)"
  | "Grade 4-6 (Upper Primary)"
  | "Grade 7-9 (Junior High)"
  | "Grade 10-12 (Senior High)";

export type ResourceCategory =
  | "Scheme of Work"
  | "Lesson Plans"
  | "Assessments"
  | "Workbooks"
  | "Teaching Videos"
  | "Teaching Aids"
  | "Worksheets"
  | "Practical Activities"
  | "ICT Resources"
  | "Revision Guides"
  | "AI Teaching Tools";

export type CurriculumType =
  | "All Curriculums"
  | "National Curriculum (GES/WAEC)"
  | "Cambridge International"
  | "US Common Core"
  | "IB (International Baccalaureate)"
  | "Australian Curriculum";

export type FileType = "PDF" | "DOCX" | "PPTX" | "ZIP" | "MP4" | "AI Prompt";

export type ResourceStatus = "published" | "pending" | "rejected";

export type UserRole = "teacher" | "admin";

export type AcademicTerm = "Term 1" | "Term 2" | "Term 3";

export interface AdminClassItem {
  id: string;
  name: string;
  term: AcademicTerm;
  subjects: string[];
  createdAt: string;
}

export type FrontPageAccent = "blue" | "purple" | "teal" | "amber" | "slate";

export interface ResourceItem {
  id: string;
  title: string;
  description: string;
  subject: string;
  grade: GradeLevel;
  curriculum: CurriculumType;
  category: ResourceCategory;
  classId?: string;
  className?: string;
  term?: AcademicTerm;
  fileType: FileType;
  fileSize: string;
  fileName?: string;
  fileDataUrl?: string;
  storagePath?: string;
  frontPageImageUrl?: string;
  frontPageSubtitle?: string;
  frontPageSchool?: string;
  frontPageAccent?: FrontPageAccent;
  pageCount: number;
  rating: number;
  ratingCount: number;
  downloadCount: number;
  status?: ResourceStatus;
  uploadedByRole?: UserRole;
  author: {
    name: string;
    role: string;
    avatar: string;
    verified: boolean;
  };
  thumbnail: string;
  tags: string[];
  isFeatured?: boolean;
  isPremium?: boolean;
  previewPages?: string[];
  sampleContent?: string;
  createdAt: string;
}

export interface SubjectItem {
  id: string;
  name: string;
  code: string;
  iconName: string;
  color: string;
  gradient: string;
  resourceCount: number;
  description: string;
}

export interface CategoryItem {
  id: ResourceCategory;
  title: string;
  iconName: string;
  description: string;
  count: number;
  badgeColor: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  school: string;
  avatar: string;
  rating: number;
  comment: string;
  subject: string;
}

export interface TeacherUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  school?: string;
  subject?: string;
  grade?: string;
  downloadHistory: string[];
  savedResources: string[];
  contributionsCount: number;
  earnings?: number;
  joinedDate: string;
}

export interface FilterState {
  searchQuery: string;
  subject: string;
  grade: GradeLevel;
  curriculum: CurriculumType;
  category: ResourceCategory | "All Categories";
  fileType: FileType | "All Formats";
  sortBy: "popular" | "newest" | "rating" | "downloads";
  isFreeOnly: boolean;
}

export type PageView =
  | "home"
  | "services"
  | "resources"
  | "subjects"
  | "lesson-plans"
  | "scheme-of-work"
  | "assessments"
  | "workbooks"
  | "ai-tools"
  | "pricing"
  | "about"
  | "blog"
  | "contact"
  | "teacher-dashboard"
  | "admin-dashboard";
