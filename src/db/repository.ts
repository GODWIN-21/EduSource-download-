import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  adminClasses,
  contactMessages,
  journalPosts,
  newsletterSubscribers,
  resourceReviews,
  resources,
  teacherDownloads,
  teacherFavorites,
  teacherWorkspaces,
  users,
} from "../db/schema.ts";
import type {
  AcademicTerm,
  ActiveTeacherSummary,
  AdminClassItem,
  AdminOverviewData,
  ContactMessageItem,
  ContactMessageStatus,
  JournalPost,
  NewsletterSubscriber,
  ResourceItem,
  ResourceReview,
  UserRole,
} from "../types.ts";

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  school: string;
  passwordSalt: string | null;
  passwordHash: string | null;
}

function mapUserRow(row: typeof users.$inferSelect): DbUser {
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    name: row.name,
    role: row.role === "admin" ? "admin" : "teacher",
    school: row.school,
    passwordSalt: row.passwordSalt,
    passwordHash: row.passwordHash,
  };
}

function mapClassRow(row: typeof adminClasses.$inferSelect): AdminClassItem {
  const validTerm: AcademicTerm =
    row.term === "Term 2" || row.term === "Term 3" ? row.term : "Term 1";
  return {
    id: row.id,
    name: row.name,
    term: validTerm,
    subjects: Array.isArray(row.subjects) ? row.subjects : [],
    createdAt: row.createdAt,
  };
}

function mapResourceRow(row: typeof resources.$inferSelect): ResourceItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    subject: row.subject,
    grade: row.grade as ResourceItem["grade"],
    curriculum: row.curriculum as ResourceItem["curriculum"],
    category: row.category as ResourceItem["category"],
    classId: row.classId || undefined,
    className: row.className || undefined,
    term: (row.term as AcademicTerm | null) || undefined,
    fileType: row.fileType as ResourceItem["fileType"],
    fileSize: row.fileSize,
    fileName: row.fileName || undefined,
    fileDataUrl: row.fileDataUrl || undefined,
    storagePath: row.storagePath || undefined,
    frontPageImageUrl: row.frontPageImageUrl || undefined,
    frontPageSubtitle: row.frontPageSubtitle || undefined,
    frontPageSchool: row.frontPageSchool || undefined,
    frontPageAccent: (row.frontPageAccent as ResourceItem["frontPageAccent"]) || "blue",
    pageCount: row.pageCount,
    rating: row.rating,
    ratingCount: row.ratingCount,
    downloadCount: row.downloadCount,
    status: row.status as ResourceItem["status"],
    uploadedByRole: row.uploadedByRole === "admin" ? "admin" : "teacher",
    author: {
      name: row.authorName,
      role: row.authorRole,
      avatar: row.authorAvatar,
      verified: row.authorVerified,
    },
    thumbnail: row.thumbnail,
    tags: Array.isArray(row.tags) ? row.tags : [],
    createdAt: row.createdAt,
  };
}

export async function findUserByEmail(email: string): Promise<DbUser | null> {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.trim().toLowerCase()))
      .limit(1);
    return rows[0] ? mapUserRow(rows[0]) : null;
  } catch (error) {
    console.error("Database findUserByEmail failed:", error);
    throw new Error("Unable to look up account right now.", { cause: error });
  }
}

export async function findUserByUid(uid: string): Promise<DbUser | null> {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ? mapUserRow(rows[0]) : null;
  } catch (error) {
    console.error("Database findUserByUid failed:", error);
    throw new Error("Unable to verify user session right now.", { cause: error });
  }
}

export async function hasAnyAdminUser(): Promise<boolean> {
  try {
    const rows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, "admin"))
      .limit(1);
    return rows.length > 0;
  } catch (error) {
    console.error("Database hasAnyAdminUser failed:", error);
    throw new Error("Unable to check administrator configuration.", { cause: error });
  }
}

export async function createUserRecord(input: {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  school: string;
  passwordSalt?: string | null;
  passwordHash?: string | null;
}): Promise<DbUser> {
  try {
    const inserted = await db
      .insert(users)
      .values({
        uid: input.uid,
        email: input.email.trim().toLowerCase(),
        name: input.name.trim(),
        role: input.role,
        school: input.school.trim() || "Partner School",
        passwordSalt: input.passwordSalt ?? null,
        passwordHash: input.passwordHash ?? null,
      })
      .returning();
    return mapUserRow(inserted[0]);
  } catch (error) {
    console.error("Database createUserRecord failed:", error);
    throw new Error("Unable to save user account.", { cause: error });
  }
}

