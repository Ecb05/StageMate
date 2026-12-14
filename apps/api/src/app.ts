import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import { clerkMiddleware, getAuth } from "@clerk/express";
import { getSupabaseAdmin } from "./lib/supabase.js";

export function createServer() {
  const app = express();

  app.use(cors({
    origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
    credentials: true,
  }));
  app.use(express.json({ limit: "1mb" }));
  app.use(clerkMiddleware());

  app.get("/api/v1/health", (_req, res) => {
    res.json({
      success: true,
      data: {
        service: "stagemate-api",
        status: "ok",
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.get("/api/v1/me", requireUser, (req, res) => {
    res.json({ success: true, data: { clerkUserId: getAuth(req).userId } });
  });

  // All song queries are scoped to the authenticated Clerk subject.
  app.get("/api/v1/songs", requireUser, async (req, res, next) => {
    try {
      const userId = getAuth(req).userId!;
      const { data, error } = await getSupabaseAdmin()
        .from("songs")
        .select("id, title, artist, album, language_code, source_type, is_archived, created_at, updated_at")
        .eq("owner_clerk_user_id", userId)
        .eq("is_archived", false)
        .order("updated_at", { ascending: false });

      if (error) throw error;
      res.json({ success: true, data: { songs: data ?? [] } });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/v1/songs", requireUser, async (req, res, next) => {
    try {
      const userId = getAuth(req).userId!;
      const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
      const artist = typeof req.body?.artist === "string" ? req.body.artist.trim() : null;
      const languageCode = typeof req.body?.language_code === "string"
        ? req.body.language_code.trim()
        : "te";

      if (!title) {
        res.status(400).json({
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Song title is required." },
        });
        return;
      }
      if (title.length > 200 || (artist && artist.length > 200) || languageCode.length > 12) {
        res.status(400).json({
          success: false,
          error: { code: "VALIDATION_ERROR", message: "One or more song fields are too long." },
        });
        return;
      }

      const supabase = getSupabaseAdmin();

      // The songs table references profiles, so create the Clerk profile
      // record on first use. The ID comes only from verified Clerk auth.
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ clerk_user_id: userId }, { onConflict: "clerk_user_id" });
      if (profileError) throw profileError;

      const { data, error } = await supabase
        .from("songs")
        .insert({
          owner_clerk_user_id: userId,
          title,
          artist,
          language_code: languageCode || "te",
          source_type: "manual",
        })
        .select("id, title, artist, album, language_code, source_type, is_archived, created_at, updated_at")
        .single();

      if (error) throw error;
      res.status(201).json({ success: true, data: { song: data } });
    } catch (error) {
      next(error);
    }
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("Unhandled API error:", err);
    res.status(500).json({
      success: false,
      error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." },
    });
  });

  return app;
}

function requireUser(req: Request, res: Response, next: NextFunction) {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Sign in to continue." },
    });
    return;
  }
  next();
}
