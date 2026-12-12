import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import {
  getSupabaseConfig,
  getSupabaseServerClient,
  SUPABASE_STORAGE_BUCKET,
} from "../lib/supabaseServer.ts";
import type {
  AcademicTerm,
  AdminClassItem,
  JournalPost,
  ResourceItem,
  ResourceReview,
  UserRole,
} from "../types.ts";
import type { DbUser } from "./repository.ts";

export class SupabaseSchemaError extends Error {
  readonly code = "SUPABASE_SCHEMA_MISSING";
  constructor(message = "Supabase tables are not initialized yet. Run supabase/schema.sql in Supabase SQL Editor.") {
    super(message);
    this.name = "SupabaseSchemaError";
  }
}

function getClientOrThrow(): SupabaseClient {
  const client = getSupabaseServerClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }
  return client;
}

function isSchemaMissingError(error: PostgrestError | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST205" ||
    error.code === "PGRST202" ||
    error.code === "42P01" ||
    error.code === "42883" ||
    /could not find the table|could not find the function|schema cache/i.test(error.message || "")
  );
}

function throwSupabaseError(context: string, error: PostgrestError): never {
  if (isSchemaMissingError(error)) {
    throw new SupabaseSchemaError();
  }
  console.error(`Supabase ${context} failed:`, error.code, error.message);
  throw new Error(error.message || `Supabase ${context} failed.`);
}

interface SupabaseUserRow {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: string;
  school: string;
}

interface SupabaseClassRow {
  id: string;
  name: string;
  term: string;
  subjects: unknown;
  created_by_uid: string | null;
  created_at: string;
}

interface SupabaseResourceRow {
  id: string;
  title: string;
  description: string;
  subject: string;
  grade: string;
  curriculum: string;
  category: string;
  class_id: string | null;
  class_name: string | null;
  term: string | null;
  file_type: string;
  file_size: string;
  file_name: string | null;
  file_data_url: string | null;
  storage_path: string | null;
  front_page_image_url: string | null;
  front_page_subtitle: string | null;
  front_page_school: string | null;
  front_page_accent: string | null;
  page_count: number;
  rating: number;
  rating_count: number;
  download_count: number;
  status: string;
  uploaded_by_role: string;
  uploaded_by_uid: string | null;
  author_name: string;
  author_role: string;
  author_avatar: string;
  author_verified: boolean;
  thumbnail: string;
  tags: unknown;
  created_at: string;
}

function mapUserRow(row: SupabaseUserRow): DbUser {
  return {
    id: Number(row.id),
    uid: row.uid,
    email: row.email,
    name: row.name,
    role: row.role === "admin" ? "admin" : "teacher",
    school: row.school || "Partner School",
    passwordSalt: null,
    passwordHash: null,
  };
}

function mapClassRow(row: SupabaseClassRow): AdminClassItem {
  const validTerm: AcademicTerm =
    row.term === "Term 2" || row.term === "Term 3" ? row.term : "Term 1";
  return {
    id: row.id,
    name: row.name,
    term: validTerm,
    subjects: Array.isArray(row.subjects)
      ? row.subjects.filter((s): s is string => typeof s === "string")
      : [],
    createdAt: row.created_at,
  };
}

function mapResourceRow(row: SupabaseResourceRow): ResourceItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    subject: row.subject,
    grade: row.grade as ResourceItem["grade"],
    curriculum: row.curriculum as ResourceItem["curriculum"],
    category: row.category as ResourceItem["category"],
    classId: row.class_id || undefined,
    className: row.class_name || undefined,
    term: (row.term as AcademicTerm | null) || undefined,
    fileType: row.file_type as ResourceItem["fileType"],
    fileSize: row.file_size,
    fileName: row.file_name || undefined,
    fileDataUrl: row.file_data_url || undefined,
    storagePath: row.storage_path || undefined,
    frontPageImageUrl: row.front_page_image_url || undefined,
    frontPageSubtitle: row.front_page_subtitle || undefined,
    frontPageSchool: row.front_page_school || undefined,
    frontPageAccent: (row.front_page_accent as ResourceItem["frontPageAccent"]) || "blue",
    pageCount: row.page_count,
    rating: row.rating,
    ratingCount: row.rating_count,
    downloadCount: row.download_count,
    status: row.status as ResourceItem["status"],
    uploadedByRole: row.uploaded_by_role === "admin" ? "admin" : "teacher",
    author: {
      name: row.author_name,
      role: row.author_role,
      avatar: row.author_avatar,
      verified: row.author_verified,
    },
    thumbnail: row.thumbnail,
    tags: Array.isArray(row.tags)
      ? row.tags.filter((t): t is string => typeof t === "string")
      : [],
    createdAt: row.created_at,
  };
}

