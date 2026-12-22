const categories = [
  { name: "All", emoji: "✳" },
  { name: "Creative", emoji: "✏️" },
  { name: "Outdoors", emoji: "🌿" },
  { name: "Mind & body", emoji: "☀️" },
  { name: "Hands-on", emoji: "🪡" },
  { name: "Music", emoji: "♫" },
  { name: "Food", emoji: "🍋" },
];

const state = {
  hobbies: [],
  view: "discover",
  category: "All",
  query: "",
  sort: "curated",
};

const elements = {
  grid: document.querySelector("#hobby-grid"),
  empty: document.querySelector("#empty-state"),
  search: document.querySelector("#search-input"),
  pills: document.querySelector("#category-pills"),
  sideCategories: document.querySelector("#side-categories"),
  savedCount: document.querySelector("#saved-count"),
  savedPreview: document.querySelector("#saved-preview-list"),
  weeklyTotal: document.querySelector("#weekly-total"),
  weekBars: document.querySelector("#week-bars"),
  title: document.querySelector("#page-title"),
  description: document.querySelector("#page-description"),
  sectionTitle: document.querySelector("#hobby-section-title"),
  caption: document.querySelector("#results-caption"),
  dialog: document.querySelector("#hobby-dialog"),
  form: document.querySelector("#hobby-form"),
  formError: document.querySelector("#form-error"),
  toast: document.querySelector("#toast"),
};

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || `Request failed (${response.status}).`);
  }
  return response.status === 204 ? null : response.json();
}

function savedHobbies() {
  return state.hobbies.filter((hobby) => hobby.saved);
}

function visibleHobbies() {
  const query = state.query.trim().toLowerCase();
  const filtered = state.hobbies.filter((hobby) => {
    const matchesView = state.view !== "saved" || hobby.saved;
    const matchesCategory =
      state.category === "All" || hobby.category === state.category;
    const matchesQuery =
      !query ||
      `${hobby.name} ${hobby.category} ${hobby.description}`
        .toLowerCase()
        .includes(query);
    return matchesView && matchesCategory && matchesQuery;
  });

  if (state.sort === "name") {
    filtered.sort((first, second) => first.name.localeCompare(second.name));
  } else if (state.sort === "time") {
    filtered.sort(
      (first, second) =>
        Number(first.time.match(/\d+/)?.[0] || 999) -
        Number(second.time.match(/\d+/)?.[0] || 999),
    );
  } else if (state.view === "discover") {
    filtered.sort(
      (first, second) =>
        Number(second.saved) - Number(first.saved) ||
        Number(first.isCustom) - Number(second.isCustom),
    );
  }
  return filtered;
}

function renderCategories() {
  elements.pills.innerHTML = categories
    .map(
      ({ name, emoji }) => `
        <button class="category-pill ${state.category === name ? "is-selected" : ""}" data-category="${escapeHtml(name)}">
          <span>${emoji}</span>${escapeHtml(name)}
        </button>
      `,
    )
    .join("");

  elements.sideCategories.innerHTML = categories
    .slice(1)
    .map(
      ({ name, emoji }) => `
        <button class="side-category ${state.category === name ? "is-selected" : ""}" data-category="${escapeHtml(name)}">
          <span>${emoji}</span>${escapeHtml(name)}
        </button>
      `,
    )
    .join("");
}

