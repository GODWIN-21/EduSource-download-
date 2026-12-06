import express from "express";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Server-side session signing secret (read from env or ephemeral per-process secret)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

interface ClaimedAdminRecord {
  email: string;
  name: string;
  salt: string;
  passwordHash: string;
}

interface TeacherAccountRecord {
  email: string;
  name: string;
  school: string;
  salt: string;
  passwordHash: string;
}

let claimedAdmin: ClaimedAdminRecord | null = null;
const registeredTeachers = new Map<string, TeacherAccountRecord>();

function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasswordWithScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyScryptPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function signSessionToken(
  email: string,
  name: string,
  role: "admin" | "teacher",
  school?: string
): string {
  const payload = Buffer.from(
    JSON.stringify({
      email,
      name,
      role,
      school,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifySessionToken(
  token: string
): { email: string; name: string; role: "admin" | "teacher"; school?: string } | null {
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
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return {
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      school: parsed.school,
    };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "10mb" }));

  // Initialize Gemini AI SDK if API key exists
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
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", aiConfigured: Boolean(ai) });
  });

  // Check whether Admin credentials are configured (env secret or one-time claimed setup)
  app.get("/api/auth/admin-status", (req, res) => {
    const envConfigured = isEnvAdminConfigured();
    const needsSetup = !envConfigured && !claimedAdmin;
    res.json({
      needsSetup,
      envConfigured,
      requiresEmailMatch: Boolean(
        (envConfigured && process.env.ADMIN_EMAIL && process.env.ADMIN_EMAIL.trim().length > 0) ||
          (!envConfigured && claimedAdmin)
      ),
    });
  });

  // One-time bootstrap route when ADMIN_PASSCODE is not set in environment secrets
  app.post("/api/auth/admin-setup", (req, res) => {
    if (isEnvAdminConfigured() || claimedAdmin) {
      return res.status(403).json({
        success: false,
        error: "Admin login has already been configured. Please sign in with your Admin credentials.",
      });
    }

    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "System Administrator";

    if (!email || !email.includes("@")) {
      return res.status(400).json({ success: false, error: "Please provide a valid Admin email address." });
    }
    if (registeredTeachers.has(email)) {
      return res.status(409).json({
        success: false,
        error: "This email is already registered as a Teacher account. Please use a separate Admin email.",
      });
    }
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: "Admin password must be at least 6 characters long.",
      });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = hashPasswordWithScrypt(password, salt);
    claimedAdmin = {
      email,
      name: name || "System Administrator",
      salt,
      passwordHash,
    };

    const token = signSessionToken(claimedAdmin.email, claimedAdmin.name, "admin");
    return res.json({
      success: true,
      role: "admin",
      token,
      user: {
        email: claimedAdmin.email,
        name: claimedAdmin.name,
        role: "admin",
      },
    });
  });

  // Teacher registration route (hashed on server; cannot impersonate Admin email)
  app.post("/api/auth/teacher-register", (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const school = typeof req.body?.school === "string" ? req.body.school.trim() : "Partner School";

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
    if (
      (configuredAdminEmail && timingSafeStringMatch(email, configuredAdminEmail)) ||
      (claimedAdmin && timingSafeStringMatch(email, claimedAdmin.email))
    ) {
      return res.status(409).json({
        success: false,
        error: "This email is reserved for Administration. Please use another email.",
      });
    }

    if (registeredTeachers.has(email)) {
      return res.status(409).json({
        success: false,
        error: "An account with this email already exists. Please sign in instead.",
      });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = hashPasswordWithScrypt(password, salt);
    const teacherRecord: TeacherAccountRecord = {
      email,
      name,
      school: school || "Partner School",
      salt,
      passwordHash,
    };
    registeredTeachers.set(email, teacherRecord);

    const token = signSessionToken(teacherRecord.email, teacherRecord.name, "teacher", teacherRecord.school);
    return res.json({
      success: true,
      role: "teacher",
      token,
      user: {
        email: teacherRecord.email,
        name: teacherRecord.name,
        school: teacherRecord.school,
        role: "teacher",
      },
    });
  });

  // Unified credential login: determines Admin vs Teacher strictly from credentials
  app.post("/api/auth/login", (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: "Both email and password are required.",
      });
    }

    const envConfigured = isEnvAdminConfigured();

    // 1. Check Admin credentials first
    if (envConfigured) {
      const configuredPasscode = process.env.ADMIN_PASSCODE!.trim();
      const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

      if (configuredEmail) {
        if (timingSafeStringMatch(email, configuredEmail)) {
          if (timingSafeStringMatch(password, configuredPasscode)) {
            const adminName = "System Administrator";
            const token = signSessionToken(email, adminName, "admin");
            return res.json({
              success: true,
              role: "admin",
              token,
              user: { email, name: adminName, role: "admin" },
            });
          }
          return res.status(401).json({
            success: false,
            error: "Invalid email or password.",
          });
        }
      } else if (
        email.includes("@") &&
        !registeredTeachers.has(email) &&
        timingSafeStringMatch(password, configuredPasscode)
      ) {
        const adminName = "System Administrator";
        const token = signSessionToken(email, adminName, "admin");
        return res.json({
          success: true,
          role: "admin",
          token,
          user: { email, name: adminName, role: "admin" },
        });
      }
    } else if (claimedAdmin && timingSafeStringMatch(email, claimedAdmin.email)) {
      if (verifyScryptPassword(password, claimedAdmin.salt, claimedAdmin.passwordHash)) {
        const token = signSessionToken(claimedAdmin.email, claimedAdmin.name, "admin");
        return res.json({
          success: true,
          role: "admin",
          token,
          user: {
            email: claimedAdmin.email,
            name: claimedAdmin.name,
            role: "admin",
          },
        });
      }
      return res.status(401).json({
        success: false,
        error: "Invalid email or password.",
      });
    }

    // 2. Check registered Teacher credentials
    const teacher = registeredTeachers.get(email);
    if (teacher) {
      if (verifyScryptPassword(password, teacher.salt, teacher.passwordHash)) {
        const token = signSessionToken(teacher.email, teacher.name, "teacher", teacher.school);
        return res.json({
          success: true,
          role: "teacher",
          token,
          user: {
            email: teacher.email,
            name: teacher.name,
            school: teacher.school,
            role: "teacher",
          },
        });
      }
      return res.status(401).json({
        success: false,
        error: "Invalid email or password.",
      });
    }

    const needsSetup = !envConfigured && !claimedAdmin;
    return res.status(401).json({
      success: false,
      needsSetup,
      error: needsSetup
        ? "No matching account found. Register a Teacher account below or configure Admin Login."
        : "Invalid email or password.",
    });
  });

  // Verify Bearer token for active session check (Admin or Teacher)
  app.get("/api/auth/verify", (req, res) => {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const verified = token ? verifySessionToken(token) : null;
    if (!verified) {
      return res.status(401).json({ valid: false });
    }
    return res.json({ valid: true, user: verified });
  });

  // Verify Bearer token specifically for Admin session check
  app.get("/api/auth/admin-verify", (req, res) => {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const verified = token ? verifySessionToken(token) : null;
    if (!verified || verified.role !== "admin") {
      return res.status(401).json({ valid: false });
    }
    return res.json({ valid: true, user: verified });
  });

  // AI Generator API Endpoint for EduSource Tools
  app.post("/api/ai/generate", async (req, res) => {
    try {
      const { toolType, prompt, subject, grade, curriculum, topic } = req.body;

      if (!ai) {
        // Fallback response generator if API key isn't present or error
        return res.json({
          success: true,
          isFallback: true,
          data: generateSmartFallback(toolType, prompt, subject, grade, curriculum, topic),
        });
      }

      let systemInstruction = "You are EduSource AI, an expert master teacher and curriculum specialist. Produce highly structured, beautifully formatted, professional educational content in Markdown format with clear sections, objectives, activities, assessments, and rubric tables.";

      if (toolType === "lesson-plan") {
        systemInstruction += " Format the output as a comprehensive Lesson Plan including: Title, Grade/Subject, Duration, Learning Objectives, Prerequisites, Materials, Step-by-Step Procedure (Hook, Instruction, Guided Practice, Independent Activity, Closure), Differentiation Strategies, and Assessment.";
      } else if (toolType === "assessment") {
        systemInstruction += " Format as a complete Assessment paper with Answer Key. Include Multiple Choice, Short Answer, Essay/Problem Solving, and a clear Grading Rubric with point distributions.";
      } else if (toolType === "worksheet") {
        systemInstruction += " Format as a ready-to-print Student Worksheet with instructions, vocabulary review, practice exercises, word problems/diagram prompts, and extension challenges.";
      } else if (toolType === "quiz") {
        systemInstruction += " Format as a 10-question Quiz with varied question types (Multiple Choice, True/False, Fill-in-the-blank), student answer sheet, and detailed explanations for answers.";
      } else if (toolType === "assistant") {
        systemInstruction += " Act as an empathetic, highly knowledgeable AI Classroom Assistant helping teachers with lesson design, classroom management, student engagement techniques, and pedagogical advice.";
      }

      const userPrompt = `Tool: ${toolType}\nSubject: ${subject || "General"}\nGrade Level: ${grade || "Middle School"}\nCurriculum: ${curriculum || "Standard"}\nTopic/Query: ${topic || prompt}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      const outputText = response.text || "No content generated.";

      res.json({
        success: true,
        isFallback: false,
        data: outputText,
      });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      // Fallback on error
      const { toolType, prompt, subject, grade, curriculum, topic } = req.body;
      res.json({
        success: true,
        isFallback: true,
        error: error.message,
        data: generateSmartFallback(toolType, prompt, subject, grade, curriculum, topic),
      });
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

function generateSmartFallback(
  toolType: string,
  prompt?: string,
  subject?: string,
  grade?: string,
  curriculum?: string,
  topic?: string
) {
  const subj = subject || "Mathematics";
  const gr = grade || "Grade 7";
  const top = topic || prompt || "Introduction to Fractions";

  if (toolType === "lesson-plan") {
    return `# 📘 Comprehensive Lesson Plan: ${top}

**Subject:** ${subj}  
**Grade Level:** ${gr}  
**Duration:** 60 Minutes  
**Curriculum Alignment:** ${curriculum || "Standard Curriculum"}  

---

## 🎯 Learning Objectives
By the end of this lesson, students will be able to:
1. Understand core concepts and practical real-world applications of **${top}**.
2. Solve step-by-step problem sets using visual diagrams and mathematical reasoning.
3. Collaborate effectively in peer pairs to analyze and present solutions.

---

## 🎒 Required Materials & Preparation
- Student Workbooks & Graph Paper
- Interactive Whiteboard / Projector
- Manipulative cards / Digital visual slides
- Exit Ticket index cards

---

## ⏳ Step-by-Step Lesson Procedure

### 1. Hook & Warm-Up (10 Minutes)
* **Activity:** Present a real-world scenario engaging students' curiosity.
* **Teacher Actions:** Display a visual mystery puzzle on the board. Ask: *"How would you divide this resource equally among 5 friends?"*
* **Student Activity:** Think-Pair-Share with elbow partners for 2 minutes.

### 2. Direct Instruction (15 Minutes)
* Introduce key vocabulary: *Numerator, Denominator, Equivalent Representation, Simplification*.
* Demonstrate 2 sample problems on the board with color-coded steps.
* Conduct a quick checks-for-understanding poll using hand signals (1-5 confidence check).

### 3. Guided Practice (15 Minutes)
* Distribute the **${subj} Activity Sheet**.
* Students work in groups of 3 to solve Scenario A and Scenario B.
* Teacher circulates around classroom offering targeted scaffolding to struggling groups.

### 4. Independent Practice (10 Minutes)
* Individual problem set containing 5 practice items ranging from baseline to challenge level.

### 5. Closure & Exit Ticket (10 Minutes)
* Students complete a 3-question Exit Ticket assessing mastery of the primary objective.
* Collect tickets to inform tomorrow's starter warm-up.

---

## 💡 Differentiation & Accommodation
* **Support:** Provide visual fraction strips and step-by-step cue cards.
* **Extension:** Challenge early finishers to write their own word problems with multi-step solutions.
`;
  } else if (toolType === "assessment") {
    return `# 📝 Summative Assessment: ${top}

**Subject:** ${subj} | **Grade:** ${gr} | **Total Marks:** 50 | **Time Allowed:** 45 Mins

---

### Section A: Multiple Choice Questions (10 Marks)
*Choose the correct option for each item below:*

1. Which statement best describes the fundamental rule of **${top}**?
   - [ ] A) It only applies to whole positive numbers
   - [ ] B) The numerator represents the total equal parts taken
   - [ ] C) It is inversely proportional to zero
   - [ ] D) None of the above

