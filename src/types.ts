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
  curriculum?: string;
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

export interface ResourceReview {
  id: number;
  resourceId: string;
  userUid: string;
  userName: string;
  userRole: UserRole;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface JournalPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  coverImageUrl?: string;
  videoUrl?: string;
  galleryImages: string[];
  authorName: string;
  authorRole: string;
  readTime: string;
  status: "published" | "draft";
  viewCount: number;
  createdAt: string;
}

export interface FilterState {
  searchQuery: string;
  subject: string;
  grade: GradeLevel;
  category: ResourceCategory | "All Categories";
  className: string;
  term: AcademicTerm | "All Terms";
  fileType: FileType | "All Formats";
  sortBy: "popular" | "newest" | "rating" | "downloads";
  isFreeOnly: boolean;
}

export interface NewsletterSubscriber {
  id: number;
  email: string;
  subscribedAt: string;
}

export type ContactMessageStatus = "new" | "replied" | "archived";

export interface ContactMessageItem {
  id: number;
  fullName: string;
  email: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  createdAt: string;
}

export interface ActiveTeacherSummary {
  uid: string;
  name: string;
  email: string;
  school: string;
  downloadsCount: number;
  savedCount: number;
  reviewsCount: number;
  joinedAt: string;
}

export interface AdminOverviewData {
  subscribers: NewsletterSubscriber[];
  contactMessages: ContactMessageItem[];
  activeTeachers: ActiveTeacherSummary[];
  topResources: ResourceItem[];
  totals: {
    subscribersCount: number;
    unreadInquiriesCount: number;
    totalInquiriesCount: number;
    teachersCount: number;
    totalDownloads: number;
    publishedResourcesCount: number;
  };
}

export interface LessonChecklistItem {
  id: string;
  week: number;
  title: string;
  notes?: string;
  linkedResourceId?: string;
  completed: boolean;
}

export interface TermCalendarEvent {
  id: string;
  week: number;
  title: string;
  type: "lesson" | "assessment" | "break" | "deadline" | "event";
  dayLabel?: string;
  notes?: string;
}

export interface SchoolHeaderTemplate {
  id: string;
  name: string;
  schoolName: string;
  motto: string;
  district: string;
  academicYear: string;
  term: AcademicTerm;
  teacherName: string;
  subject: string;
  className: string;
  accentColor: string;
  logoDataUrl?: string;
  updatedAt: string;
}

export interface TeacherWorkspaceData {
  termStartDates: Record<AcademicTerm, string>;
  checklists: Record<AcademicTerm, LessonChecklistItem[]>;
  calendarEvents: Record<AcademicTerm, TermCalendarEvent[]>;
  headerTemplates: SchoolHeaderTemplate[];
  updatedAt?: string;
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
