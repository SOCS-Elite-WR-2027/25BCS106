const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { after, before, test } = require("node:test");
const { createApp } = require("../server");
const { createStore } = require("../src/store");

let temporaryDirectory;
let dataFile;
let server;
let baseUrl;

before(async () => {
  temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "hobbyhunt-test-"));
  dataFile = path.join(temporaryDirectory, "hobbies.json");
  const { app, store } = createApp({ dataFile });
  await store.initialize();
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
  if (temporaryDirectory) {
    await fs.rm(temporaryDirectory, { recursive: true, force: true });
  }
});

test("health and discovery endpoints return the initial hobbies", async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.deepEqual(await health.json(), { status: "ok", app: "HobbyHunt" });

  const response = await fetch(`${baseUrl}/api/hobbies`);
  const hobbies = await response.json();
  assert.equal(response.status, 200);
  assert.ok(hobbies.length >= 8);
  assert.ok(hobbies.some((hobby) => hobby.name === "Film photography"));
});

test("saving a hobby and logging a session persist their changes", async () => {
  const saved = await fetch(`${baseUrl}/api/hobbies/watercolor`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ saved: true }),
  });
  assert.equal((await saved.json()).saved, true);

  const session = await fetch(`${baseUrl}/api/hobbies/watercolor/sessions`, {
    method: "POST",
  });
  const updatedHobby = await session.json();
  assert.equal(updatedHobby.sessions, 1);
  assert.equal(updatedHobby.weeklyProgress, 1);
});

test("custom hobbies are validated, saved, and removable", async () => {
  const invalid = await fetch(`${baseUrl}/api/hobbies`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "  ", category: "Creative", description: "" }),
  });
  assert.equal(invalid.status, 400);

  const created = await fetch(`${baseUrl}/api/hobbies`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Origami",
      category: "Hands-on",
      description: "Fold paper into something lovely.",
    }),
  });
  assert.equal(created.status, 201);
  const hobby = await created.json();
  assert.equal(hobby.saved, true);
  assert.equal(hobby.isCustom, true);

  const stored = JSON.parse(await fs.readFile(dataFile, "utf8"));
  assert.ok(stored.some((item) => item.id === hobby.id));

  const removed = await fetch(`${baseUrl}/api/hobbies/${hobby.id}`, {
    method: "DELETE",
  });
  assert.equal(removed.status, 204);
});

test("built-in hobbies cannot be removed", async () => {
  const response = await fetch(`${baseUrl}/api/hobbies/watercolor`, {
    method: "DELETE",
  });
  assert.equal(response.status, 403);
});

test("weekly progress drops expired sessions and starts a fresh count", async () => {
  const file = path.join(temporaryDirectory, "week-rollover.json");
  await fs.writeFile(
    file,
    JSON.stringify([
      {
        id: "weekly-test",
        name: "Weekly test",
        category: "Creative",
        saved: true,
        weeklyGoal: 2,
        weeklyProgress: 1,
        sessions: 4,
        sessionDates: ["2000-01-01T00:00:00.000Z"],
      },
    ]),
  );
  const store = createStore(file);
  await store.initialize();
  assert.equal((await store.list())[0].weeklyProgress, 0);

  const hobby = await store.logSession("weekly-test");
  assert.equal(hobby.weeklyProgress, 1);
  assert.equal(hobby.sessions, 5);
});