2. What is the simplified equivalent value for $\\frac{8}{12}$?
   - [ ] A) $\\frac{1}{2}$
   - [ ] B) $\\frac{2}{3}$
   - [ ] C) $\\frac{3}{4}$
   - [ ] D) $\\frac{4}{5}$

---

### Section B: Short Answer & Calculation (20 Marks)
3. Explain in 2–3 sentences why understanding **${top}** is essential in everyday life. Include one practical example. *(5 Marks)*
4. Calculate the result for the following expression: **$\\frac{3}{5} + \\frac{2}{10}$**. Show all working steps clearly. *(5 Marks)*

---

### Section C: Problem Solving & Application (20 Marks)
5. **Real-world Case Study:** A school choir has 60 members. $\\frac{2}{5}$ are sopranos, $\\frac{1}{3}$ are altos, and the rest are tenors.
   - a) How many choir members are sopranos? *(5 Marks)*
   - b) How many choir members are tenors? *(5 Marks)*
   - c) Express the tenor group as a simplified fraction of the total choir. *(10 Marks)*

---

### 🔑 Teacher Answer Key & Rubric
* **Item 1:** B (2 Marks)
* **Item 2:** B (2 Marks)
* **Item 3:** Full marks (5) for identifying key concept + realistic real-world example (e.g. recipes, budget division).
* **Item 4:** $\\frac{6}{10} + \\frac{2}{10} = \\frac{8}{10} = \\frac{4}{5}$ (5 Marks for complete working).
`;
  } else if (toolType === "worksheet") {
    return `# 📄 Student Practice Worksheet: ${top}

