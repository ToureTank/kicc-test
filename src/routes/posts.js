const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { requireApproved } = require("../middleware/require-approved");

const MAX_POST_LENGTH = 2000;
const MAX_AREA_LENGTH = 80;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function createPostsRouter() {
  const router = express.Router();
  const createLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many posts. Please wait before posting again." },
  });

  router.get("/", requireApproved, async (req, res, next) => {
    const scope = req.query.scope || "all";
    if (scope !== "all" && scope !== "mine") {
      return res.status(400).json({ error: "Post scope must be all or mine." });
    }
    try {
      let query = req.supabase
        .from("posts")
        .select("id, author_id, content, location_area, created_at, profiles(display_name)")
        .order("created_at", { ascending: false });
      if (scope === "mine") {
        query = query.eq("author_id", req.user.id);
      }
      const { data, error } = await query.limit(100);

      if (error) {
        const failure = new Error("Posts could not be loaded.");
        failure.status = 502;
        throw failure;
      }
      return res.json({ posts: data });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/", createLimit, requireApproved, async (req, res, next) => {
    const { content, locationArea } = req.body || {};
    if (typeof content !== "string" || content.trim().length < 1 || content.length > MAX_POST_LENGTH) {
      return res.status(400).json({ error: `Post text must be between 1 and ${MAX_POST_LENGTH} characters.` });
    }
    if (
      locationArea !== undefined &&
      locationArea !== null &&
      (typeof locationArea !== "string" || locationArea.trim().length > MAX_AREA_LENGTH)
    ) {
      return res.status(400).json({ error: `Area label must be ${MAX_AREA_LENGTH} characters or fewer.` });
    }

    try {
      const { data, error } = await req.supabase
        .from("posts")
        .insert({
          author_id: req.user.id,
          content: content.trim(),
          location_area: typeof locationArea === "string" && locationArea.trim()
            ? locationArea.trim()
            : null,
        })
        .select("id, author_id, content, location_area, created_at, profiles(display_name)")
        .single();

      if (error) {
        const failure = new Error("Post could not be created.");
        failure.status = 502;
        throw failure;
      }
      return res.status(201).json({ post: data });
    } catch (error) {
      return next(error);
    }
  });

  router.delete("/:id", requireApproved, async (req, res, next) => {
    if (!UUID_PATTERN.test(req.params.id)) {
      return res.status(400).json({ error: "Post ID is invalid." });
    }
    try {
      const { data, error } = await req.supabase
        .from("posts")
        .delete()
        .eq("id", req.params.id)
        .select("id")
        .maybeSingle();

      if (error) {
        const failure = new Error("Post could not be deleted.");
        failure.status = 502;
        throw failure;
      }
      if (!data) {
        return res.status(404).json({ error: "Post not found or you do not have permission to delete it." });
      }
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

module.exports = { createPostsRouter, MAX_POST_LENGTH, MAX_AREA_LENGTH };
