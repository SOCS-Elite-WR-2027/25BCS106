const path = require("node:path");
const express = require("express");
const { createStore } = require("./src/store");

const categories = [
  "Creative",
  "Outdoors",
  "Mind & body",
  "Hands-on",
  "Music",
  "Food",
];
const levels = ["Beginner", "Intermediate", "Advanced"];

function createApp(options = {}) {
  const store = createStore(
    options.dataFile || path.join(__dirname, "data", "hobbies.json"),
  );
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));
  app.use(express.static(path.join(__dirname, "public")));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok", app: "HobbyHunt" });
  });

  app.get("/api/hobbies", async (_request, response, next) => {
    try {
      response.json(await store.list());
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/hobbies", async (request, response, next) => {
    const { name, category, description } = request.body || {};
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 60 ||
      !categories.includes(category) ||
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 240
    ) {
      return response.status(400).json({
        error: "Add a name (up to 60 characters), category, and description (up to 240 characters).",
      });
    }

    try {
      const hobby = await store.add({
        name: name.trim(),
        category,
        description: description.trim(),
        emoji:
          typeof request.body.emoji === "string" &&
          request.body.emoji.trim().length <= 8
            ? request.body.emoji.trim()
            : "✨",
        time:
          typeof request.body.time === "string" &&
          request.body.time.length <= 40
            ? request.body.time
            : "Whenever you like",
        cost:
          typeof request.body.cost === "string" &&
          request.body.cost.length <= 40
            ? request.body.cost
            : "Any budget",
        level: levels.includes(request.body.level)
          ? request.body.level
          : "Beginner",
      });
      response.status(201).json(hobby);
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/hobbies/:id", async (request, response, next) => {
    const changes = request.body || {};
    if (
      Object.keys(changes).length !== 1 ||
      typeof changes.saved !== "boolean"
    ) {
      return response
        .status(400)
        .json({ error: "Provide a saved value of true or false." });
    }

    try {
      const hobby = await store.setSaved(request.params.id, changes.saved);
      if (!hobby) {
        return response.status(404).json({ error: "Hobby not found." });
      }
      response.json(hobby);
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/hobbies/:id/sessions", async (request, response, next) => {
    try {
      const hobby = await store.logSession(request.params.id);
      if (!hobby) {
        return response.status(404).json({ error: "Hobby not found." });
      }
      response.json(hobby);
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/hobbies/:id", async (request, response, next) => {
    try {
      const deleted = await store.removeCustom(request.params.id);
      if (deleted === "not-found") {
        return response.status(404).json({ error: "Hobby not found." });
      }
      if (deleted === "not-custom") {
        return response
          .status(403)
          .json({ error: "Only hobbies you added can be removed." });
      }
      response.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  app.use("/api", (_request, response) => {
    response.status(404).json({ error: "API route not found." });
  });

  app.use((error, _request, response, _next) => {
    if (error instanceof SyntaxError && "body" in error) {
      return response.status(400).json({ error: "Request body must be valid JSON." });
    }
    console.error("HobbyHunt request failed:", error);
    response.status(500).json({ error: "Something went wrong. Please try again." });
  });

  return { app, store };
}

if (require.main === module) {
  const { app, store } = createApp();
  store
    .initialize()
    .then(() => {
      const port = Number(process.env.PORT) || 3000;
      app.listen(port, () => {
        console.log(`HobbyHunt is running at http://localhost:${port}`);
      });
    })
    .catch((error) => {
      console.error("Could not initialize HobbyHunt data:", error);
      process.exitCode = 1;
    });
}

module.exports = { createApp };