export async function checkSupabaseHealth(): Promise<{
  configured: boolean;
  reachable: boolean;
  tablesReady: boolean;
  storageReady: boolean;
  hasServiceRole: boolean;
  missingItems: string[];
}> {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    return {
      configured: false,
      reachable: false,
      tablesReady: false,
      storageReady: false,
      hasServiceRole: false,
      missingItems: [],
    };
  }

  const client = getClientOrThrow();
  const missingItems: string[] = [];
  let reachable = false;

  const tables = [
    "edusource_classes",
    "edusource_resources",
    "edusource_favorites",
    "edusource_downloads",
    "edusource_reviews",
    "edusource_newsletter_subscribers",
    "edusource_journal_posts",
  ] as const;

  for (const tbl of tables) {
    const { error } = await client.from(tbl).select("id").limit(1);
    if (!error) {
      reachable = true;
    } else if (isSchemaMissingError(error)) {
      reachable = true;
      missingItems.push(tbl);
    } else {
      missingItems.push(tbl);
    }
  }

  const { error: rpcError } = await client.rpc("edusource_has_any_admin_user");
  if (!rpcError) {
    reachable = true;
  } else if (isSchemaMissingError(rpcError)) {
    reachable = true;
    missingItems.push("edusource_users_rpc");
  } else {
    missingItems.push("edusource_users_rpc");
  }

  let storageReady = false;
  const { error: storageError } = await client.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .list("", { limit: 1 });
  if (!storageError) {
    storageReady = true;
    reachable = true;
  } else {
    missingItems.push(`storage:${SUPABASE_STORAGE_BUCKET}`);
  }

  return {
    configured: true,
    reachable,
    tablesReady: reachable && missingItems.filter((m) => !m.startsWith("storage:")).length === 0,
    storageReady,
    hasServiceRole: cfg.hasServiceRole,
    missingItems,
  };
}

export async function sbFindUserByEmail(email: string): Promise<DbUser | null> {
  const client = getClientOrThrow();
  const { data, error } = await client.rpc("edusource_get_user_profile_by_email", {
    p_email: email.trim().toLowerCase(),
  });
  if (error) throwSupabaseError("edusource_get_user_profile_by_email", error);
  const rows = (data as SupabaseUserRow[] | null) || [];
  return rows[0] ? mapUserRow(rows[0]) : null;
}

export async function sbFindUserByUid(uid: string): Promise<DbUser | null> {
  const client = getClientOrThrow();
  const { data, error } = await client.rpc("edusource_get_user_profile_by_uid", {
    p_uid: uid,
  });
  if (error) throwSupabaseError("edusource_get_user_profile_by_uid", error);
  const rows = (data as SupabaseUserRow[] | null) || [];
  return rows[0] ? mapUserRow(rows[0]) : null;
}

export async function sbHasAnyAdminUser(): Promise<boolean> {
  const client = getClientOrThrow();
  const { data, error } = await client.rpc("edusource_has_any_admin_user");
  if (error) throwSupabaseError("edusource_has_any_admin_user", error);
  return Boolean(data);
}

export async function sbRegisterTeacherWithPassword(input: {
  uid: string;
  email: string;
  name: string;
  school: string;
  password: string;
}): Promise<DbUser> {
  const client = getClientOrThrow();
  const { data, error } = await client.rpc("edusource_register_teacher_account", {
    p_uid: input.uid,
    p_email: input.email.trim().toLowerCase(),
    p_name: input.name.trim(),
    p_school: input.school.trim() || "Partner School",
    p_password: input.password,
  });
  if (error) throwSupabaseError("edusource_register_teacher_account", error);
  const rows = (data as SupabaseUserRow[] | null) || [];
  if (!rows[0]) throw new Error("Unable to create teacher account.");
  return mapUserRow(rows[0]);
}