**Name:** _______________________ **Date:** ____________ **Grade:** ${gr}

---

### 🌟 Key Concept Review
Remember: When working with **${top}**, always ensure your values are expressed in simplest terms!

---

### ✏️ Exercise 1: Quick Practice
Solve the items below. Show your work in the space provided.

1. Simplify: $\\frac{12}{18}$ = __________
2. Compare using $>$, $<$, or $=$: $\\frac{3}{4}$ _____ $\\frac{5}{8}$
3. Add: $\\frac{2}{7} + \\frac{4}{7}$ = __________

---

### 🧩 Exercise 2: Word Problems
4. Sarah ate $\\frac{1}{4}$ of a pizza, and Marcus ate $\\frac{3}{8}$ of the same pizza. How much of the pizza did they eat combined?

**Space for Working:**
\n\n\n

**Answer:** _____________________________

---

### 🚀 Bonus Challenge!
5. Can you write a fraction that is strictly greater than $\\frac{1}{3}$ but strictly less than $\\frac{1}{2}$? Explain how you found it.
`;
  }

  return `# 🤖 EduSource AI Assistant: ${top}

Here are 5 actionable strategies for teaching **${top}** in **${gr} ${subj}**:

1. **Use Interactive Visual Anchor Charts:** Create color-coded visual charts that remain on classroom walls during the unit.
2. **Incorporate Gamified Checkpoints:** Use low-stakes digital quizzes or index card races to make formative assessment fun.
3. **Peer Teaching Triads:** Group students into mixed-ability triads where each student takes turns explaining a concept.
4. **Concrete-Representational-Abstract (CRA) Framework:** Start with physical manipulatives before moving to visual drawings and symbolic equations.
5. **Contextualized Real-World Storytelling:** Connect theoretical problems to student interests like sports statistics, video game leveling, or cooking recipes.
`;
}

startServer();
