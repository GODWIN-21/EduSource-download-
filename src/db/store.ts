import crypto from "crypto";
import { getSupabaseConfig } from "../lib/supabaseServer.ts";
import {
  addSubjectToClassRecord as pgAddSubjectToClassRecord,
  approveResourceRecord as pgApproveResourceRecord,
  createClassRecord as pgCreateClassRecord,
  createJournalPost as pgCreateJournalPost,
  createResourceRecord as pgCreateResourceRecord,
  createUserRecord as pgCreateUserRecord,
  deleteClassRecord as pgDeleteClassRecord,
  deleteJournalPost as pgDeleteJournalPost,
  deleteResourceRecord as pgDeleteResourceRecord,
  findUserByEmail as pgFindUserByEmail,
  findUserByUid as pgFindUserByUid,
  getJournalPostById as pgGetJournalPostById,
  getResourceById as pgGetResourceById,
  getUserDownloadHistoryList as pgGetUserDownloadHistoryList,
  getUserFavoritesList as pgGetUserFavoritesList,
  hasAnyAdminUser as pgHasAnyAdminUser,
  incrementJournalView as pgIncrementJournalView,
  incrementResourceDownloadRecord as pgIncrementResourceDownloadRecord,
  listAllClasses as pgListAllClasses,
  listJournalPosts as pgListJournalPosts,
  listResourceReviews as pgListResourceReviews,
  listResources as pgListResources,
  recordUserDownloadRecord as pgRecordUserDownloadRecord,
  rejectResourceRecord as pgRejectResourceRecord,
  removeSubjectFromClassRecord as pgRemoveSubjectFromClassRecord,
  submitResourceReview as pgSubmitResourceReview,
  subscribeNewsletter as pgSubscribeNewsletter,
  toggleUserFavoriteRecord as pgToggleUserFavoriteRecord,
  updateClassTermRecord as pgUpdateClassTermRecord,
  updateJournalPost as pgUpdateJournalPost,
  upsertGoogleUser as pgUpsertGoogleUser,
  type DbUser,
} from "./repository.ts";
import {
  checkSupabaseHealth,
  extractBucketPathFromUrl,
  sbAddSubjectToClassRecord,
  sbApproveResourceRecord,
  sbClaimInitialAdminWithPassword,
  sbCreateClassRecord,
  sbCreateJournalPost,
  sbCreateResourceRecord,
  sbDeleteClassRecord,
  sbDeleteJournalPost,
  sbDeleteResourceRecord,
  sbDownloadFromBucket,
  sbFindUserByEmail,
  sbFindUserByUid,
  sbGetJournalPostById,
  sbGetResourceById,
  sbGetUserDownloadHistoryList,
  sbGetUserFavoritesList,
  sbHasAnyAdminUser,
  sbIncrementJournalView,
  sbIncrementResourceDownloadRecord,
  sbListAllClasses,
  sbListJournalPosts,
  sbListResourceReviews,
  sbListResources,
  sbRecordUserDownloadRecord,
  sbRegisterTeacherWithPassword,
  sbRejectResourceRecord,
  sbRemoveSubjectFromClassRecord,
  sbSubmitResourceReview,
  sbSubscribeNewsletter,
  sbToggleUserFavoriteRecord,
  sbUpdateClassTermRecord,
  sbUpdateJournalPost,
  sbUploadToBucket,
  sbUpsertGoogleUser,
  sbVerifyUserLogin,
  SupabaseSchemaError,
} from "./supabaseRepository.ts";
import type {
  AcademicTerm,
  AdminClassItem,
  JournalPost,
  ResourceItem,
  ResourceReview,
  UserRole,
} from "../types.ts";

export { SupabaseSchemaError };
export type { DbUser };

export function isSupabaseActive(): boolean {
  return getSupabaseConfig().configured;
}

export function hashPasswordWithScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

export function verifyScryptPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export async function getDatabaseHealth() {
  if (isSupabaseActive()) {
    const sb = await checkSupabaseHealth();
    return {
      database: "supabase",
      ...sb,
    };
  }
  return {
    database: "postgresql",
    configured: false,
    reachable: true,
    tablesReady: true,
    storageReady: false,
    hasServiceRole: false,
    missingItems: [],
  };
}

