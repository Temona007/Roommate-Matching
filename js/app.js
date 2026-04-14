(function () {
  "use strict";

  const STORAGE_USERS = "roomie_users_v1";
  const STORAGE_SESSION = "roomie_session_v1";
  const STORAGE_CHATS = "roomie_chats_v1";

  const PREF_OPTIONS = [
    "quiet evenings",
    "early bird",
    "night owl",
    "no smoking",
    "pet friendly",
    "guests ok",
  ];

  function loadUsers() {
    try {
      const raw = localStorage.getItem(STORAGE_USERS);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const seed = window.ROOMIE_SEED && window.ROOMIE_SEED.users;
    return seed ? JSON.parse(JSON.stringify(seed)) : [];
  }

  function saveUsers(users) {
    localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
  }

  function seedChatsIfNeeded() {
    try {
      const raw = localStorage.getItem(STORAGE_CHATS);
      if (raw) return;
      const seed = window.ROOMIE_SEED && window.ROOMIE_SEED.chatSeed;
      const obj = seed ? { ...seed } : {};
      localStorage.setItem(STORAGE_CHATS, JSON.stringify(obj));
    } catch (_) {
      localStorage.setItem(STORAGE_CHATS, "{}");
    }
  }

  function getChats() {
    try {
      const raw = localStorage.getItem(STORAGE_CHATS);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveChats(chats) {
    localStorage.setItem(STORAGE_CHATS, JSON.stringify(chats));
  }

  function chatKey(idA, idB) {
    return [idA, idB].sort().join("_");
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(STORAGE_SESSION);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function setSession(user) {
    if (!user) {
      localStorage.removeItem(STORAGE_SESSION);
      return;
    }
    const { password: _p, ...safe } = user;
    localStorage.setItem(STORAGE_SESSION, JSON.stringify(safe));
  }

  function findUserByEmail(email) {
    const users = loadUsers();
    const e = String(email).trim().toLowerCase();
    return users.find((u) => u.email.toLowerCase() === e) || null;
  }

  function matchScore(me, other) {
    let score = 0;
    if (me.location.city.trim().toLowerCase() === other.location.city.trim().toLowerCase()) {
      score += 38;
    }
    const minA = Math.min(me.budget.min, me.budget.max);
    const maxA = Math.max(me.budget.min, me.budget.max);
    const minB = Math.min(other.budget.min, other.budget.max);
    const maxB = Math.max(other.budget.min, other.budget.max);
    const overlap = Math.min(maxA, maxB) - Math.max(minA, minB);
    if (overlap > 0) {
      score += Math.min(32, 12 + Math.floor(overlap / 100));
    }
    const myPrefs = new Set(me.preferences || []);
    const theirPrefs = new Set(other.preferences || []);
    let common = 0;
    myPrefs.forEach((p) => {
      if (theirPrefs.has(p)) common += 1;
    });
    score += Math.min(30, common * 8);
    return Math.min(99, Math.max(12, score + (common ? 0 : 5)));
  }

  function initials(name) {
    return name
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?";
  }

  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach((k) => {
        if (k === "class") node.className = props[k];
        else if (k === "text") node.textContent = props[k];
        else if (k.startsWith("data-")) node.setAttribute(k, props[k]);
        else if (k === "html") node.innerHTML = props[k];
        else node[k] = props[k];
      });
    }
    (children || []).forEach((c) => {
      if (c != null) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  let state = {
    current: null,
    chatPartnerId: null,
  };

  function init() {
    if (!localStorage.getItem(STORAGE_USERS)) {
      saveUsers(loadUsers());
    }
    seedChatsIfNeeded();

    const authScreen = document.getElementById("auth-screen");
    const app = document.getElementById("app");
    const sess = getSession();
    if (sess && sess.id) {
      const users = loadUsers();
      const full = users.find((u) => u.id === sess.id);
      if (full) {
        state.current = full;
        authScreen.classList.add("hidden");
        app.classList.add("visible");
        app.setAttribute("aria-hidden", "false");
        setupApp();
        return;
      }
    }

    document.getElementById("login-form").addEventListener("submit", onLogin);
    document.getElementById("register-form").addEventListener("submit", onRegister);
  }

  function onLogin(e) {
    e.preventDefault();
    const err = document.getElementById("login-error");
    err.textContent = "";
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const user = findUserByEmail(email);
    if (!user || user.password !== password) {
      err.textContent = "Invalid email or password.";
      return;
    }
    state.current = user;
    setSession(user);
    document.getElementById("auth-screen").classList.add("hidden");
    const app = document.getElementById("app");
    app.classList.add("visible");
    app.setAttribute("aria-hidden", "false");
    setupApp();
  }

  function onRegister(e) {
    e.preventDefault();
    const err = document.getElementById("register-error");
    err.textContent = "";
    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim().toLowerCase();
    const password = document.getElementById("reg-password").value || "demo123";
    if (!name || !email) {
      err.textContent = "Name and email are required.";
      return;
    }
    if (findUserByEmail(email)) {
      err.textContent = "That email is already registered. Use Log in.";
      return;
    }
    const users = loadUsers();
    const id = "u" + Date.now();
    const newUser = {
      id,
      email,
      password,
      name,
      bio: "",
      location: { city: "Brooklyn", neighborhood: "" },
      budget: { min: 800, max: 1200 },
      preferences: ["quiet evenings"],
      avatarHue: Math.floor(Math.random() * 320),
    };
    users.push(newUser);
    saveUsers(users);
    state.current = newUser;
    setSession(newUser);
    document.getElementById("auth-screen").classList.add("hidden");
    document.getElementById("app").classList.add("visible");
    document.getElementById("app").setAttribute("aria-hidden", "false");
    setupApp();
  }

  function setupApp() {
    document.getElementById("btn-logout").addEventListener("click", logout);
    setupTabs();
    renderProfileForm();
    document.getElementById("profile-form").addEventListener("submit", saveProfile);
    renderDiscover();
    setupChat();
    updateHeader();
  }

  function logout() {
    state.current = null;
    state.chatPartnerId = null;
    setSession(null);
    location.reload();
  }

  function updateHeader() {
    const u = state.current;
    document.getElementById("header-greeting").textContent = "Hi, " + (u.name.split(" ")[0] || u.name);
  }

  function setupTabs() {
    const tabs = document.querySelectorAll(".nav-tab");
    const panels = {
      profile: document.getElementById("panel-profile"),
      discover: document.getElementById("panel-discover"),
      chat: document.getElementById("panel-chat"),
    };
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const name = tab.getAttribute("data-panel");
        tabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
        Object.keys(panels).forEach((k) => {
          const p = panels[k];
          const on = k === name;
          p.classList.toggle("active", on);
          p.hidden = !on;
        });
        if (name === "discover") renderDiscover();
        if (name === "chat") renderChatList();
      });
    });
  }

  function renderProfileForm() {
    const u = state.current;
    document.getElementById("pf-name").value = u.name;
    document.getElementById("pf-bio").value = u.bio || "";
    document.getElementById("pf-city").value = u.location.city || "";
    document.getElementById("pf-neighborhood").value = u.location.neighborhood || "";
    document.getElementById("pf-budget-min").value = u.budget.min;
    document.getElementById("pf-budget-max").value = u.budget.max;

    const prefWrap = document.getElementById("pf-prefs");
    prefWrap.innerHTML = "";
    const selected = new Set(u.preferences || []);
    PREF_OPTIONS.forEach((label, i) => {
      const id = "pf-pref-" + i;
      const wrap = el("label", { class: "tag-option" });
      const input = el("input", { type: "checkbox", id, value: label });
      input.checked = selected.has(label);
      wrap.appendChild(input);
      wrap.appendChild(el("span", { text: label }));
      prefWrap.appendChild(wrap);
    });

    syncProfilePreview();
    document.getElementById("pf-name").addEventListener("input", syncProfilePreview);
  }

  function syncProfilePreview() {
    const u = state.current;
    const name = document.getElementById("pf-name").value || u.name;
    document.getElementById("profile-display-name").textContent = name;
    document.getElementById("profile-email-display").textContent = u.email;
    const av = document.getElementById("profile-avatar-preview");
    av.textContent = initials(name);
    av.style.background = "hsl(" + (u.avatarHue || 200) + ", 55%, 42%)";
  }

  function saveProfile(e) {
    e.preventDefault();
    const users = loadUsers();
    const idx = users.findIndex((x) => x.id === state.current.id);
    if (idx < 0) return;

    const prefs = [];
    document.querySelectorAll('#pf-prefs input[type="checkbox"]').forEach((cb) => {
      if (cb.checked) prefs.push(cb.value);
    });

    const minB = Number(document.getElementById("pf-budget-min").value);
    const maxB = Number(document.getElementById("pf-budget-max").value);

    users[idx] = {
      ...users[idx],
      name: document.getElementById("pf-name").value.trim(),
      bio: document.getElementById("pf-bio").value.trim(),
      location: {
        city: document.getElementById("pf-city").value.trim(),
        neighborhood: document.getElementById("pf-neighborhood").value.trim(),
      },
      budget: {
        min: Math.min(minB, maxB),
        max: Math.max(minB, maxB),
      },
      preferences: prefs.length ? prefs : ["quiet evenings"],
    };
    saveUsers(users);
    state.current = users[idx];
    setSession(state.current);
    updateHeader();
    syncProfilePreview();
    renderDiscover();
    renderChatList();
  }

  function renderDiscover() {
    const me = state.current;
    const users = loadUsers().filter((u) => u.id !== me.id);
    const scored = users
      .map((u) => ({ user: u, score: matchScore(me, u) }))
      .sort((a, b) => b.score - a.score);

    const root = document.getElementById("match-list");
    root.innerHTML = "";

    if (!scored.length) {
      root.appendChild(el("p", { class: "empty-hint", text: "No other profiles in the demo yet." }));
      return;
    }

    scored.forEach(({ user: u, score }) => {
      const av = el("div", {
        class: "avatar",
        text: initials(u.name),
        style: "background: hsl(" + (u.avatarHue || 200) + ", 55%, 42%)",
      });
      const meta = el("div", { class: "match-meta" });
      meta.appendChild(el("h3", { text: u.name }));
      meta.appendChild(
        el("p", {
          style: "color: var(--muted); margin: 0.25rem 0 0; font-size: 0.9rem",
          text: u.location.city + (u.location.neighborhood ? ", " + u.location.neighborhood : ""),
        })
      );
      meta.appendChild(
        el("p", {
          style: "margin: 0.35rem 0 0; font-size: 0.9rem",
          text: u.bio || "No bio yet.",
        })
      );
      const tags = el("div", { class: "match-tags" });
      (u.preferences || []).slice(0, 5).forEach((p) => tags.appendChild(el("span", { class: "pill", text: p })));
      meta.appendChild(tags);

      const scoreEl = el("div", { style: "text-align: right" });
      scoreEl.appendChild(el("div", { class: "match-score", html: score + '<small> % match</small>' }));

      const chatBtn = el("button", { class: "btn-sm", type: "button", text: "Message" });
      chatBtn.addEventListener("click", () => openChatWith(u.id));

      const row = el("article", { class: "match-card" });
      row.appendChild(av);
      row.appendChild(meta);
      const aside = el("div", { style: "display: flex; flex-direction: column; align-items: flex-end; gap: 0.65rem" });
      aside.appendChild(scoreEl);
      aside.appendChild(chatBtn);
      row.appendChild(aside);
      root.appendChild(row);
    });
  }

  function openChatWith(partnerId) {
    state.chatPartnerId = partnerId;
    document.querySelectorAll(".nav-tab").forEach((t) => {
      const on = t.getAttribute("data-panel") === "chat";
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.getElementById("panel-profile").classList.remove("active");
    document.getElementById("panel-profile").hidden = true;
    document.getElementById("panel-discover").classList.remove("active");
    document.getElementById("panel-discover").hidden = true;
    const chatPanel = document.getElementById("panel-chat");
    chatPanel.classList.add("active");
    chatPanel.hidden = false;
    renderChatList();
    openThread(partnerId);
  }

  function setupChat() {
    document.getElementById("chat-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const me = state.current;
      const pid = state.chatPartnerId;
      if (!pid) return;
      const input = document.getElementById("chat-input");
      const text = input.value.trim();
      if (!text) return;
      const key = chatKey(me.id, pid);
      const chats = getChats();
      if (!chats[key]) chats[key] = [];
      chats[key].push({ from: me.id, text, at: Date.now() });
      saveChats(chats);
      input.value = "";
      renderMessages(pid);
      renderChatList();
    });
  }

  function renderChatList() {
    const me = state.current;
    const users = loadUsers();
    const others = users.filter((u) => u.id !== me.id);
    const list = document.getElementById("chat-list");
    list.innerHTML = "";

    others.forEach((u) => {
      const key = chatKey(me.id, u.id);
      const msgs = getChats()[key] || [];
      const last = msgs.length ? msgs[msgs.length - 1] : null;
      const preview = last ? (last.from === me.id ? "You: " : "") + last.text : "No messages yet";

      const av = el("div", {
        class: "avatar",
        style: "width:40px;height:40px;font-size:0.85rem;background: hsl(" + (u.avatarHue || 200) + ", 55%, 42%)",
        text: initials(u.name),
      });
      const txt = el("div", { style: "flex:1;min-width:0" });
      txt.appendChild(el("div", { style: "font-weight:600", text: u.name }));
      txt.appendChild(
        el("div", {
          style: "font-size:0.8rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
          text: preview,
        })
      );
      const btn = el("button", {
        type: "button",
        class: "chat-list-item",
        "data-user-id": u.id,
      });
      if (state.chatPartnerId === u.id) btn.classList.add("active");
      btn.appendChild(av);
      btn.appendChild(txt);
      btn.addEventListener("click", () => openThread(u.id));
      list.appendChild(btn);
    });
  }

  function openThread(partnerId) {
    state.chatPartnerId = partnerId;
    const users = loadUsers();
    const partner = users.find((u) => u.id === partnerId);
    document.getElementById("chat-placeholder").classList.add("hidden");
    const active = document.getElementById("chat-active");
    active.classList.remove("hidden");
    document.getElementById("chat-partner-name").textContent = partner ? partner.name : "Chat";
    renderMessages(partnerId);
    document.querySelectorAll(".chat-list-item").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-user-id") === partnerId);
    });
  }

  function renderMessages(partnerId) {
    const me = state.current;
    const key = chatKey(me.id, partnerId);
    const msgs = getChats()[key] || [];
    const box = document.getElementById("chat-messages");
    box.innerHTML = "";
    msgs.forEach((m) => {
      const mine = m.from === me.id;
      const time = new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const div = el("div", { class: "msg " + (mine ? "me" : "them") });
      div.appendChild(document.createTextNode(m.text));
      div.appendChild(el("time", { text: time }));
      box.appendChild(div);
    });
    box.scrollTop = box.scrollHeight;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
