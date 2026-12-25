import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCmwKhwE-3SFyQhZkVRaqHzU76U3gU5Ee8",
  authDomain: "elest-guide-wei.firebaseapp.com",
  projectId: "elest-guide-wei",
  storageBucket: "elest-guide-wei.firebasestorage.app",
  messagingSenderId: "652727378094",
  appId: "1:652727378094:web:d45732c6f4cc6e227e0d3f",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

const CLIENT_ID =
  (typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : "c_" + Math.random().toString(36).slice(2) + Date.now().toString(36));

let currentUser = null;
let unsubSnap = null;
let saveTimer = null;
let pendingSave = false;

const $id = (id) => document.getElementById(id);

function setStatus(state, text) {
  const el = $id("fb-st");
  if (!el) return;
  el.className = "fb-pill " + state;
  el.textContent = text;
}

function renderAuthBar(user) {
  const loginBtn = $id("fb-login");
  const logoutBtn = $id("fb-logout");
  const userEl = $id("fb-user");
  if (!loginBtn || !logoutBtn || !userEl) return;
  if (user) {
    loginBtn.hidden = true;
    logoutBtn.hidden = false;
    userEl.hidden = false;
    userEl.textContent = user.email || user.displayName || "Google 帳號";
    userEl.title = (user.displayName ? user.displayName + " (" + user.email + ")" : user.email) || "";
  } else {
    loginBtn.hidden = false;
    logoutBtn.hidden = true;
    userEl.hidden = true;
    userEl.textContent = "";
    setStatus("off", "未登入（本機暫存）");
  }
}

async function pushToCloud(reason) {
  if (!currentUser) return;
  const bridge = window.__elestStateBridge;
  if (!bridge) return;
  if (!navigator.onLine) {
    pendingSave = true;
    setStatus("warn", "離線快取");
    return;
  }
  const ref = doc(db, "users", currentUser.uid, "state", "roster");
  setStatus("sync", "同步中…");
  try {
    const payload = {
      ...bridge.exportState(),
      updatedAt: serverTimestamp(),
      clientId: CLIENT_ID,
      lastReason: reason || "edit",
    };
    await setDoc(ref, payload);
    pendingSave = false;
    setStatus("ok", "已同步至 Google 雲端");
  } catch (err) {
    console.error("[ElestSync] Firestore write failed:", err);
    setStatus("err", "同步失敗（已存本機）");
  }
}

window.__elestCloudSave = function (reason) {
  if (!currentUser) return;
  if (saveTimer) clearTimeout(saveTimer);
  setStatus("sync", "同步中…");
  saveTimer = setTimeout(() => {
    saveTimer = null;
    pushToCloud(reason);
  }, 250);
};

async function startUserSync(user) {
  if (unsubSnap) {
    unsubSnap();
    unsubSnap = null;
  }
  const bridge = window.__elestStateBridge;
  const ref = doc(db, "users", user.uid, "state", "roster");
  setStatus("sync", "同步中…");
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      // First login: seed cloud with current local/baseline state (306 chars, 29 assists, 159 weapons, forms, lv)
      if (bridge) {
        await setDoc(ref, {
          ...bridge.exportState(),
          updatedAt: serverTimestamp(),
          clientId: CLIENT_ID,
          lastReason: "initial_seed",
        });
      }
      setStatus("ok", "已同步至 Google 雲端");
    } else {
      const data = snap.data();
      if (bridge && data) {
        bridge.applyRemoteState(data);
      }
      setStatus("ok", "已同步至 Google 雲端");
    }
  } catch (err) {
    console.error("[ElestSync] Initial sync error:", err);
    if (!navigator.onLine || err?.code === "unavailable") {
      setStatus("warn", "離線快取");
    } else {
      setStatus("err", "同步失敗（使用本機）");
    }
  }

  // Subscribe to real-time updates from other devices
  unsubSnap = onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      if (snap.metadata.hasPendingWrites) return;
      const data = snap.data();
      if (!data) return;
      if (data.clientId === CLIENT_ID) {
        setStatus("ok", "已同步至 Google 雲端");
        return;
      }
      if (window.__elestStateBridge) {
        window.__elestStateBridge.applyRemoteState(data);
      }
      setStatus("ok", "已同步至 Google 雲端");
    },
    (err) => {
      console.error("[ElestSync] Snapshot listener error:", err);
      setStatus(navigator.onLine ? "err" : "warn", navigator.onLine ? "同步中斷" : "離線快取");
    }
  );
}