export async function upsertGoogleUser(input: {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
}): Promise<DbUser> {
  try {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existingByEmail[0]) {
      const preservedRole: UserRole =
        existingByEmail[0].role === "admin" || input.role === "admin" ? "admin" : "teacher";
      const updated = await db
        .update(users)
        .set({
          uid: input.uid,
          name: input.name.trim() || existingByEmail[0].name,
          role: preservedRole,
        })
        .where(eq(users.id, existingByEmail[0].id))
        .returning();
      return mapUserRow(updated[0]);
    }

    const result = await db
      .insert(users)
      .values({
        uid: input.uid,
        email: normalizedEmail,
        name: input.name.trim() || "Educator",
        role: input.role,
        school: input.role === "admin" ? "EduSource Administration" : "Partner School",
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          name: input.name.trim() || "Educator",
        },
      })
      .returning();

    return mapUserRow(result[0]);
  } catch (error) {
    console.error("Database upsertGoogleUser failed:", error);
    throw new Error("Unable to synchronize Google account.", { cause: error });
  }
}

export async function listAllClasses(): Promise<AdminClassItem[]> {
  try {
    const rows = await db.select().from(adminClasses);
    return rows.map(mapClassRow);
  } catch (error) {
    console.error("Database listAllClasses failed:", error);
    throw new Error("Unable to load classes.", { cause: error });
  }
}

export async function createClassRecord(input: {
  id: string;
  name: string;
  term: AcademicTerm;
  subjects: string[];
  createdByUid?: string;
  createdAt: string;
}): Promise<AdminClassItem> {
  try {
    const inserted = await db
      .insert(adminClasses)
      .values({
        id: input.id,
        name: input.name.trim(),
        term: input.term,
        subjects: input.subjects,
        createdByUid: input.createdByUid ?? null,
        createdAt: input.createdAt,
      })
      .returning();
    return mapClassRow(inserted[0]);
  } catch (error) {
    console.error("Database createClassRecord failed:", error);
    throw new Error("Unable to create class.", { cause: error });
  }
}

export async function updateClassTermRecord(
  classId: string,
  term: AcademicTerm
): Promise<AdminClassItem | null> {
  try {
    const updated = await db
      .update(adminClasses)
      .set({ term })
      .where(eq(adminClasses.id, classId))
      .returning();
    return updated[0] ? mapClassRow(updated[0]) : null;
  } catch (error) {
    console.error("Database updateClassTermRecord failed:", error);
    throw new Error("Unable to update class term.", { cause: error });
  }
}

export async function addSubjectToClassRecord(
  classId: string,
  subjectName: string
): Promise<AdminClassItem | null> {
  try {
    const existing = await db
      .select()
      .from(adminClasses)
      .where(eq(adminClasses.id, classId))
      .limit(1);
    if (!existing[0]) return null;

    const currentSubjects = Array.isArray(existing[0].subjects) ? existing[0].subjects : [];
    const trimmed = subjectName.trim();
    if (!trimmed) return mapClassRow(existing[0]);

    if (currentSubjects.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      return mapClassRow(existing[0]);
    }

    const updated = await db
      .update(adminClasses)
      .set({ subjects: [...currentSubjects, trimmed] })
      .where(eq(adminClasses.id, classId))
      .returning();
    return updated[0] ? mapClassRow(updated[0]) : null;
  } catch (error) {
    console.error("Database addSubjectToClassRecord failed:", error);
    throw new Error("Unable to add subject to class.", { cause: error });
  }
}

export async function removeSubjectFromClassRecord(
  classId: string,
  subjectName: string
): Promise<AdminClassItem | null> {
  try {
    const existing = await db
      .select()
      .from(adminClasses)
      .where(eq(adminClasses.id, classId))
      .limit(1);
    if (!existing[0]) return null;

    const currentSubjects = Array.isArray(existing[0].subjects) ? existing[0].subjects : [];
    const updated = await db
      .update(adminClasses)
      .set({ subjects: currentSubjects.filter((s) => s !== subjectName) })
      .where(eq(adminClasses.id, classId))
      .returning();
    return updated[0] ? mapClassRow(updated[0]) : null;
  } catch (error) {
    console.error("Database removeSubjectFromClassRecord failed:", error);
    throw new Error("Unable to remove subject from class.", { cause: error });
  }
}