export async function sbClaimInitialAdminWithPassword(input: {
  uid: string;
  email: string;
  name: string;
  password: string;
}): Promise<DbUser> {
  const client = getClientOrThrow();
  const { data, error } = await client.rpc("edusource_claim_initial_admin_account", {
    p_uid: input.uid,
    p_email: input.email.trim().toLowerCase(),
    p_name: input.name.trim() || "System Administrator",
    p_password: input.password,
  });
  if (error) throwSupabaseError("edusource_claim_initial_admin_account", error);
  const rows = (data as SupabaseUserRow[] | null) || [];
  if (!rows[0]) throw new Error("Unable to create administrator account.");
  return mapUserRow(rows[0]);
}

export async function sbVerifyUserLogin(email: string, password: string): Promise<DbUser | null> {
  const client = getClientOrThrow();
  const { data, error } = await client.rpc("edusource_verify_user_login", {
    p_email: email.trim().toLowerCase(),
    p_password: password,
  });
  if (error) throwSupabaseError("edusource_verify_user_login", error);
  const rows = (data as SupabaseUserRow[] | null) || [];
  return rows[0] ? mapUserRow(rows[0]) : null;
}

export async function sbUpsertGoogleUser(input: {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
}): Promise<DbUser> {
  const client = getClientOrThrow();
  if (input.uid === "env-admin") {
    return {
      id: 0,
      uid: "env-admin",
      email: input.email.trim().toLowerCase(),
      name: input.name.trim() || "System Administrator",
      role: "admin",
      school: "EduSource Administration",
      passwordSalt: null,
      passwordHash: null,
    };
  }

  const { data, error } = await client.rpc("edusource_sync_teacher_oauth_user", {
    p_uid: input.uid,
    p_email: input.email.trim().toLowerCase(),
    p_name: input.name.trim() || "Educator",
  });
  if (error) throwSupabaseError("edusource_sync_teacher_oauth_user", error);
  const rows = (data as SupabaseUserRow[] | null) || [];
  if (!rows[0]) throw new Error("Unable to synchronize account.");
  const mapped = mapUserRow(rows[0]);
  if (input.role === "admin") {
    return {
      ...mapped,
      role: "admin",
      school: "EduSource Administration",
    };
  }
  return mapped;
}

export async function sbListAllClasses(): Promise<AdminClassItem[]> {
  const client = getClientOrThrow();
  const { data, error } = await client.from("edusource_classes").select("*");
  if (error) throwSupabaseError("listAllClasses", error);
  return ((data as SupabaseClassRow[] | null) || []).map(mapClassRow);
}

export async function sbCreateClassRecord(input: {
  id: string;
  name: string;
  term: AcademicTerm;
  subjects: string[];
  createdByUid?: string;
  createdAt: string;
}): Promise<AdminClassItem> {
  const client = getClientOrThrow();
  const safeCreatedByUid =
    input.createdByUid && input.createdByUid !== "env-admin" ? input.createdByUid : null;

  const { data, error } = await client
    .from("edusource_classes")
    .insert({
      id: input.id,
      name: input.name.trim(),
      term: input.term,
      subjects: input.subjects,
      created_by_uid: safeCreatedByUid,
      created_at: input.createdAt,
    })
    .select("*")
    .single();
  if (error) throwSupabaseError("createClassRecord", error);
  return mapClassRow(data as SupabaseClassRow);
}

export async function sbUpdateClassTermRecord(
  classId: string,
  term: AcademicTerm
): Promise<AdminClassItem | null> {
  const client = getClientOrThrow();
  const { data, error } = await client
    .from("edusource_classes")
    .update({ term })
    .eq("id", classId)
    .select("*")
    .maybeSingle();
  if (error) throwSupabaseError("updateClassTermRecord", error);
  return data ? mapClassRow(data as SupabaseClassRow) : null;
}

