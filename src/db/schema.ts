import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull().default("teacher"), // "admin" | "teacher"
  school: text("school").notNull().default("Partner School"),
  passwordSalt: text("password_salt"),
  passwordHash: text("password_hash"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const adminClasses = pgTable("admin_classes", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  term: text("term").notNull().default("Term 1"), // "Term 1" | "Term 2" | "Term 3"
  subjects: jsonb("subjects").$type<string[]>().notNull().default([]),
  createdByUid: text("created_by_uid").references(() => users.uid, { onDelete: "set null" }),
  createdAt: text("created_at").notNull(),
});

export const resources = pgTable("resources", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  subject: text("subject").notNull(),
  grade: text("grade").notNull(),
  curriculum: text("curriculum").notNull(),
  category: text("category").notNull(),
  classId: text("class_id").references(() => adminClasses.id, { onDelete: "set null" }),
  className: text("class_name"),
  term: text("term"),
  fileType: text("file_type").notNull(),
  fileSize: text("file_size").notNull(),
  fileName: text("file_name"),
  fileDataUrl: text("file_data_url"),
  storagePath: text("storage_path"),
  frontPageImageUrl: text("front_page_image_url"),
  frontPageSubtitle: text("front_page_subtitle"),
  frontPageSchool: text("front_page_school"),
  frontPageAccent: text("front_page_accent").default("blue"),
  pageCount: integer("page_count").notNull().default(10),
  rating: doublePrecision("rating").notNull().default(5.0),
  ratingCount: integer("rating_count").notNull().default(1),
  downloadCount: integer("download_count").notNull().default(0),
  status: text("status").notNull().default("pending"), // "published" | "pending" | "rejected"
  uploadedByRole: text("uploaded_by_role").notNull().default("teacher"),
  uploadedByUid: text("uploaded_by_uid").references(() => users.uid, { onDelete: "set null" }),
  authorName: text("author_name").notNull(),
  authorRole: text("author_role").notNull(),
  authorAvatar: text("author_avatar").notNull(),
  authorVerified: boolean("author_verified").notNull().default(false),
  thumbnail: text("thumbnail").notNull(),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  createdAt: text("created_at").notNull(),
});

export const teacherFavorites = pgTable("teacher_favorites", {
  id: serial("id").primaryKey(),
  userUid: text("user_uid")
    .references(() => users.uid, { onDelete: "cascade" })
    .notNull(),
  resourceId: text("resource_id")
    .references(() => resources.id, { onDelete: "cascade" })
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const teacherDownloads = pgTable("teacher_downloads", {
  id: serial("id").primaryKey(),
  userUid: text("user_uid")
    .references(() => users.uid, { onDelete: "cascade" })
    .notNull(),
  resourceId: text("resource_id")
    .references(() => resources.id, { onDelete: "cascade" })
    .notNull(),
  downloadedAt: timestamp("downloaded_at").defaultNow().notNull(),
});

export const resourceReviews = pgTable("resource_reviews", {
  id: serial("id").primaryKey(),
  resourceId: text("resource_id")
    .references(() => resources.id, { onDelete: "cascade" })
    .notNull(),
  userUid: text("user_uid").notNull(),
  userName: text("user_name").notNull(),
  userRole: text("user_role").notNull().default("teacher"),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  subscribedAt: timestamp("subscribed_at").defaultNow().notNull(),
});

export const journalPosts = pgTable("journal_posts", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("Classroom Tips"),
  coverImageUrl: text("cover_image_url"),
  videoUrl: text("video_url"),
  galleryImages: jsonb("gallery_images").$type<string[]>().notNull().default([]),
  authorName: text("author_name").notNull(),
  authorRole: text("author_role").notNull().default("System Admin"),
  readTime: text("read_time").notNull().default("4 min read"),
  status: text("status").notNull().default("published"), // "published" | "draft"
  viewCount: integer("view_count").notNull().default(0),
  createdByUid: text("created_by_uid").references(() => users.uid, { onDelete: "set null" }),
  createdAt: text("created_at").notNull(),
});

export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull().default("General Inquiry"),
  message: text("message").notNull(),
  status: text("status").notNull().default("new"), // "new" | "replied" | "archived"
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const teacherWorkspaces = pgTable("teacher_workspaces", {
  userUid: text("user_uid").primaryKey(),
  workspaceData: jsonb("workspace_data").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  classes: many(adminClasses),
  resources: many(resources),
  favorites: many(teacherFavorites),
  downloads: many(teacherDownloads),
}));

export const adminClassesRelations = relations(adminClasses, ({ one, many }) => ({
  creator: one(users, {
    fields: [adminClasses.createdByUid],
    references: [users.uid],
  }),
  resources: many(resources),
}));

export const resourcesRelations = relations(resources, ({ one }) => ({
  adminClass: one(adminClasses, {
    fields: [resources.classId],
    references: [adminClasses.id],
  }),
  uploader: one(users, {
    fields: [resources.uploadedByUid],
    references: [users.uid],
  }),
}));
