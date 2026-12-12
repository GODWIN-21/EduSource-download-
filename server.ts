import express from "express";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import {
  addSubjectToClassRecord,
  approveResourceRecord,
  claimInitialAdminWithPassword,
  createClassRecord,
  createResourceRecord,
  deleteClassRecord,
  deleteResourceRecord,
  extractBucketPathFromUrl,
  findUserByEmail,
  findUserByUid,
  getDatabaseHealth,
  getResourceById,
  getUserDownloadHistoryList,
  getUserFavoritesList,
  hasAnyAdminUser,
  incrementResourceDownloadRecord,
  isSupabaseActive,
  listAllClasses,
  listResources,
  recordUserDownloadRecord,
  registerTeacherWithPassword,
  rejectResourceRecord,
  removeSubjectFromClassRecord,
  sbDownloadFromBucket,
  sbUploadToBucket,
  SupabaseSchemaError,
  toggleUserFavoriteRecord,
  updateClassTermRecord,
  upsertGoogleUser,
  verifyUserCredentials,
} from "./src/db/store.ts";
import { createEphemeralSupabaseAuthClient } from "./src/lib/supabaseServer.ts";
import {
  AuthRequest,
  isEnvAdminConfigured,
  requireAdmin,
  requireAuth,
  resolveBearerUser,
  signSessionToken,
  timingSafeStringMatch,
} from "./src/middleware/auth.ts";
import type { AcademicTerm, ResourceItem } from "./src/types.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "25mb" }));

  // Initialize Gemini AI SDK if API key exists (used only by explicit AI endpoint if called)
  let ai: GoogleGenAI | null = null;
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }

  // Health check
  app.get("/api/health", async (req, res) => {
    try {
      const dbHealth = await getDatabaseHealth();
      res.json({
        status: "ok",
        database: dbHealth.database,
        authProvider: isSupabaseActive() ? "supabase" : "local",
        supabaseConfigured: dbHealth.configured,
        supabaseReachable: dbHealth.reachable,
        supabaseTablesReady: dbHealth.tablesReady,
        supabaseStorageReady: dbHealth.storageReady,
        missingItems: dbHealth.missingItems,
        aiConfigured: Boolean(ai),
      });
    } catch (error: any) {
      res.status(500).json({
        status: "error",
        error: error?.message || "Health check failed.",
      });
    }
  });

  // Check whether Admin credentials are configured (env secret or database claimed admin)
  app.get("/api/auth/admin-status", async (req, res) => {
    try {
      const envConfigured = isEnvAdminConfigured();
      const dbHasAdmin = envConfigured ? true : await hasAnyAdminUser();
      const needsSetup = !envConfigured && !dbHasAdmin;
      res.json({
        needsSetup,
        envConfigured,
        supabaseSetupRequired: false,
        requiresEmailMatch: Boolean(
          (envConfigured && process.env.ADMIN_EMAIL && process.env.ADMIN_EMAIL.trim().length > 0) ||
            (!envConfigured && dbHasAdmin)
        ),
      });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        const envConfigured = isEnvAdminConfigured();
        return res.json({
          needsSetup: !envConfigured,
          envConfigured,
          requiresEmailMatch: false,
          supabaseSetupRequired: true,
        });
      }
      console.error("Admin status error:", error);
      res.status(500).json({ error: error.message || "Unable to verify administrator status." });
    }
  });

  // One-time bootstrap route when ADMIN_PASSCODE is not set in environment secrets
  app.post("/api/auth/admin-setup", async (req, res) => {
    try {
      const envConfigured = isEnvAdminConfigured();
      const dbHasAdmin = await hasAnyAdminUser();
      if (envConfigured || dbHasAdmin) {
        return res.status(403).json({
          success: false,
          error: "Admin login has already been configured. Please sign in with your Admin credentials.",
        });
      }

      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      const name =
        typeof req.body?.name === "string" && req.body.name.trim()
          ? req.body.name.trim()
          : "System Administrator";

      if (!email || !email.includes("@")) {
        return res.status(400).json({ success: false, error: "Please provide a valid Admin email address." });
      }
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          error: "Admin password must be at least 6 characters long.",
        });
      }

      const existing = await findUserByEmail(email);
      if (existing) {
        return res.status(409).json({
          success: false,
          error: "This email is already registered as a Teacher account. Please use a separate Admin email.",
        });
      }

      let targetUid = `admin-${crypto.randomUUID()}`;
      let supabaseAccessToken: string | undefined;
      let supabaseRefreshToken: string | undefined;

      if (isSupabaseActive()) {
        const sbAuth = createEphemeralSupabaseAuthClient();
        if (sbAuth) {
          const { data: signUpData, error: signUpError } = await sbAuth.auth.signUp({
            email,
            password,
            options: {
              data: {
                name,
                school: "EduSource Administration",
                role: "admin",
              },
            },
          });

          if (!signUpError && signUpData.user) {
            targetUid = signUpData.user.id;
            supabaseAccessToken = signUpData.session?.access_token;
            supabaseRefreshToken = signUpData.session?.refresh_token;
          } else if (signUpError && /already registered|already exists/i.test(signUpError.message)) {
            const { data: signInData, error: signInError } = await sbAuth.auth.signInWithPassword({
              email,
              password,
            });
            if (signInError || !signInData.user) {
              return res.status(409).json({
                success: false,
                error: "This email already exists in Supabase Auth with a different password.",
              });
            }
            targetUid = signInData.user.id;
            supabaseAccessToken = signInData.session?.access_token;
            supabaseRefreshToken = signInData.session?.refresh_token;
          } else if (signUpError) {
            return res.status(400).json({
              success: false,
              error: signUpError.message || "Could not create Supabase Auth admin account.",
            });
          }
        }
      }

      const created = await claimInitialAdminWithPassword({
        uid: targetUid,
        email,
        name,
        password,
      });

      const token =
        supabaseAccessToken ||
        signSessionToken({
          uid: created.uid,
          email: created.email,
          name: created.name,
          role: "admin",
          school: created.school,
        });

      return res.json({
        success: true,
        role: "admin",
        authProvider: supabaseAccessToken ? "supabase" : "local",
        token,
        refreshToken: supabaseRefreshToken,
        user: {
          uid: created.uid,
          email: created.email,
          name: created.name,
          role: "admin",
          school: created.school,
        },
      });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({
          success: false,
          supabaseSetupRequired: true,
          error: error.message,
        });
      }
      console.error("Admin setup error:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "Failed to save Admin login credentials.",
      });
    }
  });

  // Teacher registration route (Supabase Auth + edusource_users)
  app.post("/api/auth/teacher-register", async (req, res) => {
    try {
      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
      const school =
        typeof req.body?.school === "string" && req.body.school.trim()
          ? req.body.school.trim()
          : "Partner School";

      if (!email || !email.includes("@")) {
        return res.status(400).json({ success: false, error: "Please enter a valid email address." });
      }
      if (!name) {
        return res.status(400).json({ success: false, error: "Full name is required." });
      }
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          error: "Password must be at least 6 characters long.",
        });
      }

      const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      if (configuredAdminEmail && timingSafeStringMatch(email, configuredAdminEmail)) {
        return res.status(409).json({
          success: false,
          error: "This email is reserved for Administration. Please use another email.",
        });
      }

      const existing = await findUserByEmail(email);
      if (existing) {
        return res.status(409).json({
          success: false,
          error: "An account with this email already exists. Please sign in instead.",
        });
      }

      let targetUid = `teacher-${crypto.randomUUID()}`;
      let supabaseAccessToken: string | undefined;
      let supabaseRefreshToken: string | undefined;

      if (isSupabaseActive()) {
        const sbAuth = createEphemeralSupabaseAuthClient();
        if (sbAuth) {
          const { data: signUpData, error: signUpError } = await sbAuth.auth.signUp({
            email,
            password,
            options: {
              data: {
                name,
                school,
                role: "teacher",
              },
            },
          });

          if (signUpError) {
            if (/already registered|already exists/i.test(signUpError.message)) {
              return res.status(409).json({
                success: false,
                error: "An account with this email already exists. Please sign in instead.",
              });
            }
            return res.status(400).json({
              success: false,
              error: signUpError.message || "Failed to register teacher account.",
            });
          }

          if (signUpData.user) {
            targetUid = signUpData.user.id;
            supabaseAccessToken = signUpData.session?.access_token;
            supabaseRefreshToken = signUpData.session?.refresh_token;
          }
        }
      }

      const created = await registerTeacherWithPassword({
        uid: targetUid,
        email,
        name,
        school,
        password,
      });

      const token =
        supabaseAccessToken ||
        signSessionToken({
          uid: created.uid,
          email: created.email,
          name: created.name,
          role: "teacher",
          school: created.school,
        });

      return res.json({
        success: true,
        role: "teacher",
        authProvider: supabaseAccessToken ? "supabase" : "local",
        token,
        refreshToken: supabaseRefreshToken,
        user: {
          uid: created.uid,
          email: created.email,
          name: created.name,
          school: created.school,
          role: "teacher",
        },
      });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({
          success: false,
          supabaseSetupRequired: true,
          error: error.message,
        });
      }
      console.error("Teacher registration error:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "Failed to register teacher account.",
      });
    }
  });

  // Unified credential login: determines Admin vs Teacher strictly from PostgreSQL / env credentials
  app.post("/api/auth/login", async (req, res) => {
    try {
      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const password = typeof req.body?.password === "string" ? req.body.password : "";

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: "Both email and password are required.",
        });
      }

      const envConfigured = isEnvAdminConfigured();

      // 1. Check env-configured Admin credentials first (if configured)
      if (envConfigured) {
        const configuredPasscode = process.env.ADMIN_PASSCODE!.trim();
        const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

        if (configuredEmail) {
          if (timingSafeStringMatch(email, configuredEmail)) {
            if (timingSafeStringMatch(password, configuredPasscode)) {
              const adminUser = await upsertGoogleUser({
                uid: "env-admin",
                email,
                name: "System Administrator",
                role: "admin",
              });
              const token = signSessionToken({
                uid: adminUser.uid,
                email: adminUser.email,
                name: adminUser.name,
                role: "admin",
                school: adminUser.school,
              });
              return res.json({
                success: true,
                role: "admin",
                token,
                user: {
                  uid: adminUser.uid,
                  email: adminUser.email,
                  name: adminUser.name,
                  role: "admin",
                  school: adminUser.school,
                },
              });
            }
            return res.status(401).json({
              success: false,
              error: "Invalid email or password.",
            });
          }
        } else {
          const existingTeacher = await findUserByEmail(email);
          if (!existingTeacher && email.includes("@") && timingSafeStringMatch(password, configuredPasscode)) {
            const adminUser = await upsertGoogleUser({
              uid: "env-admin",
              email,
              name: "System Administrator",
              role: "admin",
            });
            const token = signSessionToken({
              uid: adminUser.uid,
              email: adminUser.email,
              name: adminUser.name,
              role: "admin",
              school: adminUser.school,
            });
            return res.json({
              success: true,
              role: "admin",
              token,
              user: {
                uid: adminUser.uid,
                email: adminUser.email,
                name: adminUser.name,
                role: "admin",
                school: adminUser.school,
              },
            });
          }
        }
      }

      // 2. Authenticate via Supabase Auth when active
      if (isSupabaseActive()) {
        const sbAuth = createEphemeralSupabaseAuthClient();
        if (sbAuth) {
          const { data: sbLogin, error: sbError } = await sbAuth.auth.signInWithPassword({
            email,
            password,
          });

          if (!sbError && sbLogin.user && sbLogin.session) {
            const existingProfile =
              (await findUserByUid(sbLogin.user.id)) || (await findUserByEmail(email));

            const metaName =
              typeof sbLogin.user.user_metadata?.name === "string" &&
              sbLogin.user.user_metadata.name.trim()
                ? sbLogin.user.user_metadata.name.trim()
                : email.split("@")[0] || "Educator";

            const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
            const isEnvAdminEmail = Boolean(
              configuredAdminEmail && timingSafeStringMatch(email, configuredAdminEmail)
            );

            const profile =
              existingProfile ||
              (await upsertGoogleUser({
                uid: sbLogin.user.id,
                email,
                name: metaName,
                role: isEnvAdminEmail ? "admin" : "teacher",
              }));

            const resolvedRole = isEnvAdminEmail ? "admin" : profile.role;

            return res.json({
              success: true,
              role: resolvedRole,
              authProvider: "supabase",
              token: sbLogin.session.access_token,
              refreshToken: sbLogin.session.refresh_token,
              user: {
                uid: profile.uid,
                email: profile.email,
                name: profile.name,
                school: profile.school,
                role: resolvedRole,
              },
            });
          }
        }
      }

      // 3. Fallback check against database users table
      const verifiedUser = await verifyUserCredentials(email, password);
      if (verifiedUser) {
        const token = signSessionToken({
          uid: verifiedUser.uid,
          email: verifiedUser.email,
          name: verifiedUser.name,
          role: verifiedUser.role,
          school: verifiedUser.school,
        });
        return res.json({
          success: true,
          role: verifiedUser.role,
          authProvider: "local",
          token,
          user: {
            uid: verifiedUser.uid,
            email: verifiedUser.email,
            name: verifiedUser.name,
            school: verifiedUser.school,
            role: verifiedUser.role,
          },
        });
      }

      const dbHasAdmin = envConfigured ? true : await hasAnyAdminUser();
      const needsSetup = !envConfigured && !dbHasAdmin;
      return res.status(401).json({
        success: false,
        needsSetup,
        error: needsSetup
          ? "No matching account found. Register a Teacher account below or configure Admin Login."
          : "Invalid email or password.",
      });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({
          success: false,
          supabaseSetupRequired: true,
          error: error.message,
        });
      }
      console.error("Login error:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "Authentication failed.",
      });
    }
  });

  // Google Sign-In session endpoint (verifies Firebase ID token and syncs to PostgreSQL users)
  app.post("/api/auth/google", requireAuth, (req: AuthRequest, res) => {
    const authUser = req.authUser!;
    return res.json({
      success: true,
      role: authUser.role,
      user: {
        uid: authUser.uid,
        email: authUser.email,
        name: authUser.name,
        school: authUser.school,
        role: authUser.role,
      },
    });
  });

  // Verify Bearer token for active session check (Admin or Teacher)
  app.get("/api/auth/verify", requireAuth, (req: AuthRequest, res) => {
    return res.json({ valid: true, user: req.authUser });
  });

  // Verify Bearer token specifically for Admin session check
  app.get("/api/auth/admin-verify", requireAuth, requireAdmin, (req: AuthRequest, res) => {
    return res.json({ valid: true, user: req.authUser });
  });

  // --- CLASSES API (PostgreSQL) ---

  app.get("/api/classes", async (req, res) => {
    try {
      const classes = await listAllClasses();
      res.json({ classes });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.json({ classes: [], supabaseSetupRequired: true });
      }
      res.status(500).json({ error: error.message || "Failed to load classes." });
    }
  });

  app.post("/api/classes", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
      const rawTerm = req.body?.term;
      const term: AcademicTerm =
        rawTerm === "Term 2" || rawTerm === "Term 3" ? rawTerm : "Term 1";
      const subjects: string[] = Array.isArray(req.body?.subjects)
        ? Array.from(
            new Set(
              req.body.subjects
                .filter((s: unknown): s is string => typeof s === "string")
                .map((s: string) => s.trim())
                .filter(Boolean)
            )
          )
        : [];

      if (!name) {
        return res.status(400).json({ error: "Class name is required." });
      }

      const created = await createClassRecord({
        id: `class-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        term,
        subjects,
        createdByUid: req.authUser?.uid,
        createdAt: new Date().toISOString().split("T")[0],
      });

      res.status(201).json({ classItem: created });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
      }
      res.status(500).json({ error: error.message || "Failed to create class." });
    }
  });

  app.patch("/api/classes/:id/term", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const term: AcademicTerm =
        req.body?.term === "Term 2" || req.body?.term === "Term 3" ? req.body.term : "Term 1";
      const updated = await updateClassTermRecord(req.params.id, term);
      if (!updated) {
        return res.status(404).json({ error: "Class not found." });
      }
      res.json({ classItem: updated });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
      }
      res.status(500).json({ error: error.message || "Failed to update class term." });
    }
  });

  app.post("/api/classes/:id/subjects", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const subjectName =
        typeof req.body?.subjectName === "string" ? req.body.subjectName.trim() : "";
      if (!subjectName) {
        return res.status(400).json({ error: "Subject name is required." });
      }
      const updated = await addSubjectToClassRecord(req.params.id, subjectName);
      if (!updated) {
        return res.status(404).json({ error: "Class not found." });
      }
      res.json({ classItem: updated });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
      }
      res.status(500).json({ error: error.message || "Failed to add subject to class." });
    }
  });

  app.delete(
    "/api/classes/:id/subjects/:subjectName",
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const subjectName = decodeURIComponent(req.params.subjectName);
        const updated = await removeSubjectFromClassRecord(req.params.id, subjectName);
        if (!updated) {
          return res.status(404).json({ error: "Class not found." });
        }
        res.json({ classItem: updated });
      } catch (error: any) {
        if (error instanceof SupabaseSchemaError) {
          return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
        }
        res.status(500).json({ error: error.message || "Failed to remove subject from class." });
      }
    }
  );

  app.delete("/api/classes/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const deleted = await deleteClassRecord(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Class not found." });
      }
      res.json({ success: true });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
      }
      res.status(500).json({ error: error.message || "Failed to delete class." });
    }
  });

  // --- RESOURCES API (PostgreSQL) ---

  // Public & Teachers only receive Admin-published resources; verified Admin receives all (including pending queue)
  app.get("/api/resources", async (req, res) => {
    try {
      const caller = await resolveBearerUser(req.headers.authorization);
      const isAdmin = caller?.role === "admin";
      const items = await listResources(isAdmin);
      res.json({ resources: items });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.json({ resources: [], supabaseSetupRequired: true });
      }
      res.status(500).json({ error: error.message || "Failed to load resources." });
    }
  });

  app.post("/api/resources", requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Partial<ResourceItem>;
      if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
        return res.status(400).json({ error: "Resource title is required." });
      }

      const caller = req.authUser!;
      const isAdmin = caller.role === "admin";

      const sanitized: ResourceItem = {
        id:
          typeof body.id === "string" && body.id.trim()
            ? body.id.trim()
            : isAdmin
            ? `admin-res-${Date.now()}`
            : `teacher-sub-${Date.now()}`,
        title: body.title.trim(),
        description:
          typeof body.description === "string" && body.description.trim()
            ? body.description.trim()
            : `Curriculum resource for ${body.subject || "General Studies"}.`,
        subject: typeof body.subject === "string" ? body.subject : "Mathematics",
        grade: body.grade || "Grade 7-9 (Junior High)",
        curriculum: body.curriculum || "National Curriculum (GES/WAEC)",
        category: body.category || "Scheme of Work",
        classId: typeof body.classId === "string" ? body.classId : undefined,
        className: typeof body.className === "string" ? body.className : undefined,
        term: body.term,
        fileType: body.fileType || "PDF",
        fileSize: typeof body.fileSize === "string" ? body.fileSize : "1.0 MB",
        fileName: typeof body.fileName === "string" ? body.fileName : undefined,
        fileDataUrl: typeof body.fileDataUrl === "string" ? body.fileDataUrl : undefined,
        storagePath: typeof body.storagePath === "string" ? body.storagePath : undefined,
        frontPageImageUrl:
          typeof body.frontPageImageUrl === "string" ? body.frontPageImageUrl : undefined,
        frontPageSubtitle:
          typeof body.frontPageSubtitle === "string" ? body.frontPageSubtitle : undefined,
        frontPageSchool:
          typeof body.frontPageSchool === "string" ? body.frontPageSchool : undefined,
        frontPageAccent: body.frontPageAccent || "blue",
        pageCount: typeof body.pageCount === "number" ? body.pageCount : 10,
        rating: typeof body.rating === "number" ? body.rating : 5.0,
        ratingCount: typeof body.ratingCount === "number" ? body.ratingCount : 1,
        downloadCount: 0,
        status: isAdmin ? "published" : "pending",
        uploadedByRole: caller.role,
        author: {
          name:
            typeof body.author?.name === "string" && body.author.name.trim()
              ? body.author.name.trim()
              : caller.name,
          role: isAdmin ? "System Admin" : "Teacher",
          avatar:
            typeof body.author?.avatar === "string" && body.author.avatar
              ? body.author.avatar
              : "",
          verified: isAdmin,
        },
        thumbnail: typeof body.thumbnail === "string" ? body.thumbnail : "",
        tags: Array.isArray(body.tags) ? body.tags : [],
        createdAt:
          typeof body.createdAt === "string" && body.createdAt
            ? body.createdAt
            : new Date().toISOString().split("T")[0],
      };

      const created = await createResourceRecord(sanitized, caller.uid);
      res.status(201).json({ resource: created });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
      }
      res.status(500).json({ error: error.message || "Failed to upload resource." });
    }
  });

  app.patch(
    "/api/resources/:id/approve",
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const updated = await approveResourceRecord(req.params.id);
        if (!updated) {
          return res.status(404).json({ error: "Resource not found." });
        }
        res.json({ resource: updated });
      } catch (error: any) {
        if (error instanceof SupabaseSchemaError) {
          return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
        }
        res.status(500).json({ error: error.message || "Failed to approve resource." });
      }
    }
  );

  app.patch(
    "/api/resources/:id/reject",
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const updated = await rejectResourceRecord(req.params.id);
        if (!updated) {
          return res.status(404).json({ error: "Resource not found." });
        }
        res.json({ resource: updated });
      } catch (error: any) {
        if (error instanceof SupabaseSchemaError) {
          return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
        }
        res.status(500).json({ error: error.message || "Failed to reject resource." });
      }
    }
  );

  app.post("/api/resources/:id/download", async (req, res) => {
    try {
      const updated = await incrementResourceDownloadRecord(req.params.id);
      if (!updated) {
        return res.status(404).json({ error: "Resource not found." });
      }

      const caller = await resolveBearerUser(req.headers.authorization);
      if (caller) {
        await recordUserDownloadRecord(caller.uid, req.params.id);
      }

      res.json({ resource: updated });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
      }
      res.status(500).json({ error: error.message || "Failed to record download." });
    }
  });

  // --- SUPABASE STORAGE BUCKET UPLOAD & DOWNLOAD ---

  const ALLOWED_RESOURCE_EXTS = new Set([
    "pdf",
    "doc",
    "docx",
    "ppt",
    "pptx",
    "zip",
    "mp4",
    "mov",
    "txt",
    "png",
    "jpg",
    "jpeg",
    "webp",
  ]);
  const ALLOWED_COVER_EXTS = new Set(["png", "jpg", "jpeg", "webp"]);

  app.post(
    "/api/storage/upload",
    requireAuth,
    express.raw({ type: () => true, limit: "25mb" }),
    async (req: AuthRequest, res) => {
      try {
        if (!isSupabaseActive()) {
          return res.status(400).json({ error: "Supabase Storage is not configured." });
        }

        const buffer = Buffer.isBuffer(req.body) ? req.body : null;
        if (!buffer || buffer.length === 0) {
          return res.status(400).json({ error: "No file payload received." });
        }

        const folderHeader = req.headers["x-upload-folder"];
        const folder = folderHeader === "covers" ? "covers" : "resources";

        const rawNameHeader = req.headers["x-file-name"];
        const decodedName =
          typeof rawNameHeader === "string" && rawNameHeader.trim()
            ? decodeURIComponent(rawNameHeader.trim())
            : `upload_${Date.now()}`;
        const safeBaseName = decodedName.split(/[/\\]/).pop() || `upload_${Date.now()}`;
        const ext = safeBaseName.split(".").pop()?.toLowerCase() || "";

        if (folder === "covers") {
          if (!ALLOWED_COVER_EXTS.has(ext)) {
            return res
              .status(400)
              .json({ error: "Cover images must be PNG, JPG, JPEG, or WEBP." });
          }
          if (buffer.length > 5 * 1024 * 1024) {
            return res.status(400).json({ error: "Cover image must be under 5 MB." });
          }
        } else if (!ALLOWED_RESOURCE_EXTS.has(ext)) {
          return res.status(400).json({
            error: "Unsupported file format. Allowed: PDF, DOCX, PPTX, ZIP, MP4, TXT, PNG, JPG, WEBP.",
          });
        }

        const contentTypeHeader = req.headers["content-type"];
        const contentType =
          typeof contentTypeHeader === "string" && contentTypeHeader.trim()
            ? contentTypeHeader.split(";")[0].trim()
            : "application/octet-stream";

        const uploaded = await sbUploadToBucket({
          folder,
          fileName: safeBaseName,
          contentType,
          buffer,
          userUid: req.authUser!.uid,
        });

        const fileSizeMb = `${Math.max(0.1, buffer.length / (1024 * 1024)).toFixed(1)} MB`;

        return res.status(201).json({
          success: true,
          url: uploaded.publicUrl,
          path: uploaded.path,
          fileName: safeBaseName,
          fileSize: fileSizeMb,
          mimeType: contentType,
        });
      } catch (error: any) {
        if (error instanceof SupabaseSchemaError) {
          return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
        }
        return res.status(500).json({ error: error.message || "Failed to upload file to bucket." });
      }
    }
  );

  app.get("/api/resources/:id/file", async (req, res) => {
    try {
      const resource = await getResourceById(req.params.id);
      if (!resource) {
        return res.status(404).json({ error: "Resource not found." });
      }

      if (resource.status !== "published") {
        const caller = await resolveBearerUser(req.headers.authorization);
        if (!caller || caller.role !== "admin") {
          return res.status(403).json({ error: "Forbidden: Resource is not published." });
        }
      }

      const safeSlug =
        resource.title.replace(/[^a-z0-9]/gi, "_").toLowerCase() || "edusource_resource";
      const downloadName =
        (resource.fileName && resource.fileName.split(/[/\\]/).pop()?.replace(/["\r\n]/g, "")) ||
        `${safeSlug}.${resource.fileType.toLowerCase().replace(/\s+/g, "_")}`;

      const bucketPath =
        resource.storagePath || extractBucketPathFromUrl(resource.fileDataUrl);

      if (bucketPath && isSupabaseActive()) {
        const fileObj = await sbDownloadFromBucket(bucketPath);
        res.setHeader("Content-Type", fileObj.contentType);
        res.setHeader("Content-Disposition", `attachment; filename="${downloadName}"`);
        res.setHeader("X-Content-Type-Options", "nosniff");
        return res.send(fileObj.buffer);
      }

      if (resource.fileDataUrl && resource.fileDataUrl.startsWith("data:")) {
        const match = resource.fileDataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          const buf = Buffer.from(match[2], "base64");
          res.setHeader("Content-Type", match[1]);
          res.setHeader("Content-Disposition", `attachment; filename="${downloadName}"`);
          res.setHeader("X-Content-Type-Options", "nosniff");
          return res.send(buf);
        }
      }

      const summary = [
        resource.frontPageSchool || "EduSource Curriculum Resource",
        "========================================",
        "FRONT PAGE SUMMARY",
        `Title: ${resource.title}`,
        resource.frontPageSubtitle ? `Subtitle: ${resource.frontPageSubtitle}` : null,
        resource.className ? `Class: ${resource.className}` : null,
        resource.term ? `Term: ${resource.term}` : null,
        `Category: ${resource.category}`,
        `Subject: ${resource.subject}`,
        `Grade Level: ${resource.grade}`,
        `Curriculum: ${resource.curriculum}`,
        `Author: ${resource.author.name} (${resource.author.role})`,
        `Created: ${resource.createdAt}`,
        "",
        "Description:",
        resource.description,
      ]
        .filter((line) => line !== null)
        .join("\n");

      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${safeSlug}.txt"`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.send(Buffer.from(summary, "utf8"));
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
      }
      return res.status(500).json({ error: error.message || "Failed to download resource file." });
    }
  });

  app.delete("/api/resources/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const deleted = await deleteResourceRecord(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Resource not found." });
      }
      res.json({ success: true });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
      }
      res.status(500).json({ error: error.message || "Failed to delete resource." });
    }
  });

  // --- USER FAVORITES & DOWNLOAD HISTORY (PostgreSQL) ---

  app.get("/api/me/activity", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.authUser!.uid;
      const [favorites, downloadHistory] = await Promise.all([
        getUserFavoritesList(uid),
        getUserDownloadHistoryList(uid),
      ]);
      res.json({ favorites, downloadHistory });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.json({ favorites: [], downloadHistory: [], supabaseSetupRequired: true });
      }
      res.status(500).json({ error: error.message || "Failed to load user activity." });
    }
  });

  app.post("/api/me/favorites/:resourceId", requireAuth, async (req: AuthRequest, res) => {
    try {
      const favorites = await toggleUserFavoriteRecord(
        req.authUser!.uid,
        req.params.resourceId
      );
      res.json({ favorites });
    } catch (error: any) {
      if (error instanceof SupabaseSchemaError) {
        return res.status(503).json({ supabaseSetupRequired: true, error: error.message });
      }
      res.status(500).json({ error: error.message || "Failed to update favorites." });
    }
  });

  // Vite development middleware vs Static Production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