export async function deleteClassRecord(classId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(adminClasses)
      .where(eq(adminClasses.id, classId))
      .returning({ id: adminClasses.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Database deleteClassRecord failed:", error);
    throw new Error("Unable to delete class.", { cause: error });
  }
}

export async function listResources(includePendingAndRejected: boolean): Promise<ResourceItem[]> {
  try {
    if (includePendingAndRejected) {
      const rows = await db.select().from(resources);
      return rows.map(mapResourceRow).reverse();
    }
    const rows = await db
      .select()
      .from(resources)
      .where(eq(resources.status, "published"));
    return rows.map(mapResourceRow).reverse();
  } catch (error) {
    console.error("Database listResources failed:", error);
    throw new Error("Unable to load curriculum resources.", { cause: error });
  }
}

export async function getResourceById(resourceId: string): Promise<ResourceItem | null> {
  try {
    const rows = await db
      .select()
      .from(resources)
      .where(eq(resources.id, resourceId))
      .limit(1);
    return rows[0] ? mapResourceRow(rows[0]) : null;
  } catch (error) {
    console.error("Database getResourceById failed:", error);
    throw new Error("Unable to load curriculum resource.", { cause: error });
  }
}

export async function createResourceRecord(
  item: ResourceItem,
  uploadedByUid?: string
): Promise<ResourceItem> {
  try {
    const inserted = await db
      .insert(resources)
      .values({
        id: item.id,
        title: item.title,
        description: item.description,
        subject: item.subject,
        grade: item.grade,
        curriculum: item.curriculum || "General",
        category: item.category,
        classId: item.classId ?? null,
        className: item.className ?? null,
        term: item.term ?? null,
        fileType: item.fileType,
        fileSize: item.fileSize,
        fileName: item.fileName ?? null,
        fileDataUrl: item.fileDataUrl ?? null,
        storagePath: item.storagePath ?? null,
        frontPageImageUrl: item.frontPageImageUrl ?? null,
        frontPageSubtitle: item.frontPageSubtitle ?? null,
        frontPageSchool: item.frontPageSchool ?? null,
        frontPageAccent: item.frontPageAccent ?? "blue",
        pageCount: item.pageCount,
        rating: item.rating,
        ratingCount: item.ratingCount,
        downloadCount: item.downloadCount,
        status: item.status ?? "pending",
        uploadedByRole: item.uploadedByRole ?? "teacher",
        uploadedByUid: uploadedByUid ?? null,
        authorName: item.author.name,
        authorRole: item.author.role,
        authorAvatar: item.author.avatar,
        authorVerified: item.author.verified,
        thumbnail: item.thumbnail,
        tags: item.tags ?? [],
        createdAt: item.createdAt,
      })
      .returning();
    return mapResourceRow(inserted[0]);
  } catch (error) {
    console.error("Database createResourceRecord failed:", error);
    throw new Error("Unable to save resource.", { cause: error });
  }
}

export async function approveResourceRecord(resourceId: string): Promise<ResourceItem | null> {
  try {
    const existing = await db
      .select()
      .from(resources)
      .where(eq(resources.id, resourceId))
      .limit(1);
    if (!existing[0]) return null;

    const currentTags = Array.isArray(existing[0].tags) ? existing[0].tags : [];
    const nextTags = Array.from(
      new Set([...currentTags.filter((t) => t !== "Pending Admin Review"), "Official Admin"])
    );

    const updated = await db
      .update(resources)
      .set({
        status: "published",
        authorVerified: true,
        tags: nextTags,
      })
      .where(eq(resources.id, resourceId))
      .returning();
    return updated[0] ? mapResourceRow(updated[0]) : null;
  } catch (error) {
    console.error("Database approveResourceRecord failed:", error);
    throw new Error("Unable to approve resource.", { cause: error });
  }
}

export async function rejectResourceRecord(resourceId: string): Promise<ResourceItem | null> {
  try {
    const updated = await db
      .update(resources)
      .set({ status: "rejected" })
      .where(eq(resources.id, resourceId))
      .returning();
    return updated[0] ? mapResourceRow(updated[0]) : null;
  } catch (error) {
    console.error("Database rejectResourceRecord failed:", error);
    throw new Error("Unable to reject resource.", { cause: error });
  }
}

export async function incrementResourceDownloadRecord(
  resourceId: string
): Promise<ResourceItem | null> {
  try {
    const updated = await db
      .update(resources)
      .set({ downloadCount: sql`${resources.downloadCount} + 1` })
      .where(eq(resources.id, resourceId))
      .returning();
    return updated[0] ? mapResourceRow(updated[0]) : null;
  } catch (error) {
    console.error("Database incrementResourceDownloadRecord failed:", error);
    throw new Error("Unable to record download count.", { cause: error });
  }
}

export async function deleteResourceRecord(resourceId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(resources)
      .where(eq(resources.id, resourceId))
      .returning({ id: resources.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Database deleteResourceRecord failed:", error);
    throw new Error("Unable to delete resource.", { cause: error });
  }
}

export async function getUserFavoritesList(userUid: string): Promise<string[]> {
  try {
    const rows = await db
      .select({ resourceId: teacherFavorites.resourceId })
      .from(teacherFavorites)
      .where(eq(teacherFavorites.userUid, userUid));
    return rows.map((r) => r.resourceId);
  } catch (error) {
    console.error("Database getUserFavoritesList failed:", error);
    throw new Error("Unable to load saved resources.", { cause: error });
  }
}

export async function toggleUserFavoriteRecord(
  userUid: string,
  resourceId: string
): Promise<string[]> {
  try {
    const existing = await db
      .select({ id: teacherFavorites.id })
      .from(teacherFavorites)
      .where(
        and(
          eq(teacherFavorites.userUid, userUid),
          eq(teacherFavorites.resourceId, resourceId)
        )
      )
      .limit(1);

    if (existing[0]) {
      await db.delete(teacherFavorites).where(eq(teacherFavorites.id, existing[0].id));
    } else {
      await db.insert(teacherFavorites).values({ userUid, resourceId });
    }
    return await getUserFavoritesList(userUid);
  } catch (error) {
    console.error("Database toggleUserFavoriteRecord failed:", error);
    throw new Error("Unable to update saved favorites.", { cause: error });
  }
}

export async function getUserDownloadHistoryList(userUid: string): Promise<string[]> {
  try {
    const rows = await db
      .select({ resourceId: teacherDownloads.resourceId })
      .from(teacherDownloads)
      .where(eq(teacherDownloads.userUid, userUid))
      .orderBy(desc(teacherDownloads.downloadedAt));
    return Array.from(new Set(rows.map((r) => r.resourceId)));
  } catch (error) {
    console.error("Database getUserDownloadHistoryList failed:", error);
    throw new Error("Unable to load download history.", { cause: error });
  }
}

export async function recordUserDownloadRecord(
  userUid: string,
  resourceId: string
): Promise<void> {
  try {
    await db.insert(teacherDownloads).values({ userUid, resourceId });
  } catch (error) {
    console.error("Database recordUserDownloadRecord failed:", error);
    throw new Error("Unable to save download record.", { cause: error });
  }
}

export async function listResourceReviews(resourceId: string): Promise<ResourceReview[]> {
  try {
    const rows = await db
      .select()
      .from(resourceReviews)
      .where(eq(resourceReviews.resourceId, resourceId))
      .orderBy(desc(resourceReviews.createdAt));
    return rows.map((row) => ({
      id: row.id,
      resourceId: row.resourceId,
      userUid: row.userUid,
      userName: row.userName,
      userRole: row.userRole === "admin" ? "admin" : "teacher",
      rating: row.rating,
      comment: row.comment,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error("Database listResourceReviews failed:", error);
    throw new Error("Unable to load resource reviews.", { cause: error });
  }
}

export async function submitResourceReview(input: {
  resourceId: string;
  userUid: string;
  userName: string;
  userRole: UserRole;
  rating: number;
  comment: string;
}): Promise<{ review: ResourceReview; resource: ResourceItem | null }> {
  try {
    const existing = await db
      .select()
      .from(resourceReviews)
      .where(
        and(
          eq(resourceReviews.resourceId, input.resourceId),
          eq(resourceReviews.userUid, input.userUid)
        )
      )
      .limit(1);

    const safeRating = Math.max(1, Math.min(5, Math.round(input.rating)));
    const safeComment = input.comment.trim().slice(0, 600);
    let savedRow: typeof resourceReviews.$inferSelect;

    if (existing[0]) {
      const updated = await db
        .update(resourceReviews)
        .set({
          userName: input.userName,
          userRole: input.userRole,
          rating: safeRating,
          comment: safeComment,
          createdAt: new Date(),
        })
        .where(eq(resourceReviews.id, existing[0].id))
        .returning();
      savedRow = updated[0];
    } else {
      const inserted = await db
        .insert(resourceReviews)
        .values({
          resourceId: input.resourceId,
          userUid: input.userUid,
          userName: input.userName,
          userRole: input.userRole,
          rating: safeRating,
          comment: safeComment,
        })
        .returning();
      savedRow = inserted[0];
    }

    const allReviews = await db
      .select({ rating: resourceReviews.rating })
      .from(resourceReviews)
      .where(eq(resourceReviews.resourceId, input.resourceId));

    const count = allReviews.length;
    const avg =
      count > 0
        ? Math.round((allReviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10
        : 5.0;

    await db
      .update(resources)
      .set({ rating: avg, ratingCount: count })
      .where(eq(resources.id, input.resourceId));

    const resource = await getResourceById(input.resourceId);
    return {
      review: {
        id: savedRow.id,
        resourceId: savedRow.resourceId,
        userUid: savedRow.userUid,
        userName: savedRow.userName,
        userRole: savedRow.userRole === "admin" ? "admin" : "teacher",
        rating: savedRow.rating,
        comment: savedRow.comment,
        createdAt: savedRow.createdAt.toISOString(),
      },
      resource,
    };
  } catch (error) {
    console.error("Database submitResourceReview failed:", error);
    throw new Error("Unable to submit review.", { cause: error });
  }
}

export async function subscribeNewsletter(email: string): Promise<void> {
  try {
    await db
      .insert(newsletterSubscribers)
      .values({ email: email.trim().toLowerCase() })
      .onConflictDoNothing();
  } catch (error) {
    console.error("Database subscribeNewsletter failed:", error);
    throw new Error("Unable to subscribe email.", { cause: error });
  }
}

function mapJournalPostRow(row: typeof journalPosts.$inferSelect): JournalPost {
  return {
    id: row.id,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    category: row.category,
    coverImageUrl: row.coverImageUrl || undefined,
    videoUrl: row.videoUrl || undefined,
    galleryImages: Array.isArray(row.galleryImages) ? row.galleryImages : [],
    authorName: row.authorName,
    authorRole: row.authorRole,
    readTime: row.readTime,
    status: row.status === "draft" ? "draft" : "published",
    viewCount: row.viewCount,
    createdAt: row.createdAt,
  };
}

export async function listJournalPosts(includeDrafts: boolean): Promise<JournalPost[]> {
  try {
    if (includeDrafts) {
      const rows = await db
        .select()
        .from(journalPosts)
        .orderBy(desc(journalPosts.createdAt));
      return rows.map(mapJournalPostRow);
    }
    const rows = await db
      .select()
      .from(journalPosts)
      .where(eq(journalPosts.status, "published"))
      .orderBy(desc(journalPosts.createdAt));
    return rows.map(mapJournalPostRow);
  } catch (error) {
    console.error("Database listJournalPosts failed:", error);
    throw new Error("Unable to load journal articles.", { cause: error });
  }
}

export async function getJournalPostById(postId: string): Promise<JournalPost | null> {
  try {
    const rows = await db
      .select()
      .from(journalPosts)
      .where(eq(journalPosts.id, postId))
      .limit(1);
    return rows[0] ? mapJournalPostRow(rows[0]) : null;
  } catch (error) {
    console.error("Database getJournalPostById failed:", error);
    throw new Error("Unable to load journal article.", { cause: error });
  }
}

export async function createJournalPost(
  post: JournalPost,
  createdByUid?: string
): Promise<JournalPost> {
  try {
    const inserted = await db
      .insert(journalPosts)
      .values({
        id: post.id,
        title: post.title,
        excerpt: post.excerpt,
        content: post.content,
        category: post.category,
        coverImageUrl: post.coverImageUrl ?? null,
        videoUrl: post.videoUrl ?? null,
        galleryImages: post.galleryImages ?? [],
        authorName: post.authorName,
        authorRole: post.authorRole,
        readTime: post.readTime,
        status: post.status,
        viewCount: post.viewCount ?? 0,
        createdByUid: createdByUid ?? null,
        createdAt: post.createdAt,
      })
      .returning();
    return mapJournalPostRow(inserted[0]);
  } catch (error) {
    console.error("Database createJournalPost failed:", error);
    throw new Error("Unable to create journal article.", { cause: error });
  }
}

export async function updateJournalPost(
  postId: string,
  updates: Partial<JournalPost>
): Promise<JournalPost | null> {
  try {
    const patch: Partial<typeof journalPosts.$inferInsert> = {};
    if (typeof updates.title === "string") patch.title = updates.title;
    if (typeof updates.excerpt === "string") patch.excerpt = updates.excerpt;
    if (typeof updates.content === "string") patch.content = updates.content;
    if (typeof updates.category === "string") patch.category = updates.category;
    if (updates.coverImageUrl !== undefined) patch.coverImageUrl = updates.coverImageUrl || null;
    if (updates.videoUrl !== undefined) patch.videoUrl = updates.videoUrl || null;
    if (Array.isArray(updates.galleryImages)) patch.galleryImages = updates.galleryImages;
    if (typeof updates.readTime === "string") patch.readTime = updates.readTime;
    if (updates.status === "published" || updates.status === "draft") patch.status = updates.status;

    const updated = await db
      .update(journalPosts)
      .set(patch)
      .where(eq(journalPosts.id, postId))
      .returning();
    return updated[0] ? mapJournalPostRow(updated[0]) : null;
  } catch (error) {
    console.error("Database updateJournalPost failed:", error);
    throw new Error("Unable to update journal article.", { cause: error });
  }
}

export async function deleteJournalPost(postId: string): Promise<boolean> {
  try {
    const deleted = await db
      .delete(journalPosts)
      .where(eq(journalPosts.id, postId))
      .returning({ id: journalPosts.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Database deleteJournalPost failed:", error);
    throw new Error("Unable to delete journal article.", { cause: error });
  }
}

export async function incrementJournalView(postId: string): Promise<JournalPost | null> {
  try {
    const updated = await db
      .update(journalPosts)
      .set({ viewCount: sql`${journalPosts.viewCount} + 1` })
      .where(eq(journalPosts.id, postId))
      .returning();
    return updated[0] ? mapJournalPostRow(updated[0]) : null;
  } catch (error) {
    console.error("Database incrementJournalView failed:", error);
    throw new Error("Unable to record article view.", { cause: error });
  }
}

export async function listNewsletterSubscribers(): Promise<NewsletterSubscriber[]> {
  try {
    const rows = await db
      .select()
      .from(newsletterSubscribers)
      .orderBy(desc(newsletterSubscribers.subscribedAt));
    return rows.map((r) => ({
      id: r.id,
      email: r.email,
      subscribedAt: r.subscribedAt.toISOString(),
    }));
  } catch (error) {
    console.error("Database listNewsletterSubscribers failed:", error);
    throw new Error("Unable to load newsletter subscribers.", { cause: error });
  }
}

export async function deleteNewsletterSubscriber(id: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(newsletterSubscribers)
      .where(eq(newsletterSubscribers.id, id))
      .returning({ id: newsletterSubscribers.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Database deleteNewsletterSubscriber failed:", error);
    throw new Error("Unable to delete subscriber.", { cause: error });
  }
}

function mapContactRow(row: typeof contactMessages.$inferSelect): ContactMessageItem {
  const status: ContactMessageStatus =
    row.status === "replied" || row.status === "archived" ? row.status : "new";
  return {
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    subject: row.subject,
    message: row.message,
    status,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function createContactMessage(input: {
  fullName: string;
  email: string;
  subject: string;
  message: string;
}): Promise<ContactMessageItem> {
  try {
    const inserted = await db
      .insert(contactMessages)
      .values({
        fullName: input.fullName,
        email: input.email.trim().toLowerCase(),
        subject: input.subject || "General Inquiry",
        message: input.message,
        status: "new",
      })
      .returning();
    return mapContactRow(inserted[0]);
  } catch (error) {
    console.error("Database createContactMessage failed:", error);
    throw new Error("Unable to save contact message.", { cause: error });
  }
}

export async function listContactMessages(): Promise<ContactMessageItem[]> {
  try {
    const rows = await db
      .select()
      .from(contactMessages)
      .orderBy(desc(contactMessages.createdAt));
    return rows.map(mapContactRow);
  } catch (error) {
    console.error("Database listContactMessages failed:", error);
    throw new Error("Unable to load contact messages.", { cause: error });
  }
}

export async function updateContactMessageStatus(
  id: number,
  status: ContactMessageStatus
): Promise<ContactMessageItem | null> {
  try {
    const updated = await db
      .update(contactMessages)
      .set({ status })
      .where(eq(contactMessages.id, id))
      .returning();
    return updated[0] ? mapContactRow(updated[0]) : null;
  } catch (error) {
    console.error("Database updateContactMessageStatus failed:", error);
    throw new Error("Unable to update inquiry status.", { cause: error });
  }
}

export async function deleteContactMessage(id: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(contactMessages)
      .where(eq(contactMessages.id, id))
      .returning({ id: contactMessages.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Database deleteContactMessage failed:", error);
    throw new Error("Unable to delete contact message.", { cause: error });
  }
}

export async function getAdminOverviewData(): Promise<AdminOverviewData> {
  try {
    const [subscribers, inquiries, teacherRows, allDownloads, allFavorites, allReviews, allResources] =
      await Promise.all([
        listNewsletterSubscribers(),
        listContactMessages(),
        db
          .select({
            uid: users.uid,
            name: users.name,
            email: users.email,
            school: users.school,
            createdAt: users.createdAt,
          })
          .from(users)
          .where(eq(users.role, "teacher"))
          .orderBy(desc(users.createdAt)),
        db.select({ userUid: teacherDownloads.userUid }).from(teacherDownloads),
        db.select({ userUid: teacherFavorites.userUid }).from(teacherFavorites),
        db.select({ userUid: resourceReviews.userUid }).from(resourceReviews),
        listResources(false),
      ]);

    const dlCounts = new Map<string, number>();
    for (const d of allDownloads) dlCounts.set(d.userUid, (dlCounts.get(d.userUid) || 0) + 1);
    const favCounts = new Map<string, number>();
    for (const f of allFavorites) favCounts.set(f.userUid, (favCounts.get(f.userUid) || 0) + 1);
    const revCounts = new Map<string, number>();
    for (const rv of allReviews) revCounts.set(rv.userUid, (revCounts.get(rv.userUid) || 0) + 1);

    const activeTeachers: ActiveTeacherSummary[] = teacherRows.map((t) => ({
      uid: t.uid,
      name: t.name,
      email: t.email,
      school: t.school || "Partner School",
      downloadsCount: dlCounts.get(t.uid) || 0,
      savedCount: favCounts.get(t.uid) || 0,
      reviewsCount: revCounts.get(t.uid) || 0,
      joinedAt: t.createdAt.toISOString(),
    }));

    const topResources = allResources
      .slice()
      .sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0))
      .slice(0, 8);

    const totalDownloads = allResources.reduce((acc, r) => acc + (r.downloadCount || 0), 0);

    return {
      subscribers,
      contactMessages: inquiries,
      activeTeachers,
      topResources,
      totals: {
        subscribersCount: subscribers.length,
        unreadInquiriesCount: inquiries.filter((m) => m.status === "new").length,
        totalInquiriesCount: inquiries.length,
        teachersCount: activeTeachers.length,
        totalDownloads,
        publishedResourcesCount: allResources.length,
      },
    };
  } catch (error) {
    console.error("Database getAdminOverviewData failed:", error);
    throw new Error("Unable to load admin overview analytics.", { cause: error });
  }
}

export async function getTeacherWorkspace(
  userUid: string
): Promise<Record<string, unknown> | null> {
  try {
    const rows = await db
      .select()
      .from(teacherWorkspaces)
      .where(eq(teacherWorkspaces.userUid, userUid))
      .limit(1);
    if (!rows[0] || !rows[0].workspaceData) return null;
    return {
      ...rows[0].workspaceData,
      updatedAt: rows[0].updatedAt.toISOString(),
    };
  } catch (error) {
    console.error("Database getTeacherWorkspace failed:", error);
    throw new Error("Unable to load teacher workspace.", { cause: error });
  }
}

export async function saveTeacherWorkspace(
  userUid: string,
  workspaceData: Record<string, unknown>
): Promise<Record<string, unknown>> {
  try {
    const now = new Date();
    await db
      .insert(teacherWorkspaces)
      .values({ userUid, workspaceData, updatedAt: now })
      .onConflictDoUpdate({
        target: teacherWorkspaces.userUid,
        set: { workspaceData, updatedAt: now },
      });
    return { ...workspaceData, updatedAt: now.toISOString() };
  } catch (error) {
    console.error("Database saveTeacherWorkspace failed:", error);
    throw new Error("Unable to save teacher workspace.", { cause: error });
  }
}


