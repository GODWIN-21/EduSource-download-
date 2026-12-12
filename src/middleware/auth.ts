import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import { adminAuth } from "../lib/firebase-admin.ts";
import { getSupabaseServerClient } from "../lib/supabaseServer.ts";
import { findUserByEmail, findUserByUid, SupabaseSchemaError, upsertGoogleUser } from "../db/store.ts";
import type { UserRole } from "../types.ts";

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  school?: string;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function timingSafeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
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

export function signSessionToken(user: AuthenticatedUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: user.uid,
      email: user.email,
      name: user.name,
      role: user.role,
      school: user.school,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): AuthenticatedUser | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  if (!timingSafeStringMatch(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (
      (parsed.role !== "admin" && parsed.role !== "teacher") ||
      typeof parsed.exp !== "number" ||
      Date.now() > parsed.exp ||
      typeof parsed.uid !== "string"
    ) {
      return null;
    }
    return {
      uid: parsed.uid,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      school: parsed.school,
    };
  } catch {
    return null;
  }
}

export async function resolveBearerUser(authHeader?: string): Promise<AuthenticatedUser | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  // 1. Check server-signed HMAC session token first
  const localVerified = verifySessionToken(token);
  if (localVerified) {
    if (localVerified.uid === "env-admin") {
      return localVerified;
    }
    try {
      const dbUser = await findUserByUid(localVerified.uid);
      if (dbUser) {
        return {
          uid: dbUser.uid,
          email: dbUser.email,
          name: dbUser.name,
          role: dbUser.role,
          school: dbUser.school,
        };
      }
    } catch (err) {
      if (!(err instanceof SupabaseSchemaError)) throw err;
    }
    return localVerified;
  }

  // 2. Check Supabase Auth JWT if Supabase is configured
  const supabaseServer = getSupabaseServerClient();
  if (supabaseServer) {
    try {
      const { data, error } = await supabaseServer.auth.getUser(token);
      if (!error && data?.user) {
        const sbUser = data.user;
        const email = (sbUser.email || "").trim().toLowerCase();
        const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const isEnvAdminEmail = Boolean(
          configuredAdminEmail && email && timingSafeStringMatch(email, configuredAdminEmail)
        );
        const metaName =
          typeof sbUser.user_metadata?.name === "string" && sbUser.user_metadata.name.trim()
            ? sbUser.user_metadata.name.trim()
            : email.split("@")[0] || "Educator";

        try {
          const existing =
            (await findUserByUid(sbUser.id)) || (email ? await findUserByEmail(email) : null);

          if (existing) {
            return {
              uid: existing.uid,
              email: existing.email,
              name: existing.name,
              role: isEnvAdminEmail ? "admin" : existing.role,
              school: existing.school,
            };
          }

          const synced = await upsertGoogleUser({
            uid: sbUser.id,
            email: email || `${sbUser.id}@supabase.user`,
            name: metaName,
            role: isEnvAdminEmail ? "admin" : "teacher",
          });

          return {
            uid: synced.uid,
            email: synced.email,
            name: synced.name,
            role: isEnvAdminEmail ? "admin" : synced.role,
            school: synced.school,
          };
        } catch (err) {
          if (err instanceof SupabaseSchemaError) {
            return {
              uid: sbUser.id,
              email,
              name: metaName,
              role: isEnvAdminEmail ? "admin" : "teacher",
              school: isEnvAdminEmail ? "EduSource Administration" : "Partner School",
            };
          }
          throw err;
        }
      }
    } catch {
      // fall through to Firebase ID Token check
    }
  }

  // 3. Otherwise verify Firebase ID Token (Google Sign-In)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || "").trim().toLowerCase();
    const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const initialRole: UserRole =
      configuredAdminEmail && email && timingSafeStringMatch(email, configuredAdminEmail)
        ? "admin"
        : "teacher";

    const synced = await upsertGoogleUser({
      uid: decoded.uid,
      email: email || `${decoded.uid}@firebase.user`,
      name: decoded.name || email.split("@")[0] || "Educator",
      role: initialRole,
    });

    return {
      uid: synced.uid,
      email: synced.email,
      name: synced.name,
      role: synced.role,
      school: synced.school,
    };
  } catch {
    return null;
  }
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const resolved = await resolveBearerUser(req.headers.authorization);
    if (!resolved) {
      return res.status(401).json({ error: "Unauthorized: Sign in required." });
    }
    req.authUser = resolved;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return res.status(401).json({ error: "Unauthorized: Invalid credentials." });
  }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.authUser || req.authUser.role !== "admin") {
    return res.status(403).json({ error: "Forbidden: Administrator access required." });
  }
  next();
};
