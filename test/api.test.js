const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { createApp } = require("../src/app");

const USER_ID = "00000000-0000-4000-8000-000000000001";

class FakeQuery {
  constructor(state, table) {
    this.state = state;
    this.table = table;
    this.operation = "select";
    this.values = null;
    this.filters = {};
  }

  select() { return this; }
  order() { return this; }
  limit() { return this; }
  eq(column, value) { this.filters[column] = value; return this; }
  insert(values) { this.operation = "insert"; this.values = values; return this; }
  delete() { this.operation = "delete"; return this; }
  update(values) { this.operation = "update"; this.values = values; return this; }

  async maybeSingle() {
    const result = await this.execute();
    return { data: Array.isArray(result.data) ? result.data[0] || null : result.data, error: result.error };
  }

  async single() {
    const result = await this.execute();
    return { data: Array.isArray(result.data) ? result.data[0] || null : result.data, error: result.error };
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }

  async execute() {
    if (this.operation === "select" && this.table === "profiles") {
      return { data: this.state.profile, error: null };
    }
    if (this.operation === "select" && this.table === "account_access") {
      return { data: this.state.access, error: null };
    }
    if (this.operation === "select" && this.table === "posts") {
      return {
        data: this.state.posts.filter((post) =>
          Object.entries(this.filters).every(([column, value]) => post[column] === value)),
        error: null,
      };
    }
    if (this.operation === "insert" && this.table === "posts") {
      const post = {
        id: "00000000-0000-4000-8000-000000000010",
        ...this.values,
        created_at: "2026-12-05T00:00:00.000Z",
        profiles: { display_name: this.state.profile.display_name },
      };
      this.state.posts.unshift(post);
      return { data: post, error: null };
    }
    if (this.operation === "delete" && this.table === "posts") {
      const index = this.state.posts.findIndex((post) => post.id === this.filters.id);
      if (index < 0) return { data: null, error: null };
      const post = this.state.posts[index];
      if (post.author_id !== this.state.profile.id && this.state.access.role !== "admin") {
        return { data: null, error: null };
      }
      this.state.posts.splice(index, 1);
      return { data: { id: post.id }, error: null };
    }
    return { data: null, error: null };
  }
}

function makeApp({ status = "approved", role = "member", posts = [], allowPublicSignup = true } = {}) {
  const state = {
    profile: { id: USER_ID, display_name: "Test member", created_at: "2026-12-05T00:00:00.000Z" },
    access: { id: USER_ID, role, status, created_at: "2026-12-05T00:00:00.000Z" },
    posts,
    databaseTokens: [],
  };
  const clientFactory = (_config, accessToken) => {
    if (accessToken) state.databaseTokens.push(accessToken);
    return {
    auth: {
      getUser: async (token) => token === "valid-test-token"
        ? { data: { user: { id: USER_ID, email: "test@example.invalid" } }, error: null }
        : { data: { user: null }, error: new Error("invalid token") },
    },
    from: (table) => new FakeQuery(state, table),
    };
  };
  const config = {
    supabaseUrl: "https://example.supabase.co",
    supabaseAnonKey: "test-public-key",
    allowPublicSignup,
    nodeEnv: "test",
  };
  return { app: createApp({ config, clientFactory }), state };
}

const bearer = { Authorization: "Bearer valid-test-token" };

test("health and config endpoints work without revealing credentials", async () => {
  const { app } = makeApp();
  await request(app).get("/api/health").expect(200, { status: "ok" });
  const config = await request(app).get("/api/config").expect(200);
  assert.deepEqual(config.body, { appName: "ohanasikagawa", signupEnabled: true });
  assert.equal(JSON.stringify(config.body).includes("test-public-key"), false);
});

test("board endpoints reject signed-out and invalid-token requests", async () => {
  const { app } = makeApp();
  await request(app).get("/api/posts").expect(401);
  await request(app).get("/api/posts").set("Authorization", "Bearer invalid").expect(401);
});

test("pending users cannot read or create board posts", async () => {
  const { app } = makeApp({ status: "pending" });
  await request(app).get("/api/posts").set(bearer).expect(403);
  await request(app)
    .post("/api/posts")
    .set(bearer)
    .send({ content: "Not approved yet" })
    .expect(403);
});

test("disabled users cannot read board posts", async () => {
  const { app } = makeApp({ status: "disabled" });
  const response = await request(app).get("/api/posts").set(bearer).expect(403);
  assert.equal(response.body.code, "account_disabled");
});