export async function sbAddSubjectToClassRecord(
  classId: string,
  subjectName: string
): Promise<AdminClassItem | null> {
  const client = getClientOrThrow();
  const { data: existing, error: fetchError } = await client
    .from("edusource_classes")
    .select("*")
    .eq("id", classId)
    .maybeSingle();
  if (fetchError) throwSupabaseError("addSubjectToClassRecord.fetch", fetchError);
  if (!existing) return null;

  const row = existing as SupabaseClassRow;
  const currentSubjects = Array.isArray(row.subjects)
    ? row.subjects.filter((s): s is string => typeof s === "string")
    : [];
  const trimmed = subjectName.trim();
  if (!trimmed) return mapClassRow(row);
  if (currentSubjects.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
    return mapClassRow(row);
  }

  const { data: updated, error: updateError } = await client
    .from("edusource_classes")
    .update({ subjects: [...currentSubjects, trimmed] })
    .eq("id", classId)
    .select("*")
    .maybeSingle();
  if (updateError) throwSupabaseError("addSubjectToClassRecord.update", updateError);
  return updated ? mapClassRow(updated as SupabaseClassRow) : null;
}

export async function sbRemoveSubjectFromClassRecord(
  classId: string,
  subjectName: string
): Promise<AdminClassItem | null> {
  const client = getClientOrThrow();
  const { data: existing, error: fetchError } = await client
    .from("edusource_classes")
    .select("*")
    .eq("id", classId)
    .maybeSingle();
  if (fetchError) throwSupabaseError("removeSubjectFromClassRecord.fetch", fetchError);
  if (!existing) return null;

  const row = existing as SupabaseClassRow;
  const currentSubjects = Array.isArray(row.subjects)
    ? row.subjects.filter((s): s is string => typeof s === "string")
    : [];

  const { data: updated, error: updateError } = await client
    .from("edusource_classes")
    .update({ subjects: currentSubjects.filter((s) => s !== subjectName) })
    .eq("id", classId)
    .select("*")
    .maybeSingle();
  if (updateError) throwSupabaseError("removeSubjectFromClassRecord.update", updateError);
  return updated ? mapClassRow(updated as SupabaseClassRow) : null;
}

export async function sbDeleteClassRecord(classId: string): Promise<boolean> {
  const client = getClientOrThrow();
  const { data, error } = await client
    .from("edusource_classes")
    .delete()
    .eq("id", classId)
    .select("id");
  if (error) throwSupabaseError("deleteClassRecord", error);
  return Array.isArray(data) && data.length > 0;
}

export async function sbListResources(
  includePendingAndRejected: boolean
): Promise<ResourceItem[]> {
  const client = getClientOrThrow();
  const query = client.from("edusource_resources").select("*");
  const { data, error } = includePendingAndRejected
    ? await query
    : await query.eq("status", "published");
  if (error) throwSupabaseError("listResources", error);
  return ((data as SupabaseResourceRow[] | null) || []).map(mapResourceRow).reverse();
}

export async function sbGetResourceById(resourceId: string): Promise<ResourceItem | null> {
  const client = getClientOrThrow();
  const { data, error } = await client
    .from("edusource_resources")
    .select("*")
    .eq("id", resourceId)
    .maybeSingle();
  if (error) throwSupabaseError("getResourceById", error);
  return data ? mapResourceRow(data as SupabaseResourceRow) : null;
}

export async function sbCreateResourceRecord(
  item: ResourceItem,
  uploadedByUid?: string
): Promise<ResourceItem> {
  const client = getClientOrThrow();
  const safeUploadedByUid =
    uploadedByUid && uploadedByUid !== "env-admin" ? uploadedByUid : null;

  const { data, error } = await client
    .from("edusource_resources")
    .insert({
      id: item.id,
      title: item.title,
      description: item.description,
      subject: item.subject,
      grade: item.grade,
      curriculum: item.curriculum || "General",
      category: item.category,
      class_id: item.classId ?? null,
      class_name: item.className ?? null,
      term: item.term ?? null,
      file_type: item.fileType,
      file_size: item.fileSize,
      file_name: item.fileName ?? null,
      file_data_url: item.fileDataUrl ?? null,
      storage_path: item.storagePath ?? null,
      front_page_image_url: item.frontPageImageUrl ?? null,
      front_page_subtitle: item.frontPageSubtitle ?? null,
      front_page_school: item.frontPageSchool ?? null,
      front_page_accent: item.frontPageAccent ?? "blue",
      page_count: item.pageCount,
      rating: item.rating,
      rating_count: item.ratingCount,
      download_count: item.downloadCount,
      status: item.status ?? "pending",
      uploaded_by_role: item.uploadedByRole ?? "teacher",
      uploaded_by_uid: safeUploadedByUid,
      author_name: item.author.name,
      author_role: item.author.role,
      author_avatar: item.author.avatar,
      author_verified: item.author.verified,
      thumbnail: item.thumbnail,
      tags: item.tags ?? [],
      created_at: item.createdAt,
    })
    .select("*")
    .single();
  if (error) throwSupabaseError("createResourceRecord", error);
  return mapResourceRow(data as SupabaseResourceRow);
}

