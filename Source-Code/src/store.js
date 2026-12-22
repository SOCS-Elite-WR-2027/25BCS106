const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const seedHobbies = [
  {
    id: "film-photography",
    name: "Film photography",
    category: "Creative",
    description: "Slow down, chase the light, and make every frame count.",
    emoji: "📷",
    time: "A few hours",
    cost: "$$",
    level: "Beginner",
    saved: true,
    isCustom: false,
    sessions: 3,
    weeklyProgress: 1,
    weeklyGoal: 2,
  },
  {
    id: "urban-gardening",
    name: "Urban gardening",
    category: "Outdoors",
    description: "Turn a sunny windowsill into your own little green world.",
    emoji: "🌱",
    time: "20 min / day",
    cost: "$",
    level: "Beginner",
    saved: true,
    isCustom: false,
    sessions: 8,
    weeklyProgress: 2,
    weeklyGoal: 3,
  },
  {
    id: "ceramics",
    name: "Ceramics",
    category: "Hands-on",
    description: "Get your hands messy and shape something one of a kind.",
    emoji: "🏺",
    time: "2–3 hours",
    cost: "$$",
    level: "Beginner",
    saved: false,
    isCustom: false,
    sessions: 1,
    weeklyProgress: 0,
    weeklyGoal: 1,
  },
  {
    id: "bouldering",
    name: "Bouldering",
    category: "Outdoors",
    description: "Solve playful climbing puzzles, one hold at a time.",
    emoji: "🧗",
    time: "1–2 hours",
    cost: "$$",
    level: "Beginner",
    saved: true,
    isCustom: false,
    sessions: 6,
    weeklyProgress: 2,
    weeklyGoal: 2,
  },
  {
    id: "watercolor",
    name: "Watercolor",
    category: "Creative",
    description: "Find a little calm in color, water, and happy accidents.",
    emoji: "🎨",
    time: "30 min",
    cost: "$",
    level: "Beginner",
    saved: false,
    isCustom: false,
    sessions: 0,
    weeklyProgress: 0,
    weeklyGoal: 2,
  },
  {
    id: "birdwatching",
    name: "Birdwatching",
    category: "Outdoors",
    description: "Discover the tiny, feathered stories happening overhead.",
    emoji: "🐦",
    time: "An easy walk",
    cost: "Free",
    level: "Beginner",
    saved: false,
    isCustom: false,
    sessions: 2,
    weeklyProgress: 0,
    weeklyGoal: 1,
  },
  {
    id: "pottery-painting",
    name: "Pottery painting",
    category: "Hands-on",
    description: "Make the everyday a little brighter with your own designs.",
    emoji: "🖌️",
    time: "1–2 hours",
    cost: "$$",
    level: "Beginner",
    saved: false,
    isCustom: false,
    sessions: 0,
    weeklyProgress: 0,
    weeklyGoal: 1,
  },
  {
    id: "yoga",
    name: "Morning yoga",
    category: "Mind & body",
    description: "A few mindful stretches to start your day feeling good.",
    emoji: "🧘",
    time: "15–30 min",
    cost: "Free",
    level: "Beginner",
    saved: false,
    isCustom: false,
    sessions: 12,
    weeklyProgress: 0,
    weeklyGoal: 3,
  },
  {
    id: "guitar",
    name: "Guitar",
    category: "Music",
    description: "Learn a few chords and find your own rhythm.",
    emoji: "🎸",
    time: "20 min",
    cost: "$$",
    level: "Beginner",
    saved: false,
    isCustom: false,
    sessions: 4,
    weeklyProgress: 0,
    weeklyGoal: 2,
  },
  {
    id: "sourdough",
    name: "Sourdough baking",
    category: "Food",
    description: "Mix, fold, and bake a loaf that is unmistakably yours.",
    emoji: "🍞",
    time: "A weekend",
    cost: "$",
    level: "Intermediate",
    saved: false,
    isCustom: false,
    sessions: 0,
    weeklyProgress: 0,
    weeklyGoal: 1,
  },
];

const oneWeekAgo = () => Date.now() - 7 * 24 * 60 * 60 * 1000;

function recentSeedDates(count) {
  const now = Date.now();
  return Array.from(
    { length: count },
    (_value, index) => new Date(now - index * 24 * 60 * 60 * 1000).toISOString(),
  );
}

function normalizeHobby(hobby) {
  const sessionDates = Array.isArray(hobby.sessionDates)
    ? hobby.sessionDates
    : recentSeedDates(Number.isInteger(hobby.weeklyProgress) ? hobby.weeklyProgress : 0);
  const recentSessions = sessionDates.filter((date) => {
    const timestamp = Date.parse(date);
    return Number.isFinite(timestamp) && timestamp >= oneWeekAgo();
  });

  return {
    ...hobby,
    sessions: Number.isInteger(hobby.sessions) ? hobby.sessions : 0,
    weeklyGoal: Number.isInteger(hobby.weeklyGoal) && hobby.weeklyGoal > 0
      ? hobby.weeklyGoal
      : 1,
    sessionDates: recentSessions,
    weeklyProgress: recentSessions.length,
  };
}

function createStore(dataFile) {
  let hobbies = [];
  let writeQueue = Promise.resolve();

  async function persist() {
    const directory = path.dirname(dataFile);
    await fs.mkdir(directory, { recursive: true });
    const temporaryFile = `${dataFile}.${process.pid}.tmp`;
    await fs.writeFile(temporaryFile, `${JSON.stringify(hobbies, null, 2)}\n`, "utf8");
    await fs.rename(temporaryFile, dataFile);
  }

  function save() {
    const write = writeQueue.then(persist);
    writeQueue = write.catch(() => {});
    return write;
  }

  function find(id) {
    return hobbies.find((hobby) => hobby.id === id);
  }

  return {
    async initialize() {
      try {
        const content = await fs.readFile(dataFile, "utf8");
        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed)) {
          throw new Error("Hobby data must be a JSON array.");
        }
        hobbies = parsed.map(normalizeHobby);
      } catch (error) {
        if (error.code !== "ENOENT") {
          throw error;
        }
        hobbies = seedHobbies.map(normalizeHobby);
        await persist();
      }
    },

    async list() {
      await writeQueue;
      return structuredClone(hobbies);
    },

    async add(details) {
      const hobby = {
        id: randomUUID(),
        ...details,
        saved: true,
        isCustom: true,
        sessions: 0,
        weeklyProgress: 0,
        weeklyGoal: 1,
      };
      hobbies.push(hobby);
      await save();
      return structuredClone(hobby);
    },

    async setSaved(id, saved) {
      const hobby = find(id);
      if (!hobby) {
        return null;
      }
      hobby.saved = saved;
      await save();
      return structuredClone(hobby);
    },

    async logSession(id) {
      const hobby = find(id);
      if (!hobby) {
        return null;
      }
      hobby.sessions += 1;
      hobby.sessionDates = hobby.sessionDates.filter(
        (date) => Date.parse(date) >= oneWeekAgo(),
      );
      hobby.sessionDates.push(new Date().toISOString());
      hobby.weeklyProgress = hobby.sessionDates.length;
      await save();
      return structuredClone(hobby);
    },

    async removeCustom(id) {
      const index = hobbies.findIndex((hobby) => hobby.id === id);
      if (index === -1) {
        return "not-found";
      }
      if (!hobbies[index].isCustom) {
        return "not-custom";
      }
      hobbies.splice(index, 1);
      await save();
      return "deleted";
    },
  };
}

module.exports = { createStore };