function hobbyCard(hobby) {
  const categoryClass = hobby.category.toLowerCase().replace(/[^a-z]+/g, "-");
  return `
    <article class="hobby-card">
      <div class="hobby-art art-${escapeHtml(categoryClass)}">
        <span class="art-category">${escapeHtml(hobby.category)}</span>
        <span class="hobby-emoji" aria-hidden="true">${escapeHtml(hobby.emoji)}</span>
        <span class="art-orbit-small" aria-hidden="true"></span>
        <span class="art-sparkle-small" aria-hidden="true">✳</span>
        <button class="bookmark-button ${hobby.saved ? "is-saved" : ""}" data-action="save" data-id="${escapeHtml(hobby.id)}" aria-label="${hobby.saved ? "Remove from" : "Add to"} My hobbies">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-4-6 4V4.8Z" /></svg>
        </button>
        ${hobby.isCustom ? '<span class="custom-badge">YOUR IDEA</span>' : ""}
      </div>
      <div class="hobby-card-body">
        <div class="hobby-card-title-row">
          <h3>${escapeHtml(hobby.name)}</h3>
          <span class="level-dot" aria-label="${escapeHtml(hobby.level)} level"></span>
        </div>
        <p class="hobby-description">${escapeHtml(hobby.description)}</p>
        <div class="hobby-meta">
          <span><span class="meta-icon">◷</span> ${escapeHtml(hobby.time)}</span>
          <span><span class="meta-icon">↗</span> ${escapeHtml(hobby.cost)}</span>
        </div>
        <div class="hobby-card-footer">
          <span class="hobby-level">${escapeHtml(hobby.level)} friendly</span>
          ${
            hobby.saved
              ? `<button class="card-action is-saved-action" data-action="session" data-id="${escapeHtml(hobby.id)}"><span>+</span> Log a moment</button>`
              : `<button class="card-action" data-action="save" data-id="${escapeHtml(hobby.id)}">Add to my list <span>↗</span></button>`
          }
          ${
            hobby.isCustom
              ? `<button class="delete-hobby" data-action="delete" data-id="${escapeHtml(hobby.id)}" aria-label="Remove ${escapeHtml(hobby.name)}">×</button>`
              : ""
          }
        </div>
      </div>
    </article>
  `;
}

function renderCards() {
  const hobbies = visibleHobbies();
  elements.grid.innerHTML = hobbies.map(hobbyCard).join("");
  elements.empty.hidden = hobbies.length !== 0;
  elements.grid.hidden = hobbies.length === 0;

  if (state.view === "saved") {
    elements.sectionTitle.innerHTML = "Your hobbies <span class=\"heading-sparkle\">♡</span>";
    elements.caption.textContent = `${savedHobbies().length} little things on your list.`;
  } else {
    elements.sectionTitle.innerHTML = "A few things to get you going <span class=\"heading-sparkle\">✳</span>";
    elements.caption.textContent =
      state.query || state.category !== "All"
        ? `${hobbies.length} lovely ${hobbies.length === 1 ? "idea" : "ideas"} to explore.`
        : "Picked for curious minds like yours.";
  }
}

function renderWeek() {
  const saved = savedHobbies();
  const weeklyTotal = saved.reduce(
    (total, hobby) => total + hobby.weeklyProgress,
    0,
  );
  elements.weeklyTotal.textContent = weeklyTotal;
  elements.weekBars.innerHTML = saved.length
    ? saved
        .slice(0, 3)
        .map((hobby) => {
          const progress = Math.min(
            100,
            Math.round((hobby.weeklyProgress / hobby.weeklyGoal) * 100),
          );
          return `
            <div class="goal-row">
              <span>${escapeHtml(hobby.name)}</span>
              <span class="goal-count">${hobby.weeklyProgress}/${hobby.weeklyGoal}</span>
              <span class="goal-track"><span style="width:${progress}%"></span></span>
            </div>
          `;
        })
        .join("")
    : '<p class="no-goals">Save a hobby to start your little ritual.</p>';
}

function renderSavedPreview() {
  const saved = savedHobbies().slice(0, 3);
  elements.savedCount.textContent = savedHobbies().length;
  elements.savedPreview.innerHTML = saved.length
    ? saved
        .map(
          (hobby) => `
            <div class="preview-hobby">
              <span class="preview-emoji art-${escapeHtml(hobby.category.toLowerCase().replace(/[^a-z]+/g, "-"))}">${escapeHtml(hobby.emoji)}</span>
              <span class="preview-name">${escapeHtml(hobby.name)}<small>${escapeHtml(hobby.category)}</small></span>
              <button data-action="session" data-id="${escapeHtml(hobby.id)}" aria-label="Log a moment for ${escapeHtml(hobby.name)}" class="preview-session">+</button>
            </div>
          `,
        )
        .join("")
    : '<p class="no-saved">Your next favorite is out there.</p>';
}