export async function sbApproveResourceRecord(resourceId: string): Promise<ResourceItem | null> {
  const client = getClientOrThrow();
  const { data: existing, error: fetchError } = await client
    .from("edusource_resources")
    .select("*")
    .eq("id", resourceId)
    .maybeSingle();
  if (fetchError) throwSupabaseError("approveResourceRecord.fetch", fetchError);
  if (!existing) return null;

  const row = existing as SupabaseResourceRow;
  const currentTags = Array.isArray(row.tags)
    ? row.tags.filter((t): t is string => typeof t === "string")
    : [];
  const nextTags = Array.from(
    new Set([...currentTags.filter((t) => t !== "Pending Admin Review"), "Official Admin"])
  );

  const { data: updated, error: updateError } = await client
    .from("edusource_resources")
    .update({
      status: "published",
      author_verified: true,
      tags: nextTags,
    })
    .eq("id", resourceId)
    .select("*")
    .maybeSingle();
  if (updateError) throwSupabaseError("approveResourceRecord.update", updateError);
  return updated ? mapResourceRow(updated as SupabaseResourceRow) : null;
}

export async function sbRejectResourceRecord(resourceId: string): Promise<ResourceItem | null> {
  const client = getClientOrThrow();
  const { data, error } = await client
    .from("edusource_resources")
    .update({ status: "rejected" })
    .eq("id", resourceId)
    .select("*")
    .maybeSingle();
  if (error) throwSupabaseError("rejectResourceRecord", error);
  return data ? mapResourceRow(data as SupabaseResourceRow) : null;
}

export async function sbIncrementResourceDownloadRecord(
  resourceId: string
): Promise<ResourceItem | null> {
  const client = getClientOrThrow();
  const { data, error } = await client.rpc("edusource_increment_resource_download", {
    p_resource_id: resourceId,
  });
  if (error) throwSupabaseError("incrementResourceDownloadRecord", error);
  const rows = (data as SupabaseResourceRow[] | null) || [];
  return rows[0] ? mapResourceRow(rows[0]) : null;
}

export function extractBucketPathFromUrl(urlOrPath?: string | null): string | null {
  if (!urlOrPath) return null;
  if (!urlOrPath.startsWith("http://") && !urlOrPath.startsWith("https://")) {
    return urlOrPath.includes("..") ? null : urlOrPath.replace(/^\/+/, "");
  }
  const marker = `/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/`;
  const idx = urlOrPath.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = decodeURIComponent(urlOrPath.slice(idx + marker.length).split("?")[0]);
  return rawPath.includes("..") ? null : rawPath.replace(/^\/+/, "");
}

export async function sbUploadToBucket(params: {
  folder: "resources" | "covers" | "journal";
  fileName: string;
  contentType: string;
  buffer: Buffer;
  userUid: string;
}): Promise<{ path: string; publicUrl: string }> {
  const client = getClientOrThrow();
  const baseName = params.fileName.split(/[/\\]/).pop() || "file";
  const safeFileName = baseName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "file";
  const safeUid = params.userUid.replace(/[^a-zA-Z0-9_-]/g, "") || "user";
  const storagePath = `${params.folder}/${safeUid}/${Date.now()}-${safeFileName}`;

  const { error } = await client.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .upload(storagePath, params.buffer, {
      contentType: params.contentType,
      upsert: false,
    });

  if (error) {
    const msg = error.message || "";
    if (/bucket not found|not found/i.test(msg)) {
      throw new SupabaseSchemaError(
        `Supabase Storage bucket '${SUPABASE_STORAGE_BUCKET}' is not initialized yet. Run supabase/schema.sql in Supabase SQL Editor.`
      );
    }
    throw new Error(msg || "Failed to upload file to Supabase Storage bucket.");
  }

  const { data: urlData } = client.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .getPublicUrl(storagePath);

  return {
    path: storagePath,
    publicUrl: urlData.publicUrl,
  };
}

