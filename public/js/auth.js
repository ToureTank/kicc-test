(() => {
  const SESSION_KEY = "ohanasikagawa-session";
  const authView = document.getElementById("auth-view");
  const pendingView = document.getElementById("pending-view");
  const boardView = document.getElementById("board-view");
  const signoutButton = document.getElementById("signout-button");
  const authMessage = document.getElementById("auth-message");
  let session = readSession();
  let currentProfile = null;
  let refreshPromise = null;

  function readSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
  }

  function saveSession(next) {
    session = next;
    if (next) sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else sessionStorage.removeItem(SESSION_KEY);
  }

  function showMessage(element, message, isError = false) {
    element.textContent = message || "";
    element.classList.toggle("error", Boolean(isError));
  }

  async function rawApi(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    });
    const data = response.status === 204 ? null : await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data && data.error ? data.error : window.getMessage("unexpected"));
      error.status = response.status;
      throw error;
    }
    return data;
  }

  async function refreshSession() {
    if (!session || !session.refresh_token) throw new Error(window.getMessage("signInRequired"));
    if (refreshPromise) return refreshPromise;
    refreshPromise = rawApi("/api/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken: session.refresh_token }),
    }).then((data) => {
      saveSession({ ...data.session, expires_at: Date.now() + data.session.expires_in * 1000 });
      return session;
    }).catch((error) => {
      saveSession(null);
      throw error;
    }).finally(() => { refreshPromise = null; });
    return refreshPromise;
  }

  async function api(path, options = {}) {
    if (!session || !session.access_token) throw new Error(window.getMessage("signInRequired"));
    if (session.expires_at && Date.now() > session.expires_at - 60000) await refreshSession();
    const send = () => rawApi(path, {
      ...options,
      headers: { Authorization: `Bearer ${session.access_token}`, ...(options.headers || {}) },
    });
    try {
      return await send();
    } catch (error) {
      if (error.status !== 401) throw error;
      await refreshSession();
      return send();
    }
  }

  function setView(view) {
    authView.classList.toggle("hidden", view !== "auth");
    pendingView.classList.toggle("hidden", view !== "pending");
    boardView.classList.toggle("hidden", view !== "board");
    signoutButton.classList.toggle("hidden", view === "auth");
  }

  function renderAccessMessage() {
    const disabled = currentProfile && currentProfile.status === "disabled";
    document.querySelector("#pending-view h1").textContent = disabled
      ? window.getMessage("disabledTitle")
      : window.getMessage("pendingTitle");
    document.querySelector("#pending-view p:not(.eyebrow)").textContent = disabled
      ? window.getMessage("disabledText")
      : window.getMessage("pendingText");
    document.getElementById("pending-refresh").classList.toggle("hidden", Boolean(disabled));
  }

  rawApi("/api/config").then((config) => {
    if (!config.signupEnabled) {
      document.getElementById("signup-tab").classList.add("hidden");
      document.getElementById("signup-form").classList.add("hidden");
    }
  }).catch(() => {
    document.getElementById("signup-tab").classList.add("hidden");
    document.getElementById("signup-form").classList.add("hidden");
    showMessage(authMessage, "Account setup is temporarily unavailable. Please try again later.", true);
  });

  async function loadIdentity() {
    const data = await api("/api/auth/me");
    currentProfile = data.profile;
    if (!data.profile || data.profile.status !== "approved") {
      setView("pending");
      renderAccessMessage();
      window.dispatchEvent(new CustomEvent("profileloaded", { detail: { profile: currentProfile } }));
      return;
    }
    setView("board");
    window.dispatchEvent(new CustomEvent("profileloaded", { detail: { profile: currentProfile } }));
    await window.loadBoard();
  }

  async function enterSession(nextSession) {
    saveSession({
      ...nextSession,
      expires_at: Date.now() + (nextSession.expires_in || 3600) * 1000,
    });
    showMessage(authMessage, "");
    await loadIdentity();
  }

  document.getElementById("signin-tab").addEventListener("click", () => {
    document.getElementById("signin-tab").classList.add("active");
    document.getElementById("signin-tab").setAttribute("aria-selected", "true");
    document.getElementById("signup-tab").classList.remove("active");
    document.getElementById("signup-tab").setAttribute("aria-selected", "false");
    document.getElementById("signin-form").classList.remove("hidden");
    document.getElementById("signup-form").classList.add("hidden");
    showMessage(authMessage, "");
  });

  document.getElementById("signup-tab").addEventListener("click", () => {
    document.getElementById("signup-tab").classList.add("active");
    document.getElementById("signup-tab").setAttribute("aria-selected", "true");
    document.getElementById("signin-tab").classList.remove("active");
    document.getElementById("signin-tab").setAttribute("aria-selected", "false");
    document.getElementById("signup-form").classList.remove("hidden");
    document.getElementById("signin-form").classList.add("hidden");
    showMessage(authMessage, "");
  });

  document.getElementById("signin-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    try {
      const data = await rawApi("/api/auth/signin", {
        method: "POST",
        body: JSON.stringify({
          email: form.elements.email.value,
          password: form.elements.password.value,
        }),
      });
      form.reset();
      await enterSession(data.session);
    } catch (error) {
      showMessage(authMessage, error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById("signup-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    try {
      const data = await rawApi("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          displayName: form.elements.displayName.value,
          email: form.elements.email.value,
          password: form.elements.password.value,
        }),
      });
      form.reset();
      if (!data.session) {
        showMessage(authMessage, data.message || "Check your email to continue.");
        return;
      }
      await enterSession(data.session);
    } catch (error) {
      showMessage(authMessage, error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  signoutButton.addEventListener("click", async () => {
    let remoteSignoutFailed = false;
    try {
      if (session) {
        await rawApi("/api/auth/signout", {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
      }
    } catch {
      remoteSignoutFailed = true;
    }
    saveSession(null);
    currentProfile = null;
    window.currentProfile = null;
    setView("auth");
    window.dispatchEvent(new CustomEvent("profileloaded", { detail: { profile: null } }));
    showMessage(
      authMessage,
      remoteSignoutFailed
        ? "Signed out on this device. Remote sign-out could not be confirmed."
        : "You have signed out.",
      remoteSignoutFailed,
    );
  });

  document.getElementById("pending-refresh").addEventListener("click", async () => {
    try {
      await loadIdentity();
    } catch (error) {
      showMessage(document.querySelector("#pending-view p:not(.eyebrow)"), error.message, true);
    }
  });

  window.addEventListener("profileloaded", (event) => {
    window.currentProfile = event.detail.profile;
  });
  window.addEventListener("languagechange", () => {
    if (!pendingView.classList.contains("hidden")) renderAccessMessage();
  });
  window.apiRequest = api;
  window.showStatus = showMessage;
  window.addEventListener("DOMContentLoaded", async () => {
    if (!session) return;
    try {
      await loadIdentity();
    } catch {
      saveSession(null);
      setView("auth");
    }
  });
})();