export async function findUserByEmail(email: string): Promise<DbUser | null> {
  return isSupabaseActive() ? sbFindUserByEmail(email) : pgFindUserByEmail(email);
}

export async function findUserByUid(uid: string): Promise<DbUser | null> {
  return isSupabaseActive() ? sbFindUserByUid(uid) : pgFindUserByUid(uid);
}

export async function hasAnyAdminUser(): Promise<boolean> {
  return isSupabaseActive() ? sbHasAnyAdminUser() : pgHasAnyAdminUser();
}

export async function registerTeacherWithPassword(input: {
  uid: string;
  email: string;
  name: string;
  school: string;
  password: string;
}): Promise<DbUser> {
  if (isSupabaseActive()) {
    return sbRegisterTeacherWithPassword(input);
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPasswordWithScrypt(input.password, salt);
  return pgCreateUserRecord({
    uid: input.uid,
    email: input.email,
    name: input.name,
    role: "teacher",
    school: input.school,
    passwordSalt: salt,
    passwordHash,
  });
}

export async function claimInitialAdminWithPassword(input: {
  uid: string;
  email: string;
  name: string;
  password: string;
}): Promise<DbUser> {
  if (isSupabaseActive()) {
    return sbClaimInitialAdminWithPassword(input);
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPasswordWithScrypt(input.password, salt);
  return pgCreateUserRecord({
    uid: input.uid,
    email: input.email,
    name: input.name,
    role: "admin",
    school: "EduSource Administration",
    passwordSalt: salt,
    passwordHash,
  });
}

export async function verifyUserCredentials(
  email: string,
  password: string
): Promise<DbUser | null> {
  if (isSupabaseActive()) {
    return sbVerifyUserLogin(email, password);
  }
  const dbUser = await pgFindUserByEmail(email);
  if (dbUser && dbUser.passwordSalt && dbUser.passwordHash) {
    if (verifyScryptPassword(password, dbUser.passwordSalt, dbUser.passwordHash)) {
      return dbUser;
    }
  }
  return null;
}

export async function upsertGoogleUser(input: {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
}): Promise<DbUser> {
  return isSupabaseActive() ? sbUpsertGoogleUser(input) : pgUpsertGoogleUser(input);
}

export async function listAllClasses(): Promise<AdminClassItem[]> {
  return isSupabaseActive() ? sbListAllClasses() : pgListAllClasses();
}

export async function createClassRecord(input: {
  id: string;
  name: string;
  term: AcademicTerm;
  subjects: string[];
  createdByUid?: string;
  createdAt: string;
}): Promise<AdminClassItem> {
  return isSupabaseActive() ? sbCreateClassRecord(input) : pgCreateClassRecord(input);
}

export async function updateClassTermRecord(
  classId: string,
  term: AcademicTerm
): Promise<AdminClassItem | null> {
  return isSupabaseActive()
    ? sbUpdateClassTermRecord(classId, term)
    : pgUpdateClassTermRecord(classId, term);
}

export async function addSubjectToClassRecord(
  classId: string,
  subjectName: string
): Promise<AdminClassItem | null> {
  return isSupabaseActive()
    ? sbAddSubjectToClassRecord(classId, subjectName)
    : pgAddSubjectToClassRecord(classId, subjectName);
}

export async function removeSubjectFromClassRecord(
  classId: string,
  subjectName: string
): Promise<AdminClassItem | null> {
  return isSupabaseActive()
    ? sbRemoveSubjectFromClassRecord(classId, subjectName)
    : pgRemoveSubjectFromClassRecord(classId, subjectName);
}

export async function deleteClassRecord(classId: string): Promise<boolean> {
  return isSupabaseActive() ? sbDeleteClassRecord(classId) : pgDeleteClassRecord(classId);
}

export async function listResources(includePendingAndRejected: boolean): Promise<ResourceItem[]> {
  return isSupabaseActive()
    ? sbListResources(includePendingAndRejected)
    : pgListResources(includePendingAndRejected);
}

export async function getResourceById(resourceId: string): Promise<ResourceItem | null> {
  return isSupabaseActive() ? sbGetResourceById(resourceId) : pgGetResourceById(resourceId);
}

export { extractBucketPathFromUrl, sbUploadToBucket, sbDownloadFromBucket };

export async function createResourceRecord(
  item: ResourceItem,
  uploadedByUid?: string
): Promise<ResourceItem> {
  return isSupabaseActive()
    ? sbCreateResourceRecord(item, uploadedByUid)
    : pgCreateResourceRecord(item, uploadedByUid);
}

export async function approveResourceRecord(resourceId: string): Promise<ResourceItem | null> {
  return isSupabaseActive()
    ? sbApproveResourceRecord(resourceId)
    : pgApproveResourceRecord(resourceId);
}

export async function rejectResourceRecord(resourceId: string): Promise<ResourceItem | null> {
  return isSupabaseActive()
    ? sbRejectResourceRecord(resourceId)
    : pgRejectResourceRecord(resourceId);
}

export async function incrementResourceDownloadRecord(
  resourceId: string
): Promise<ResourceItem | null> {
  return isSupabaseActive()
    ? sbIncrementResourceDownloadRecord(resourceId)
    : pgIncrementResourceDownloadRecord(resourceId);
}

export async function deleteResourceRecord(resourceId: string): Promise<boolean> {
  return isSupabaseActive()
    ? sbDeleteResourceRecord(resourceId)
    : pgDeleteResourceRecord(resourceId);
}

export async function getUserFavoritesList(userUid: string): Promise<string[]> {
  return isSupabaseActive() ? sbGetUserFavoritesList(userUid) : pgGetUserFavoritesList(userUid);
}

export async function toggleUserFavoriteRecord(
  userUid: string,
  resourceId: string
): Promise<string[]> {
  return isSupabaseActive()
    ? sbToggleUserFavoriteRecord(userUid, resourceId)
    : pgToggleUserFavoriteRecord(userUid, resourceId);
}

export async function getUserDownloadHistoryList(userUid: string): Promise<string[]> {
  return isSupabaseActive()
    ? sbGetUserDownloadHistoryList(userUid)
    : pgGetUserDownloadHistoryList(userUid);
}

export async function recordUserDownloadRecord(
  userUid: string,
  resourceId: string
): Promise<void> {
  return isSupabaseActive()
    ? sbRecordUserDownloadRecord(userUid, resourceId)
    : pgRecordUserDownloadRecord(userUid, resourceId);
}

export async function listResourceReviews(resourceId: string): Promise<ResourceReview[]> {
  return isSupabaseActive()
    ? sbListResourceReviews(resourceId)
    : pgListResourceReviews(resourceId);
}

export async function submitResourceReview(input: {
  resourceId: string;
  userUid: string;
  userName: string;
  userRole: UserRole;
  rating: number;
  comment: string;
}): Promise<{ review: ResourceReview; resource: ResourceItem | null }> {
  return isSupabaseActive()
    ? sbSubmitResourceReview(input)
    : pgSubmitResourceReview(input);
}

export async function subscribeNewsletter(email: string): Promise<void> {
  return isSupabaseActive() ? sbSubscribeNewsletter(email) : pgSubscribeNewsletter(email);
}

export async function listJournalPosts(includeDrafts: boolean): Promise<JournalPost[]> {
  return isSupabaseActive()
    ? sbListJournalPosts(includeDrafts)
    : pgListJournalPosts(includeDrafts);
}

export async function getJournalPostById(postId: string): Promise<JournalPost | null> {
  return isSupabaseActive() ? sbGetJournalPostById(postId) : pgGetJournalPostById(postId);
}

export async function createJournalPost(
  post: JournalPost,
  createdByUid?: string
): Promise<JournalPost> {
  return isSupabaseActive()
    ? sbCreateJournalPost(post, createdByUid)
    : pgCreateJournalPost(post, createdByUid);
}

export async function updateJournalPost(
  postId: string,
  updates: Partial<JournalPost>
): Promise<JournalPost | null> {
  return isSupabaseActive()
    ? sbUpdateJournalPost(postId, updates)
    : pgUpdateJournalPost(postId, updates);
}

export async function deleteJournalPost(postId: string): Promise<boolean> {
  return isSupabaseActive() ? sbDeleteJournalPost(postId) : pgDeleteJournalPost(postId);
}

export async function incrementJournalView(postId: string): Promise<JournalPost | null> {
  return isSupabaseActive() ? sbIncrementJournalView(postId) : pgIncrementJournalView(postId);
}