export async function sbDownloadFromBucket(
  storagePath: string
): Promise<{ buffer: Buffer; contentType: string }> {
  if (!storagePath || storagePath.includes("..") || storagePath.startsWith("/")) {
    throw new Error("Invalid storage path.");
  }
  const client = getClientOrThrow();
  const { data, error } = await client.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .download(storagePath);

  if (error || !data) {
    const msg = error?.message || "";
    if (/bucket not found/i.test(msg)) {
      throw new SupabaseSchemaError(
        `Supabase Storage bucket '${SUPABASE_STORAGE_BUCKET}' is not initialized yet. Run supabase/schema.sql in Supabase SQL Editor.`
      );
    }
    throw new Error(msg || "Stored file could not be downloaded.");
  }

  const arrayBuffer = await data.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType: data.type || "application/octet-stream",
  };
}

export async function sbDeleteResourceRecord(resourceId: string): Promise<boolean> {
  const client = getClientOrThrow();
  const existing = await sbGetResourceById(resourceId);

  const { data, error } = await client
    .from("edusource_resources")
    .delete()
    .eq("id", resourceId)
    .select("id");
  if (error) throwSupabaseError("deleteResourceRecord", error);

  const deleted = Array.isArray(data) && data.length > 0;
  if (deleted && existing) {
    const pathsToDelete = [
      existing.storagePath || extractBucketPathFromUrl(existing.fileDataUrl),
      extractBucketPathFromUrl(existing.frontPageImageUrl),
    ].filter((p): p is string => Boolean(p));

    if (pathsToDelete.length > 0) {
      await client.storage.from(SUPABASE_STORAGE_BUCKET).remove(pathsToDelete).catch(() => {});
    }
  }
  return deleted;
}

export async function sbGetUserFavoritesList(userUid: string): Promise<string[]> {
  if (userUid === "env-admin") return [];
  const client = getClientOrThrow();
  const { data, error } = await client
    .from("edusource_favorites")
    .select("resource_id")
    .eq("user_uid", userUid);
  if (error) throwSupabaseError("getUserFavoritesList", error);
  return ((data as Array<{ resource_id: string }> | null) || []).map((r) => r.resource_id);
}

export async function sbToggleUserFavoriteRecord(
  userUid: string,
  resourceId: string
): Promise<string[]> {
  if (userUid === "env-admin") return [];
  const client = getClientOrThrow();
  const { data: existing, error: fetchError } = await client
    .from("edusource_favorites")
    .select("id")
    .eq("user_uid", userUid)
    .eq("resource_id", resourceId)
    .maybeSingle();
  if (fetchError) throwSupabaseError("toggleUserFavoriteRecord.fetch", fetchError);

  if (existing) {
    const { error: delError } = await client
      .from("edusource_favorites")
      .delete()
      .eq("id", (existing as { id: number }).id);
    if (delError) throwSupabaseError("toggleUserFavoriteRecord.delete", delError);
  } else {
    const { error: insError } = await client
      .from("edusource_favorites")
      .insert({ user_uid: userUid, resource_id: resourceId });
    if (insError) throwSupabaseError("toggleUserFavoriteRecord.insert", insError);
  }

  return await sbGetUserFavoritesList(userUid);
}

export async function sbGetUserDownloadHistoryList(userUid: string): Promise<string[]> {
  if (userUid === "env-admin") return [];
  const client = getClientOrThrow();
  const { data, error } = await client
    .from("edusource_downloads")
    .select("resource_id")
    .eq("user_uid", userUid)
    .order("downloaded_at", { ascending: false });
  if (error) throwSupabaseError("getUserDownloadHistoryList", error);
  return Array.from(
    new Set(((data as Array<{ resource_id: string }> | null) || []).map((r) => r.resource_id))
  );
}