function bindUI() {
  const loginBtn = $id("fb-login");
  const logoutBtn = $id("fb-logout");
  if (loginBtn) {
    loginBtn.addEventListener("click", async () => {
      loginBtn.disabled = true;
      setStatus("sync", "登入中…");
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (err) {
        const code = err?.code || "";
        if (
          code === "auth/popup-blocked" ||
          code === "auth/operation-not-supported-in-this-environment" ||
          code === "auth/cancelled-popup-request"
        ) {
          try {
            await signInWithRedirect(auth, googleProvider);
            return;
          } catch (redirErr) {
            console.error("[ElestSync] Redirect login failed:", redirErr);
            setStatus("err", "登入失敗");
          }
        } else if (code === "auth/popup-closed-by-user") {
          setStatus("off", "未登入（本機暫存）");
        } else {
          console.error("[ElestSync] Popup login failed:", err);
          setStatus("err", "登入失敗：" + (code || err.message));
        }
      } finally {
        loginBtn.disabled = false;
      }
    });
  }
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      logoutBtn.disabled = true;
      try {
        if (unsubSnap) {
          unsubSnap();
          unsubSnap = null;
        }
        await signOut(auth);
      } catch (err) {
        console.error("[ElestSync] Sign out failed:", err);
      } finally {
        logoutBtn.disabled = false;
      }
    });
  }
}

window.addEventListener("online", () => {
  if (currentUser) {
    if (pendingSave) pushToCloud("reconnect");
    else setStatus("ok", "已同步至 Google 雲端");
  }
});
window.addEventListener("offline", () => {
  if (currentUser) setStatus("warn", "離線快取");
});

bindUI();

// Handle mobile redirect sign-in result if returning from Google OAuth
getRedirectResult(auth).catch((err) => {
  if (err) console.error("[ElestSync] Redirect result error:", err);
});

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  renderAuthBar(user);
  if (user) {
    startUserSync(user);
    syncPrivateConfigOnLogin(user);
  } else if (unsubSnap) {
    unsubSnap();
    unsubSnap = null;
  }
});


// Private per-user config sync (e.g. user's own Gemini API key at /users/{uid}/private/config)
async function syncPrivateConfigOnLogin(user) {
  try {
    const ref = doc(db, "users", user.uid, "private", "config");
    const snap = await getDoc(ref);
    const localKey = (localStorage.getItem("elest_gemini_key") || "").trim();
    if (snap.exists()) {
      const data = snap.data() || {};
      const remoteKey = typeof data.geminiApiKey === "string" ? data.geminiApiKey.trim() : "";
      if (remoteKey) {
        try { localStorage.setItem("elest_gemini_key", remoteKey); } catch (e) {}
        window.dispatchEvent(new CustomEvent("elest-gemini-key-updated", { detail: { source: "cloud" } }));
      } else if (localKey) {
        await setDoc(ref, { geminiApiKey: localKey, updatedAt: serverTimestamp() }, { merge: true });
      }
    } else if (localKey) {
      await setDoc(ref, { geminiApiKey: localKey, updatedAt: serverTimestamp() }, { merge: true });
    }
  } catch (err) {
    console.warn("[ElestSync] Private config sync skipped:", err);
  }
}

window.__elestPrivateConfig = {
  isSignedIn() { return !!currentUser; },
  async saveGeminiKey(key) {
    const clean = String(key || "").trim();
    try {
      if (clean) localStorage.setItem("elest_gemini_key", clean);
      else localStorage.removeItem("elest_gemini_key");
    } catch (e) {}
    if (!currentUser) return { local: true, cloud: false };
    try {
      const ref = doc(db, "users", currentUser.uid, "private", "config");
      await setDoc(ref, { geminiApiKey: clean, updatedAt: serverTimestamp() }, { merge: true });
      return { local: true, cloud: true };
    } catch (err) {
      console.error("[ElestSync] Failed saving private config:", err);
      return { local: true, cloud: false, error: err.message };
    }
  },
  async clearGeminiKey() {
    return this.saveGeminiKey("");
  },
};

window.__elestFirebaseReady = true;
