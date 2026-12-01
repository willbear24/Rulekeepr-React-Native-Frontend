import assert from "node:assert/strict";
import test from "node:test";

process.env.EXPO_PUBLIC_API_URL = "https://api.example.test/";
const client = await import("./api_client.js");

test("API functions use the backend's methods, paths, and payloads", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, ...options });
    if (options.method === "DELETE") return new Response(null, { status: 204 });
    return Response.json({ access_token: "test-token" });
  });

  const cases = [
    [() => client.register("Name", "user@example.test", "password"), "POST", "/auth/register", { name: "Name", email: "user@example.test", password: "password" }, false],
    [() => client.login("user@example.test", "password"), "POST", "/auth/login", { email: "user@example.test", password: "password" }, false],
    [() => client.getMe("token"), "GET", "/users/me"],
    [() => client.listGames("token"), "GET", "/games/"],
    [() => client.myGames("token"), "GET", "/games/mine"],
    [() => client.addToShelf("token", 12), "POST", "/games/12/shelf", {}],
    [() => client.updateRating("token", 12, 4), "PATCH", "/games/12/shelf", { rating: 4 }],
    [() => client.removeFromShelf("token", 12), "DELETE", "/games/12/shelf"],
    [() => client.createSession("token", 12), "POST", "/sessions/", { game_id: 12, notes: null }],
    [() => client.listSessions("token"), "GET", "/sessions/"],
    [() => client.listSessions("token", 0), "GET", "/sessions/?game_id=0"],
    [() => client.endSession("token", 7), "POST", "/sessions/7/end"],
    [() => client.updateNotes("token", 7, "notes"), "PATCH", "/sessions/7", { notes: "notes" }],
    [() => client.deleteSession("token", 7), "DELETE", "/sessions/7"],
    [() => client.listQuestions("token", 7), "GET", "/sessions/7/questions/"],
    [() => client.askQuestion("token", 7, "How?"), "POST", "/sessions/7/questions/", { question_text: "How?" }],
  ];

  for (const [run, method, path, body, authenticated = true] of cases) {
    const result = await run();
    const call = calls.at(-1);
    assert.equal(call.url, `https://api.example.test${path}`);
    assert.equal(call.method, method);
    assert.equal(call.headers.Authorization, authenticated ? "Bearer token" : undefined);
    assert.equal(call.body, body === undefined ? undefined : JSON.stringify(body));
    if (!authenticated) assert.equal(result, "test-token");
    if (method === "DELETE") assert.equal(result, null);
  }
});

test("HTTP errors preserve the status and readable server details", async (t) => {
  const api = new client.ApiClient("https://api.example.test");
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ detail: [{ msg: "Invalid email" }, { msg: "Password too short" }] }, { status: 422 })
  );
  await assert.rejects(api.get("/test"), (error) =>
    error instanceof client.ApiError &&
    error.statusCode === 422 &&
    error.message === "Invalid email; Password too short"
  );
});

test("network, timeout, malformed, and missing configuration errors are explicit", async (t) => {
  const api = new client.ApiClient("https://api.example.test");
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("network failure");
  });
  await assert.rejects(api.get("/test"), /Can't reach the RuleKeepr server/);

  fetchMock.mock.mockImplementation(async (_url, { signal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(new Error("aborted")));
    })
  );
  await assert.rejects(api.request("/test", { timeout: 5 }), /took too long/);

  fetchMock.mock.mockImplementation(async () => new Response("not JSON"));
  await assert.rejects(api.get("/test"), /invalid response/);
  await assert.rejects(new client.ApiClient("").get("/test"), /EXPO_PUBLIC_API_URL/);
});

test("empty responses and invalid authentication responses are handled", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 200 }));
  assert.equal(await new client.ApiClient("https://api.example.test").get("/test"), null);

  fetchMock.mock.mockImplementation(async () => Response.json({}));
  await assert.rejects(client.login("user@example.test", "password"), /invalid response/);
});

test("questions use the longer backend timeout", async (t) => {
  let timeout;
  const originalSetTimeout = globalThis.setTimeout;
  t.mock.method(globalThis, "setTimeout", (callback, delay) => {
    timeout = delay;
    return originalSetTimeout(callback, delay);
  });
  t.mock.method(globalThis, "fetch", async () => Response.json({ answer_text: "answer" }));
  await client.askQuestion("token", 7, "How?");
  assert.equal(timeout, 150_000);
});