export async function sbRecordUserDownloadRecord(
  userUid: string,
  resourceId: string
): Promise<void> {
  if (userUid === "env-admin") return;
  const client = getClientOrThrow();
  const { error } = await client
    .from("edusource_downloads")
    .insert({ user_uid: userUid, resource_id: resourceId });
  if (error) throwSupabaseError("recordUserDownloadRecord", error);
}

interface SupabaseReviewRow {
  id: number;
  resource_id: string;
  user_uid: string;
  user_name: string;
  user_role: string;
  rating: number;
  comment: string;
  created_at: string;
}

function mapReviewRow(row: SupabaseReviewRow): ResourceReview {
  return {
    id: Number(row.id),
    resourceId: row.resource_id,
    userUid: row.user_uid,
    userName: row.user_name,
    userRole: row.user_role === "admin" ? "admin" : "teacher",
    rating: Number(row.rating),
    comment: row.comment || "",
    createdAt: row.created_at,
  };
}

export async function sbListResourceReviews(resourceId: string): Promise<ResourceReview[]> {
  const client = getClientOrThrow();
  const { data, error } = await client
    .from("edusource_reviews")
    .select("*")
    .eq("resource_id", resourceId)
    .order("created_at", { ascending: false });
  if (error) throwSupabaseError("listResourceReviews", error);
  return ((data as SupabaseReviewRow[] | null) || []).map(mapReviewRow);
}

export async function sbSubmitResourceReview(input: {
  resourceId: string;
  userUid: string;
  userName: string;
  userRole: UserRole;
  rating: number;
  comment: string;
}): Promise<{ review: ResourceReview; resource: ResourceItem | null }> {
  const client = getClientOrThrow();
  const { data, error } = await client.rpc("edusource_submit_resource_review", {
    p_resource_id: input.resourceId,
    p_user_uid: input.userUid,
    p_user_name: input.userName,
    p_user_role: input.userRole,
    p_rating: input.rating,
    p_comment: input.comment,
  });
  if (error) throwSupabaseError("edusource_submit_resource_review", error);
  const rows = (data as SupabaseReviewRow[] | null) || [];
  if (!rows[0]) throw new Error("Failed to save review.");
  const resource = await sbGetResourceById(input.resourceId);
  return { review: mapReviewRow(rows[0]), resource };
}

export async function sbSubscribeNewsletter(email: string): Promise<void> {
  const client = getClientOrThrow();
  const normalized = email.trim().toLowerCase();
  const { error } = await client
    .from("edusource_newsletter_subscribers")
    .upsert({ email: normalized }, { onConflict: "email", ignoreDuplicates: true });
  if (error) throwSupabaseError("subscribeNewsletter", error);
}

interface SupabaseJournalPostRow {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  cover_image_url: string | null;
  video_url: string | null;
  gallery_images: unknown;
  author_name: string;
  author_role: string;
  read_time: string;
  status: string;
  view_count: number;
  created_by_uid: string | null;
  created_at: string;
}

function mapJournalPostRow(row: SupabaseJournalPostRow): JournalPost {
  return {
    id: row.id,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    category: row.category || "Classroom Tips",
    coverImageUrl: row.cover_image_url || undefined,
    videoUrl: row.video_url || undefined,
    galleryImages: Array.isArray(row.gallery_images)
      ? row.gallery_images.filter((u): u is string => typeof u === "string")
      : [],
    authorName: row.author_name,
    authorRole: row.author_role || "System Admin",
    readTime: row.read_time || "4 min read",
    status: row.status === "draft" ? "draft" : "published",
    viewCount: Number(row.view_count) || 0,
    createdAt: row.created_at,
  };
}

export async function sbListJournalPosts(includeDrafts: boolean): Promise<JournalPost[]> {
  const client = getClientOrThrow();
  const base = client
    .from("edusource_journal_posts")
    .select("*")
    .order("created_at", { ascending: false });
  const { data, error } = includeDrafts ? await base : await base.eq("status", "published");
  if (error) throwSupabaseError("listJournalPosts", error);
  return ((data as SupabaseJournalPostRow[] | null) || []).map(mapJournalPostRow);
}