function renderNavigation() {
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === state.view);
  });
  if (state.view === "saved") {
    elements.title.innerHTML = "Your <span>kind of fun.</span>";
    elements.description.textContent =
      "A little list of things you want to make time for.";
  } else {
    elements.title.innerHTML = "Find your <span>next thing.</span>";
    elements.description.textContent =
      "The best time to try something new? Whenever you feel like it.";
  }
}

function render() {
  renderNavigation();
  renderCategories();
  renderCards();
  renderWeek();
  renderSavedPreview();
}

let toastTimeout;

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(
    () => elements.toast.classList.remove("is-visible"),
    2800,
  );
}

async function updateHobby(id, action) {
  try {
    let updated;
    if (action === "delete") {
      await request(`/api/hobbies/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      state.hobbies = state.hobbies.filter((hobby) => hobby.id !== id);
      showToast("Removed your idea from the list.");
      render();
      return;
    } else if (action === "save") {
      const hobby = state.hobbies.find((item) => item.id === id);
      updated = await request(`/api/hobbies/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ saved: !hobby.saved }),
      });
      showToast(updated.saved ? "Added to your little list ♡" : "Removed from your list.");
    } else {
      updated = await request(
        `/api/hobbies/${encodeURIComponent(id)}/sessions`,
        { method: "POST" },
      );
      showToast("A little moment, just for you. Nicely done ✨");
    }
    state.hobbies = state.hobbies.map((hobby) =>
      hobby.id === id ? updated : hobby,
    );
    render();
  } catch (error) {
    showToast(error.message);
  }
}

document.addEventListener("click", async (event) => {
  const actionButton = event.target.closest("[data-action]");
  if (actionButton) {
    await updateHobby(actionButton.dataset.id, actionButton.dataset.action);
    return;
  }

  const categoryButton = event.target.closest("[data-category]");
  if (categoryButton) {
    state.category = categoryButton.dataset.category;
    render();
    return;
  }

  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    state.view = viewButton.dataset.view;
    state.category = "All";
    render();
    return;
  }

  if (event.target.closest(".notification-button")) {
    showToast("You’re all caught up. Keep making room for the fun.");
    return;
  }

  if (event.target.closest(".profile-button")) {
    showToast("Welcome to your little corner of curiosity.");
    return;
  }

  if (event.target.closest("[data-open-modal]")) {
    elements.formError.textContent = "";
    elements.dialog.showModal();
  }

  if (event.target.closest(".dialog-close")) {
    elements.dialog.close();
  }
});

elements.search.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderCards();
});

document.querySelector("#sort-select").addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderCards();
});

document.querySelector("#clear-filter").addEventListener("click", () => {
  state.category = "All";
  state.query = "";
  elements.search.value = "";
  render();
});

document.querySelector("#surprise-button").addEventListener("click", () => {
  const suggestions = state.hobbies.filter((hobby) => !hobby.saved);
  if (!suggestions.length) {
    elements.dialog.showModal();
    return;
  }
  const pick = suggestions[Math.floor(Math.random() * suggestions.length)];
  state.query = pick.name;
  state.category = "All";
  state.view = "discover";
  elements.search.value = pick.name;
  render();
  document.querySelector(".hobby-card")?.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
  showToast(`A little nudge toward ${pick.name} ✨`);
});

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.formError.textContent = "";
  const fields = new FormData(elements.form);
  const details = Object.fromEntries(fields.entries());
  try {
    const hobby = await request("/api/hobbies", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(details),
    });
    state.hobbies.push(hobby);
    elements.form.reset();
    elements.form.elements.emoji.value = "✨";
    elements.dialog.close();
    state.view = "saved";
    state.category = "All";
    state.query = "";
    elements.search.value = "";
    render();
    showToast("Your new idea is on the list ♡");
  } catch (error) {
    elements.formError.textContent = error.message;
  }
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    elements.search.focus();
  }
  if (event.key === "Escape" && elements.dialog.open) {
    elements.dialog.close();
  }
});

async function start() {
  try {
    state.hobbies = await request("/api/hobbies");
    render();
  } catch (error) {
    showToast(error.message);
    elements.grid.hidden = true;
    elements.empty.hidden = false;
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("HobbyHunt offline support could not start:", error);
    });
  }
}

start();
