const DEFAULT_TIMEOUT = 15_000;
const QUESTION_TIMEOUT = 150_000;

export class ApiError extends Error {
  constructor(message, statusCode = null) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
  }
}

export class ApiClient {
  constructor(baseURL, defaultHeaders = {}) {
    this.baseURL = typeof baseURL === "string" ? baseURL.trim().replace(/\/+$/, "") : "";
    this.defaultHeaders = {
      "Content-Type": "application/json",
      ...defaultHeaders,
    };
  }

  async request(endpoint, options = {}) {
    if (!/^https?:\/\/[^/]+/i.test(this.baseURL)) {
      throw new ApiError(
        "Set EXPO_PUBLIC_API_URL to the backend's full HTTP or HTTPS address."
      );
    }

    const { timeout = DEFAULT_TIMEOUT, headers, ...requestOptions } = options;
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeout);

    let response;
    let responseText;
    try {
      response = await fetch(`${this.baseURL}${endpoint}`, {
        ...requestOptions,
        headers: { ...this.defaultHeaders, ...headers },
        signal: controller.signal,
      });
      responseText = await response.text();
    } catch (error) {
      if (timedOut) {
        throw new ApiError("The RuleKeepr server took too long to respond.");
      }
      throw new ApiError("Can't reach the RuleKeepr server.");
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      let detail;
      try {
        detail = JSON.parse(responseText).detail;
      } catch {
        detail = null;
      }

      const message = Array.isArray(detail)
        ? detail.map((item) => item.msg || JSON.stringify(item)).join("; ")
        : typeof detail === "string"
          ? detail
          : `Server error (${response.status})`;
      throw new ApiError(message, response.status);
    }

    if (!responseText) return null;

    try {
      return JSON.parse(responseText);
    } catch {
      throw new ApiError(
        "The RuleKeepr server returned an invalid response.",
        response.status
      );
    }
  }

  get(endpoint, headers = {}) {
    return this.request(endpoint, { method: "GET", headers });
  }

  post(endpoint, body, headers = {}) {
    return this.request(endpoint, {
      method: "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  put(endpoint, body, headers = {}) {
    return this.request(endpoint, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });
  }

  patch(endpoint, body, headers = {}) {
    return this.request(endpoint, {
      method: "PATCH",
      headers,
      body: JSON.stringify(body),
    });
  }

  delete(endpoint, headers = {}) {
    return this.request(endpoint, { method: "DELETE", headers });
  }
}

const api = new ApiClient(process.env.EXPO_PUBLIC_API_URL);

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function accessToken(data) {
  if (!data || typeof data.access_token !== "string" || !data.access_token) {
    throw new ApiError("The RuleKeepr server returned an invalid response.");
  }
  return data.access_token;
}

export async function register(name, email, password) {
  return accessToken(await api.post("/auth/register", { name, email, password }));
}

export async function login(email, password) {
  return accessToken(await api.post("/auth/login", { email, password }));
}

export function getMe(token) {
  return api.get("/users/me", authHeaders(token));
}

export function listGames(token) {
  return api.get("/games/", authHeaders(token));
}

export function myGames(token) {
  return api.get("/games/mine", authHeaders(token));
}

export function addToShelf(token, gameId) {
  return api.post(`/games/${encodeURIComponent(gameId)}/shelf`, {}, authHeaders(token));
}

export function updateRating(token, gameId, rating) {
  return api.patch(
    `/games/${encodeURIComponent(gameId)}/shelf`,
    { rating },
    authHeaders(token)
  );
}

export function removeFromShelf(token, gameId) {
  return api.delete(`/games/${encodeURIComponent(gameId)}/shelf`, authHeaders(token));
}

export function createSession(token, gameId, notes = null) {
  return api.post("/sessions/", { game_id: gameId, notes }, authHeaders(token));
}

export function listSessions(token, gameId = null) {
  const query = gameId == null ? "" : `?game_id=${encodeURIComponent(gameId)}`;
  return api.get(`/sessions/${query}`, authHeaders(token));
}

export function endSession(token, sessionId) {
  return api.post(`/sessions/${encodeURIComponent(sessionId)}/end`, undefined, authHeaders(token));
}

export function updateNotes(token, sessionId, notes) {
  return api.patch(
    `/sessions/${encodeURIComponent(sessionId)}`,
    { notes },
    authHeaders(token)
  );
}

export function deleteSession(token, sessionId) {
  return api.delete(`/sessions/${encodeURIComponent(sessionId)}`, authHeaders(token));
}

export function listQuestions(token, sessionId) {
  return api.get(`/sessions/${encodeURIComponent(sessionId)}/questions/`, authHeaders(token));
}

export function askQuestion(token, sessionId, text) {
  return api.request(`/sessions/${encodeURIComponent(sessionId)}/questions/`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ question_text: text }),
    timeout: QUESTION_TIMEOUT,
  });
}