test("approved users can create shared posts and HTML-like text remains plain text", async () => {
  const { app, state } = makeApp();
  const content = '<img src=x onerror="alert(1)">';
  const response = await request(app)
    .post("/api/posts")
    .set(bearer)
    .send({ content, locationArea: "Takamatsu" })
    .expect(201);

  assert.equal(response.body.post.content, content);
  assert.equal(response.body.post.author_id, USER_ID);
  assert.equal(response.body.post.location_area, "Takamatsu");
  assert.equal(state.posts[0].content, content);
  assert.ok(state.databaseTokens.includes("valid-test-token"));
});

test("My Messages query returns only posts authored by the signed-in user", async () => {
  const { app } = makeApp({
    posts: [
      { id: "00000000-0000-4000-8000-000000000011", author_id: USER_ID, content: "Mine" },
      { id: "00000000-0000-4000-8000-000000000012", author_id: "00000000-0000-4000-8000-000000000003", content: "Shared" },
    ],
  });
  const mine = await request(app).get("/api/posts?scope=mine").set(bearer).expect(200);
  assert.equal(mine.body.posts.length, 1);
  assert.equal(mine.body.posts[0].author_id, USER_ID);
  const all = await request(app).get("/api/posts?scope=all").set(bearer).expect(200);
  assert.equal(all.body.posts.length, 2);
  await request(app).get("/api/posts?scope=other").set(bearer).expect(400);
});

test("public sign-up can be disabled by server configuration", async () => {
  const { app } = makeApp({ allowPublicSignup: false });
  const config = await request(app).get("/api/config").expect(200);
  assert.equal(config.body.signupEnabled, false);
  await request(app)
    .post("/api/auth/signup")
    .send({ email: "member@example.test", password: "p".repeat(12), displayName: "Member" })
    .expect(403);
});

test("post validation rejects blank, oversized, malformed IDs, and oversized area labels", async () => {
  const { app } = makeApp();
  await request(app).post("/api/posts").set(bearer).send({ content: "   " }).expect(400);
  await request(app).post("/api/posts").set(bearer).send({ content: "a".repeat(2001) }).expect(400);
  await request(app).post("/api/posts").set(bearer).send({ content: "Hello", locationArea: "x".repeat(81) }).expect(400);
  await request(app).delete("/api/posts/not-a-uuid").set(bearer).expect(400);
});

test("member cannot delete another member's post", async () => {
  const otherPost = {
    id: "00000000-0000-4000-8000-000000000002",
    author_id: "00000000-0000-4000-8000-000000000003",
    content: "Owned by another member",
  };
  const { app, state } = makeApp({ posts: [otherPost] });
  await request(app).delete(`/api/posts/${otherPost.id}`).set(bearer).expect(404);
  assert.equal(state.posts.length, 1);
});

test("member can delete their own post", async () => {
  const ownPost = {
    id: "00000000-0000-4000-8000-000000000004",
    author_id: USER_ID,
    content: "My own post",
  };
  const { app, state } = makeApp({ posts: [ownPost] });
  await request(app).delete(`/api/posts/${ownPost.id}`).set(bearer).expect(204);
  assert.equal(state.posts.length, 0);
});

test("administrator can delete another member's post", async () => {
  const otherPost = {
    id: "00000000-0000-4000-8000-000000000005",
    author_id: "00000000-0000-4000-8000-000000000003",
    content: "Moderated post",
  };
  const { app, state } = makeApp({ role: "admin", posts: [otherPost] });
  await request(app).delete(`/api/posts/${otherPost.id}`).set(bearer).expect(204);
  assert.equal(state.posts.length, 0);
});

test("migration scopes post access to authenticated policies and has no post-update policy", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const migration = fs.readFileSync(
    path.join(__dirname, "..", "supabase", "migrations", "202612050001_initial_schema.sql"),
    "utf8",
  );
  assert.match(migration, /alter table public\.posts enable row level security/i);
  assert.match(migration, /create policy "posts_select_approved"\s+on public\.posts for select to authenticated/i);
  assert.match(migration, /create policy "posts_insert_own_approved"[\s\S]*author_id = auth\.uid\(\)/i);
  assert.match(migration, /create policy "posts_delete_own_or_admin"[\s\S]*author_id = auth\.uid\(\)/i);
  assert.doesNotMatch(migration, /create policy [^;]*on public\.posts for update/i);
  assert.doesNotMatch(migration, /create policy [^;]*to anon/i);
});

test("frontend renders message content with textContent, not as HTML", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const board = fs.readFileSync(path.join(__dirname, "..", "public", "js", "board.js"), "utf8");
  assert.match(board, /content\.textContent\s*=\s*post\.content/);
  assert.doesNotMatch(board, /content\.innerHTML\s*=\s*post\.content/);
});
