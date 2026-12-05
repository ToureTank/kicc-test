(() => {
  const list = document.getElementById("post-list");
  const postForm = document.getElementById("post-form");
  const postInput = document.getElementById("post-content");
  const postMessage = document.getElementById("post-message");
  const postTotal = document.getElementById("post-total");
  const adminPanel = document.getElementById("admin-panel");
  const adminList = document.getElementById("admin-list");
  let postsCache = [];
  let currentFilter = "all";
  let activeProfileId = null;

  function formatDate(value) {
    const language = localStorage.getItem("ohanasikagawa-language") || "en";
    return new Intl.DateTimeFormat(language === "ja" ? "ja-JP" : "en", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  function makePost(post) {
    const card = document.createElement("article");
    card.className = "post-card";
    const meta = document.createElement("div");
    meta.className = "post-meta";
    const author = document.createElement("div");
    author.className = "author";
    const avatar = document.createElement("span");
    avatar.className = "avatar";
    const name = post.profiles && post.profiles.display_name ? post.profiles.display_name : "Member";
    avatar.textContent = Array.from(name.trim())[0] || "?";
    const identity = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = name;
    const time = document.createElement("time");
    time.dateTime = post.created_at;
    time.textContent = formatDate(post.created_at);
    identity.append(strong, time);
    author.append(avatar, identity);
    meta.append(author);

    if (window.currentProfile && (window.currentProfile.id === post.author_id || window.currentProfile.role === "admin")) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-button";
      remove.textContent = window.getMessage("delete");
      remove.setAttribute("aria-label", `Delete message by ${name}`);
      remove.addEventListener("click", () => deletePost(post.id, remove));
      meta.append(remove);
    }

    const content = document.createElement("p");
    content.className = "post-content";
    content.textContent = post.content;
    card.append(meta, content);
    if (post.location_area) {
      const location = document.createElement("span");
      location.className = "post-location";
      location.textContent = `⌖ ${post.location_area}`;
      card.append(location);
    }
    return card;
  }

  function renderPosts() {
    const visiblePosts = postsCache;
    list.replaceChildren();
    postTotal.textContent = `${visiblePosts.length}`;
    if (!visiblePosts.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = currentFilter === "mine"
        ? window.getMessage("emptyMine")
        : window.getMessage("emptyPosts");
      list.append(empty);
      return;
    }
    visiblePosts.forEach((post) => list.append(makePost(post)));
  }

  async function loadBoard() {
    try {
      const data = await window.apiRequest(`/api/posts?scope=${currentFilter}`);
      postsCache = data.posts;
      renderPosts();
    } catch (error) {
      list.replaceChildren();
      const message = document.createElement("p");
      message.className = "empty-state";
      message.textContent = error.message;
      list.append(message);
    }
  }

  async function deletePost(id, button) {
    if (!window.confirm(window.getMessage("deleteConfirm"))) return;
    button.disabled = true;
    try {
      await window.apiRequest(`/api/posts/${encodeURIComponent(id)}`, { method: "DELETE" });
      await loadBoard();
    } catch (error) {
      button.disabled = false;
      window.showStatus(postMessage, error.message, true);
    }
  }

  postForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = postForm.querySelector("button[type=submit]");
    button.disabled = true;
    window.showStatus(postMessage, "");
    try {
      await window.apiRequest("/api/posts", {
        method: "POST",
        body: JSON.stringify({
          content: postInput.value,
          locationArea: window.getLocationLabel(),
        }),
      });
      postForm.reset();
      document.getElementById("character-count").textContent = "0 / 2000";
      window.clearLocationLabel();
      await loadBoard();
      window.showStatus(postMessage, window.getMessage("posted"));
    } catch (error) {
      window.showStatus(postMessage, error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  postInput.addEventListener("input", () => {
    document.getElementById("character-count").textContent = `${postInput.value.length} / 2000`;
  });
  document.getElementById("refresh-button").addEventListener("click", loadBoard);
  document.getElementById("all-posts-filter").addEventListener("click", (event) => {
    currentFilter = "all";
    event.currentTarget.classList.add("active");
    event.currentTarget.setAttribute("aria-pressed", "true");
    document.getElementById("my-posts-filter").classList.remove("active");
    document.getElementById("my-posts-filter").setAttribute("aria-pressed", "false");
    loadBoard();
  });
  document.getElementById("my-posts-filter").addEventListener("click", (event) => {
    currentFilter = "mine";
    event.currentTarget.classList.add("active");
    event.currentTarget.setAttribute("aria-pressed", "true");
    document.getElementById("all-posts-filter").classList.remove("active");
    document.getElementById("all-posts-filter").setAttribute("aria-pressed", "false");
    loadBoard();
  });

  async function loadAdminProfiles() {
    try {
      const data = await window.apiRequest("/api/admin/profiles");
      adminList.replaceChildren();
      if (!data.profiles.length) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = window.getMessage("noAccounts");
        adminList.append(empty);
      }
      data.profiles.forEach((profile) => {
        const row = document.createElement("div");
        row.className = "admin-user";
        const identity = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = profile.display_name;
        const status = document.createElement("small");
        const statusText = profile.status === "pending" && localStorage.getItem("ohanasikagawa-language") === "ja"
          ? window.getMessage("pendingStatus")
          : profile.status;
        status.textContent = `${statusText} · ${formatDate(profile.created_at)}`;
        identity.append(name, status);
        const actions = document.createElement("div");
        actions.className = "admin-user-actions";
        if (profile.status === "pending") {
          const approve = document.createElement("button");
          approve.className = "button button-primary";
          approve.type = "button";
          approve.textContent = window.getMessage("approve");
          approve.addEventListener("click", () => updateStatus(profile.id, "approved"));
          actions.append(approve);
        }
        if (profile.status !== "disabled" && profile.id !== window.currentProfile.id) {
          const disable = document.createElement("button");
          disable.className = "button button-quiet";
          disable.type = "button";
          disable.textContent = window.getMessage("disable");
          disable.addEventListener("click", () => updateStatus(profile.id, "disabled"));
          actions.append(disable);
        }
        if (profile.status === "disabled") {
          const enable = document.createElement("button");
          enable.className = "button button-secondary";
          enable.type = "button";
          enable.textContent = window.getMessage("reenable");
          enable.addEventListener("click", () => updateStatus(profile.id, "approved"));
          actions.append(enable);
        }
        if (!actions.childElementCount) {
          const label = document.createElement("small");
          label.textContent = profile.role;
          actions.append(label);
        }
        row.append(identity, actions);
        adminList.append(row);
      });
    } catch (error) {
      adminList.textContent = error.message;
    }
  }

  async function updateStatus(id, status) {
    try {
      await window.apiRequest(`/api/admin/profiles/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadAdminProfiles();
    } catch (error) {
      window.showStatus(postMessage, error.message, true);
    }
  }

  document.getElementById("admin-refresh").addEventListener("click", loadAdminProfiles);
  window.addEventListener("profileloaded", (event) => {
    const profile = event.detail.profile;
    const profileId = profile ? profile.id : null;
    if (activeProfileId !== profileId) {
      activeProfileId = profileId;
      postsCache = [];
      list.replaceChildren();
      currentFilter = "all";
      document.getElementById("all-posts-filter").classList.add("active");
      document.getElementById("all-posts-filter").setAttribute("aria-pressed", "true");
      document.getElementById("my-posts-filter").classList.remove("active");
      document.getElementById("my-posts-filter").setAttribute("aria-pressed", "false");
    }
    const isAdmin = profile && profile.status === "approved" && profile.role === "admin";
    adminPanel.classList.toggle("hidden", !isAdmin);
    if (isAdmin) loadAdminProfiles();
  });
  window.addEventListener("languagechange", renderPosts);
  window.loadBoard = loadBoard;
})();
