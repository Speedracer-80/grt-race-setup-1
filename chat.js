(() => {
  "use strict";

  const VERSION = "2026.12.11.2";
  const HOST_SESSION_KEY = "morris-racing-auth-session";
  if (window.__MORRIS_RACING_CHAT_VERSION__) return;
  window.__MORRIS_RACING_CHAT_VERSION__ = VERSION;

  const state = {
    client: null,
    user: null,
    profiles: [],
    selectedProfileId: null,
    messages: new Map(),
    profileCache: new Map(),
    channel: null,
    pollTimer: null,
    unread: 0,
    open: false,
    sending: false,
    authPollTimer: null,
    previousPageButton: null,
  };

  const palette = ["#7c3aed", "#f97316", "#eab308", "#a855f7", "#ea580c", "#6d28d9"];
  const $ = (selector, parent = document) => parent.querySelector(selector);

  function createInterface() {
    const root = document.createElement("div");
    root.id = "morris-chat-root";
    root.innerHTML = `
      <button id="morris-chat-launcher" type="button" aria-label="Open Morris Racing communication page" aria-haspopup="dialog">
        <span class="morris-chat-launcher-icon" aria-hidden="true">💬</span>
        <span class="morris-chat-launcher-label">Community Chat</span>
        <span id="morris-chat-badge" class="morris-chat-badge" hidden>0</span>
      </button>

      <section id="morris-chat-panel" class="morris-chat-panel" role="dialog" aria-modal="true" aria-labelledby="morris-chat-title" hidden>
        <header class="morris-chat-header">
          <div>
            <p class="morris-chat-kicker">COMMUNICATION</p>
            <h2 id="morris-chat-title">Community Chat</h2>
          </div>
          <button id="morris-chat-close" class="morris-chat-icon-button" type="button" aria-label="Close chat">×</button>
        </header>

        <div id="morris-chat-profile-bar" class="morris-chat-profile-bar">
          <label for="morris-chat-profile">Chat as</label>
          <select id="morris-chat-profile" aria-label="Select driver profile"></select>
          <button id="morris-chat-rename" type="button" class="morris-chat-small-button">Edit name</button>
        </div>

        <div id="morris-chat-status" class="morris-chat-status" role="status" aria-live="polite">Connecting…</div>
        <div id="morris-chat-messages" class="morris-chat-messages" role="log" aria-live="polite" aria-relevant="additions"></div>

        <form id="morris-chat-form" class="morris-chat-composer">
          <label class="sr-only" for="morris-chat-input">Message</label>
          <textarea id="morris-chat-input" maxlength="500" rows="2" placeholder="Message everyone…" disabled></textarea>
          <div class="morris-chat-composer-row">
            <span id="morris-chat-count" aria-live="polite">0 / 500</span>
            <button id="morris-chat-send" type="submit" disabled>Send</button>
          </div>
        </form>
      </section>
    `;
    document.body.appendChild(root);

    const refs = {
      root,
      launcher: $("#morris-chat-launcher", root),
      badge: $("#morris-chat-badge", root),
      panel: $("#morris-chat-panel", root),
      close: $("#morris-chat-close", root),
      profileBar: $("#morris-chat-profile-bar", root),
      profile: $("#morris-chat-profile", root),
      rename: $("#morris-chat-rename", root),
      status: $("#morris-chat-status", root),
      messages: $("#morris-chat-messages", root),
      form: $("#morris-chat-form", root),
      input: $("#morris-chat-input", root),
      count: $("#morris-chat-count", root),
      send: $("#morris-chat-send", root),
      navButton: null,
      navBadge: null,
    };

    const nav = document.querySelector(".bottom-nav");
    if (nav) {
      const navButton = document.createElement("button");
      navButton.id = "morris-chat-nav-button";
      navButton.className = "nav-btn";
      navButton.type = "button";
      navButton.dataset.morrisChatNav = "true";
      navButton.setAttribute("aria-label", "Open Community Chat");
      navButton.setAttribute("aria-haspopup", "dialog");
      navButton.setAttribute("aria-controls", "morris-chat-panel");
      navButton.setAttribute("aria-expanded", "false");
      navButton.innerHTML = '<span aria-hidden="true">💬</span>Chat<b class="morris-chat-nav-badge" hidden>0</b>';
      nav.appendChild(navButton);
      nav.classList.add("morris-chat-nav-ready");
      refs.navButton = navButton;
      refs.navBadge = navButton.querySelector(".morris-chat-nav-badge");
      refs.launcher.hidden = true;
    }

    refs.launcher.addEventListener("click", () => setOpen(true));
    refs.navButton?.addEventListener("click", () => setOpen(true));
    refs.close.addEventListener("click", () => setOpen(false));
    refs.panel.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });
    refs.profile.addEventListener("change", () => {
      state.selectedProfileId = Number(refs.profile.value);
      if (state.user) localStorage.setItem(`morris-chat-profile:${state.user.id}`, String(state.selectedProfileId));
    });
    refs.rename.addEventListener("click", renameSelectedProfile);
    refs.input.addEventListener("input", () => {
      refs.count.textContent = `${refs.input.value.length} / 500`;
    });
    refs.input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        refs.form.requestSubmit();
      }
    });
    refs.form.addEventListener("submit", sendMessage);
    refs.messages.addEventListener("click", handleMessageAction);

    return refs;
  }

  const ui = createInterface();

  function setOpen(open) {
    if (open && !state.open) {
      state.previousPageButton = document.querySelector(".bottom-nav .nav-btn.active:not(#morris-chat-nav-button)");
    }
    state.open = open;
    ui.panel.hidden = !open;
    ui.launcher.setAttribute("aria-expanded", String(open));
    ui.navButton?.setAttribute("aria-expanded", String(open));
    if (ui.navButton) {
      if (open) {
        document.querySelectorAll(".bottom-nav .nav-btn").forEach((button) => button.classList.toggle("active", button === ui.navButton));
      } else {
        ui.navButton.classList.remove("active");
        const activePage = document.querySelector(".page.active");
        const pageName = activePage?.id?.replace(/Page$/, "");
        const restore = state.previousPageButton?.isConnected
          ? state.previousPageButton
          : (pageName ? document.querySelector(`.bottom-nav .nav-btn[data-page="${pageName}"]`) : null);
        restore?.classList.add("active");
        state.previousPageButton = null;
      }
    }
    document.documentElement.classList.toggle("morris-chat-open", open);
    if (open) {
      state.unread = 0;
      updateBadge();
      requestAnimationFrame(() => {
        scrollToLatest(false);
        (state.user ? ui.input : ui.close).focus();
      });
    } else {
      (ui.navButton || ui.launcher).focus();
    }
  }

  function setStatus(message, type = "info") {
    ui.status.textContent = message;
    ui.status.dataset.type = type;
    ui.status.hidden = !message;
  }

  function updateBadge() {
    ui.badge.hidden = state.unread < 1;
    ui.badge.textContent = state.unread > 99 ? "99+" : String(state.unread);
    if (ui.navBadge) {
      ui.navBadge.hidden = state.unread < 1;
      ui.navBadge.textContent = state.unread > 99 ? "99+" : String(state.unread);
    }
  }

  function setComposerEnabled(enabled) {
    ui.input.disabled = !enabled;
    ui.send.disabled = !enabled || state.sending;
    ui.profile.disabled = !enabled;
    ui.rename.disabled = !enabled;
  }

  function getConfig() {
    const sources = [window.MORRIS_CONFIG, window.MORRIS_RACING_CONFIG, window.morrisConfig].filter(Boolean);
    for (const config of sources) {
      const url = config.SUPABASE_URL || config.supabaseUrl || config.url;
      const key = config.SUPABASE_ANON_KEY || config.SUPABASE_PUBLISHABLE_KEY || config.supabaseAnonKey || config.publishableKey || config.key;
      if (typeof url === "string" && typeof key === "string" && url.trim() && key.trim()) {
        return { url: url.trim().replace(/\/$/, ""), key: key.trim() };
      }
    }
    return null;
  }

  function findExistingClient() {
    const candidates = [
      window.morrisSupabase,
      window.morrisRacingSupabase,
      window.supabaseClient,
      window.sbClient,
      window.supabase,
    ];
    return candidates.find((candidate) => candidate && candidate.auth && typeof candidate.auth.getSession === "function" && typeof candidate.from === "function") || null;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (window.supabase && typeof window.supabase.createClient === "function") return resolve();
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  async function resolveClient() {
    const existing = findExistingClient();
    if (existing) return existing;

    const config = getConfig();
    if (!config) throw new Error("Morris Racing cloud configuration was not found.");

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8/dist/umd/supabase.js");
    }
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      throw new Error("The Supabase connection library could not be loaded.");
    }

    const client = window.supabase.createClient(config.url, config.key, {
      auth: {
        storageKey: HOST_SESSION_KEY,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: { headers: { "X-Client-Info": `morris-racing-chat/${VERSION}` } },
    });
    window.morrisChatSupabase = client;
    return client;
  }

  function firstText(record, keys) {
    for (const key of keys) {
      const value = record && record[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    return "";
  }

  function colorFor(value) {
    let hash = 0;
    for (const char of String(value)) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
    return palette[Math.abs(hash) % palette.length];
  }

  async function ensureProfiles() {
    const detectedAccountName = firstText(state.user.user_metadata || {}, ["display_name", "full_name", "name"]) ||
      (state.user.email ? state.user.email.split("@")[0] : "Racer");
    const accountName = detectedAccountName.trim().length >= 2 ? detectedAccountName.trim() : "Racer";
    const desired = [{
      user_id: state.user.id,
      driver_ref: "account",
      display_name: accountName.slice(0, 40),
      avatar_color: colorFor(state.user.id),
    }];

    try {
      const { data: drivers, error } = await state.client.from("drivers").select("*").limit(100);
      if (!error && Array.isArray(drivers)) {
        drivers.forEach((driver, index) => {
          const name = firstText(driver, ["display_name", "driver_name", "full_name", "name", "nickname"]);
          if (name.length < 2) return;
          const refValue = driver.id ?? driver.driver_id ?? index;
          desired.push({
            user_id: state.user.id,
            driver_ref: `driver:${String(refValue)}`,
            display_name: name.slice(0, 40),
            avatar_color: colorFor(String(refValue)),
          });
        });
      }
    } catch (_) {
      // The account profile remains available if the host app has no drivers table.
    }

    const { data: existing, error: existingError } = await state.client
      .from("chat_profiles")
      .select("id,user_id,driver_ref,display_name,avatar_color")
      .eq("user_id", state.user.id);
    if (existingError) throw existingError;

    const refs = new Set((existing || []).map((item) => item.driver_ref));
    const missing = desired.filter((item) => !refs.has(item.driver_ref));
    if (missing.length) {
      const { error: insertError } = await state.client.from("chat_profiles").insert(missing);
      if (insertError) throw insertError;
    }

    const { data: profiles, error } = await state.client
      .from("chat_profiles")
      .select("id,user_id,driver_ref,display_name,avatar_color")
      .eq("user_id", state.user.id)
      .order("display_name", { ascending: true });
    if (error) throw error;

    state.profiles = profiles || [];
    state.profiles.forEach((profile) => state.profileCache.set(profile.id, profile));
    renderProfileOptions();
  }

  function renderProfileOptions() {
    ui.profile.replaceChildren();
    state.profiles.forEach((profile) => {
      const option = document.createElement("option");
      option.value = String(profile.id);
      option.textContent = profile.driver_ref === "account" ? `${profile.display_name} (account)` : profile.display_name;
      ui.profile.appendChild(option);
    });

    const saved = state.user ? Number(localStorage.getItem(`morris-chat-profile:${state.user.id}`)) : 0;
    const selected = state.profiles.find((profile) => profile.id === saved) ||
      state.profiles.find((profile) => profile.driver_ref !== "account") ||
      state.profiles[0];
    state.selectedProfileId = selected ? selected.id : null;
    if (selected) ui.profile.value = String(selected.id);
  }

  async function renameSelectedProfile() {
    const selected = state.profiles.find((profile) => profile.id === state.selectedProfileId);
    if (!selected) return;
    const entered = window.prompt("Chat display name (2–40 characters):", selected.display_name);
    if (entered === null) return;
    const name = entered.trim().replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 40) {
      setStatus("Display name must be 2–40 characters.", "error");
      return;
    }
    const { data, error } = await state.client
      .from("chat_profiles")
      .update({ display_name: name })
      .eq("id", selected.id)
      .eq("user_id", state.user.id)
      .select("id,user_id,driver_ref,display_name,avatar_color")
      .single();
    if (error) {
      setStatus(`Could not update the chat name: ${friendlyError(error)}`, "error");
      return;
    }
    Object.assign(selected, data);
    state.profileCache.set(data.id, data);
    renderProfileOptions();
    ui.profile.value = String(data.id);
    state.selectedProfileId = data.id;
    renderMessages();
    setStatus("Chat name updated.", "success");
    window.setTimeout(() => setStatus(""), 1800);
  }

  async function loadMessages({ quiet = false } = {}) {
    if (!state.client || !state.user) return;
    const { data, error } = await state.client
      .from("chat_messages")
      .select("id,user_id,profile_id,body,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) {
      if (!quiet) setStatus(`Messages could not load: ${friendlyError(error)}`, "error");
      return;
    }

    const rows = (data || []).reverse();
    const profileIds = [...new Set(rows.map((row) => row.profile_id).filter(Boolean))];
    if (profileIds.length) {
      const { data: profiles } = await state.client
        .from("chat_profiles")
        .select("id,display_name,avatar_color")
        .in("id", profileIds);
      (profiles || []).forEach((profile) => state.profileCache.set(profile.id, profile));
    }

    rows.forEach((row) => state.messages.set(row.id, row));
    const keep = new Set(rows.map((row) => row.id));
    for (const id of state.messages.keys()) if (!keep.has(id)) state.messages.delete(id);
    renderMessages();
    if (!quiet) setStatus("");
  }

  function messageElement(message) {
    const mine = message.user_id === state.user?.id;
    const profile = state.profileCache.get(message.profile_id) || { display_name: "Racer", avatar_color: "#7c3aed" };
    const article = document.createElement("article");
    article.className = `morris-chat-message${mine ? " is-mine" : ""}`;
    article.dataset.messageId = String(message.id);

    const avatar = document.createElement("div");
    avatar.className = "morris-chat-avatar";
    avatar.style.setProperty("--avatar-color", profile.avatar_color || "#7c3aed");
    avatar.textContent = (profile.display_name || "R").trim().charAt(0).toUpperCase();
    avatar.setAttribute("aria-hidden", "true");

    const content = document.createElement("div");
    content.className = "morris-chat-message-content";
    const meta = document.createElement("div");
    meta.className = "morris-chat-message-meta";
    const name = document.createElement("strong");
    name.textContent = mine ? `${profile.display_name} · You` : profile.display_name;
    const time = document.createElement("time");
    const date = new Date(message.created_at);
    time.dateTime = message.created_at;
    time.textContent = Number.isNaN(date.getTime()) ? "" : date.toLocaleString([], {
      month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
    });
    meta.append(name, time);

    const bubble = document.createElement("div");
    bubble.className = "morris-chat-bubble";
    bubble.textContent = message.body;
    content.append(meta, bubble);

    if (mine) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "morris-chat-delete";
      remove.dataset.action = "delete";
      remove.textContent = "Delete";
      remove.setAttribute("aria-label", "Delete this message");
      content.appendChild(remove);
    }

    article.append(avatar, content);
    return article;
  }

  function renderMessages() {
    const nearBottom = ui.messages.scrollHeight - ui.messages.scrollTop - ui.messages.clientHeight < 120;
    const rows = [...state.messages.values()].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    ui.messages.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement("div");
      empty.className = "morris-chat-empty";
      empty.innerHTML = "<span aria-hidden=\"true\">🏁</span><strong>Start the conversation</strong><p>Messages from every signed-in Morris Racing member will appear here.</p>";
      ui.messages.appendChild(empty);
      return;
    }
    rows.forEach((message) => ui.messages.appendChild(messageElement(message)));
    if (nearBottom || state.open) scrollToLatest(false);
  }

  function scrollToLatest(smooth = true) {
    ui.messages.scrollTo({ top: ui.messages.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }

  async function sendMessage(event) {
    event.preventDefault();
    const body = ui.input.value.trim();
    if (!body || !state.user || !state.selectedProfileId || state.sending) return;
    if (body.length > 500) {
      setStatus("Messages are limited to 500 characters.", "error");
      return;
    }

    state.sending = true;
    setComposerEnabled(true);
    const { data, error } = await state.client
      .from("chat_messages")
      .insert({ user_id: state.user.id, profile_id: state.selectedProfileId, body })
      .select("id,user_id,profile_id,body,created_at")
      .single();
    state.sending = false;
    setComposerEnabled(true);

    if (error) {
      setStatus(`Message was not sent: ${friendlyError(error)}`, "error");
      return;
    }
    ui.input.value = "";
    ui.count.textContent = "0 / 500";
    state.messages.set(data.id, data);
    renderMessages();
    scrollToLatest(true);
    setStatus("");
    ui.input.focus();
  }

  async function handleMessageAction(event) {
    const button = event.target.closest("button[data-action='delete']");
    if (!button) return;
    const article = button.closest("[data-message-id]");
    const id = Number(article?.dataset.messageId);
    if (!id || !window.confirm("Delete this message?")) return;
    const { error } = await state.client.from("chat_messages").delete().eq("id", id).eq("user_id", state.user.id);
    if (error) {
      setStatus(`Message could not be deleted: ${friendlyError(error)}`, "error");
      return;
    }
    state.messages.delete(id);
    renderMessages();
  }

  async function addRealtimeMessage(row) {
    if (!row || state.messages.has(row.id)) return;
    if (!state.profileCache.has(row.profile_id)) {
      const { data } = await state.client
        .from("chat_profiles")
        .select("id,display_name,avatar_color")
        .eq("id", row.profile_id)
        .maybeSingle();
      if (data) state.profileCache.set(data.id, data);
    }
    state.messages.set(row.id, row);
    renderMessages();
    if (!state.open && row.user_id !== state.user?.id) {
      state.unread += 1;
      updateBadge();
    }
  }

  function subscribe() {
    unsubscribe();
    if (!state.client || !state.user) return;
    state.channel = state.client
      .channel(`morris-global-chat-${state.user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (payload) => addRealtimeMessage(payload.new))
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages" }, (payload) => {
        state.messages.delete(payload.old?.id);
        renderMessages();
      })
      .subscribe();

    state.pollTimer = window.setInterval(() => loadMessages({ quiet: true }), 12000);
  }

  function unsubscribe() {
    if (state.pollTimer) window.clearInterval(state.pollTimer);
    state.pollTimer = null;
    if (state.channel && state.client) state.client.removeChannel(state.channel);
    state.channel = null;
  }

  function friendlyError(error) {
    const text = String(error?.message || error || "Unknown error");
    if (/relation .* does not exist/i.test(text)) return "the chat database update has not been installed";
    if (/permission denied|row-level security/i.test(text)) return "chat permissions are not installed correctly";
    if (/jwt|not authenticated|session/i.test(text)) return "please log in again";
    return text;
  }

  async function activateUser(user) {
    unsubscribe();
    state.user = user || null;
    state.profiles = [];
    state.selectedProfileId = null;
    state.messages.clear();
    state.profileCache.clear();
    renderMessages();

    if (!state.user) {
      ui.profile.replaceChildren();
      setComposerEnabled(false);
      ui.profileBar.hidden = true;
      setStatus("Log in to Morris Racing to join the conversation.", "info");
      return;
    }

    ui.profileBar.hidden = false;
    setStatus("Loading conversation…");
    try {
      await ensureProfiles();
      setComposerEnabled(Boolean(state.selectedProfileId));
      await loadMessages();
      subscribe();
    } catch (error) {
      setComposerEnabled(false);
      setStatus(`Chat is not ready: ${friendlyError(error)}.`, "error");
    }
  }

  function readHostSession() {
    try {
      const value = localStorage.getItem(HOST_SESSION_KEY);
      return value ? JSON.parse(value) : null;
    } catch (_) {
      return null;
    }
  }

  async function syncHostSession() {
    if (!state.client) return;
    const hostSession = readHostSession();
    const hostUserId = hostSession?.user?.id || null;

    if (!hostSession?.access_token) {
      if (state.user) {
        try { await state.client.auth.signOut({ scope: "local" }); } catch (_) { /* Local cleanup is best effort. */ }
        if (state.user) await activateUser(null);
      }
      return;
    }

    if (hostUserId && hostUserId === state.user?.id) return;
    try {
      const { data, error } = await state.client.auth.setSession({
        access_token: hostSession.access_token,
        refresh_token: hostSession.refresh_token,
      });
      if (error) throw error;
      const user = data?.session?.user || data?.user || hostSession.user || null;
      if (user?.id !== state.user?.id) await activateUser(user);
    } catch (error) {
      setStatus(`Chat could not use the current login: ${friendlyError(error)}`, "error");
    }
  }

  async function boot() {
    setComposerEnabled(false);
    try {
      state.client = await resolveClient();
      const { data, error } = await state.client.auth.getSession();
      if (error) throw error;
      await activateUser(data.session?.user || null);
      state.client.auth.onAuthStateChange((_event, session) => {
        const nextId = session?.user?.id || null;
        if (nextId !== state.user?.id) activateUser(session?.user || null);
      });
      await syncHostSession();
      state.authPollTimer = window.setInterval(syncHostSession, 1500);
    } catch (error) {
      setStatus(`Chat could not connect: ${friendlyError(error)}`, "error");
      setComposerEnabled(false);
    }
  }

  boot();
})();