export async function sbGetJournalPostById(postId: string): Promise<JournalPost | null> {
  const client = getClientOrThrow();
  const { data, error } = await client
    .from("edusource_journal_posts")
    .select("*")
    .eq("id", postId)
    .maybeSingle();
  if (error) throwSupabaseError("getJournalPostById", error);
  return data ? mapJournalPostRow(data as SupabaseJournalPostRow) : null;
}

export async function sbCreateJournalPost(
  post: JournalPost,
  createdByUid?: string
): Promise<JournalPost> {
  const client = getClientOrThrow();
  const safeCreatedByUid =
    createdByUid && createdByUid !== "env-admin" ? createdByUid : null;

  const { data, error } = await client
    .from("edusource_journal_posts")
    .insert({
      id: post.id,
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      category: post.category,
      cover_image_url: post.coverImageUrl ?? null,
      video_url: post.videoUrl ?? null,
      gallery_images: post.galleryImages ?? [],
      author_name: post.authorName,
      author_role: post.authorRole,
      read_time: post.readTime,
      status: post.status,
      view_count: post.viewCount ?? 0,
      created_by_uid: safeCreatedByUid,
      created_at: post.createdAt,
    })
    .select("*")
    .single();
  if (error) throwSupabaseError("createJournalPost", error);
  return mapJournalPostRow(data as SupabaseJournalPostRow);
}

export async function sbUpdateJournalPost(
  postId: string,
  updates: Partial<JournalPost>
): Promise<JournalPost | null> {
  const client = getClientOrThrow();
  const payload: Record<string, unknown> = {};
  if (typeof updates.title === "string") payload.title = updates.title;
  if (typeof updates.excerpt === "string") payload.excerpt = updates.excerpt;
  if (typeof updates.content === "string") payload.content = updates.content;
  if (typeof updates.category === "string") payload.category = updates.category;
  if (updates.coverImageUrl !== undefined) payload.cover_image_url = updates.coverImageUrl || null;
  if (updates.videoUrl !== undefined) payload.video_url = updates.videoUrl || null;
  if (Array.isArray(updates.galleryImages)) payload.gallery_images = updates.galleryImages;
  if (typeof updates.readTime === "string") payload.read_time = updates.readTime;
  if (updates.status === "published" || updates.status === "draft") payload.status = updates.status;

  const { data, error } = await client
    .from("edusource_journal_posts")
    .update(payload)
    .eq("id", postId)
    .select("*")
    .maybeSingle();
  if (error) throwSupabaseError("updateJournalPost", error);
  return data ? mapJournalPostRow(data as SupabaseJournalPostRow) : null;
}

export async function sbDeleteJournalPost(postId: string): Promise<boolean> {
  const client = getClientOrThrow();
  const existing = await sbGetJournalPostById(postId);

  const { data, error } = await client
    .from("edusource_journal_posts")
    .delete()
    .eq("id", postId)
    .select("id");
  if (error) throwSupabaseError("deleteJournalPost", error);

  const deleted = Array.isArray(data) && data.length > 0;
  if (deleted && existing) {
    const pathsToDelete = [
      extractBucketPathFromUrl(existing.coverImageUrl),
      extractBucketPathFromUrl(existing.videoUrl),
      ...existing.galleryImages.map((img) => extractBucketPathFromUrl(img)),
    ].filter((p): p is string => Boolean(p));

    if (pathsToDelete.length > 0) {
      await client.storage.from(SUPABASE_STORAGE_BUCKET).remove(pathsToDelete).catch(() => {});
    }
  }
  return deleted;
}

export async function sbIncrementJournalView(postId: string): Promise<JournalPost | null> {
  const client = getClientOrThrow();
  const { data, error } = await client.rpc("edusource_increment_journal_view", {
    p_post_id: postId,
  });
  if (error) throwSupabaseError("incrementJournalView", error);
  const rows = (data as SupabaseJournalPostRow[] | null) || [];
  return rows[0] ? mapJournalPostRow(rows[0]) : null;
}

