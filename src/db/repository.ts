import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  adminClasses,
  resources,
  teacherDownloads,
  teacherFavorites,
  users,
} from "../db/schema.ts";
import type { AcademicTerm, AdminClassItem, ResourceItem, UserRole } from "../types.ts";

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
        curriculum: item.curriculum,
        category: item.category,
        classId: item.classId ?? null,
        className: item.className ?? null,
        term: item.term ?? null,
        fileType: item.fileType,
        fileSize: item.fileSize,
        fileName: item.fileName ?? null,
        fileDataUrl: item.fileDataUrl ?? null,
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
