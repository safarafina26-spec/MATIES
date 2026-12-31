const Api = (() => {
  const TOKEN_KEY = "mateis_token";
  const USER_KEY = "mateis_user";

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getUser() {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function isStaticDemoHost() {
    return (
      window.location.hostname.endsWith("github.io") ||
      window.location.protocol === "file:"
    );
  }

  async function request(path, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };
    const token = getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    if (isStaticDemoHost() && window.DemoBackend) {
      try {
        return await window.DemoBackend.handle(path, { ...options, headers });
      } catch (err) {
        if (err.message && err.message.includes("Sesi tidak valid") && !path.includes("/auth/login")) {
          clearSession();
          window.dispatchEvent(new CustomEvent("mateis:unauthorized"));
        }
        throw err;
      }
    }

    const res = await fetch(path, {
      ...options,
      headers,
    });

    let data = null;
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      data = await res.json();
    }

    if (!res.ok) {
      let msg = "Terjadi kesalahan pada server.";
      if (data && data.detail) {
        if (Array.isArray(data.detail)) {
          msg = data.detail.map((d) => d.msg || JSON.stringify(d)).join("; ");
        } else {
          msg = data.detail;
        }
      }
      if (res.status === 401 && !path.includes("/auth/login")) {
        clearSession();
        window.dispatchEvent(new CustomEvent("mateis:unauthorized"));
      }
      throw new Error(msg);
    }

    return data;
  }

  return {
    getToken,
    getUser,
    setSession,
    clearSession,
    get: (path) => request(path, { method: "GET" }),
    post: (path, body) => request(path, { method: "POST", body: JSON.stringify(body) }),
    put: (path, body) => request(path, { method: "PUT", body: JSON.stringify(body) }),
    del: (path) => request(path, { method: "DELETE" }),
  };
})();
