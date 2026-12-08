import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const babel = require("@babel/core");
const source = fs.readFileSync(new URL("./useApi.js", import.meta.url), "utf8");
const compiled = babel.transformSync(source, {
  plugins: ["@babel/plugin-transform-modules-commonjs"],
}).code;

class ApiError extends Error {}

// Minimal hook runner: state persists between renders and effects run after
// each render when their dependencies change.
function createHookHarness(hookName, args, context) {
  const exports = {};
  const slots = [];
  const effects = [];
  let index = 0;
  let effectIndex = 0;

  const react = {
    useContext: () => context.value,
    useCallback: (fn) => fn,
    useState: (initial) => {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = initial;
      return [
        slots[slot],
        (value) => {
          slots[slot] = typeof value === "function" ? value(slots[slot]) : value;
        },
      ];
    },
    useEffect: (effect, deps) => {
      const slot = effectIndex++;
      const previous = effects[slot];
      const changed =
        !previous || deps.some((dep, i) => !Object.is(dep, previous.deps[i]));
      if (changed) {
        if (previous?.cleanup) previous.cleanup();
        effects[slot] = { deps, cleanup: effect() };
      }
    },
  };

  vm.runInNewContext(compiled, {
    exports,
    require: (name) => {
      if (name === "react") return react;
      if (name === "../contexts/userContext") return { UserContext: {} };
      if (name === "../services/api_client") return { ApiError };
      throw new Error(`Unexpected import: ${name}`);
    },
  });

  return () => {
    index = 0;
    effectIndex = 0;
    return exports[hookName](...args);
  };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

test("queries load data with the signed-in token and expose errors", async () => {
  const context = { value: { token: "token-1" } };
  const seen = [];
  const render = createHookHarness(
    "useApiQuery",
    [async (token) => { seen.push(token); return ["Camel Up"]; }, []],
    context
  );

  assert.equal(render().isLoading, true);
  await flush();
  const loaded = render();
  assert.deepEqual(seen, ["token-1"]);
  assert.deepEqual(loaded.data, ["Camel Up"]);
  assert.equal(loaded.isLoading, false);

  const failing = createHookHarness(
    "useApiQuery",
    [async () => { throw new ApiError("offline"); }, []],
    context
  );
  failing();
  await flush();
  assert.equal(failing().error.message, "offline");
  assert.equal(failing().data, null);
});

test("queries wait for a token instead of requesting anonymously", async () => {
  const context = { value: { token: null } };
  let calls = 0;
  const render = createHookHarness(
    "useApiQuery",
    [async () => { calls += 1; return []; }, []],
    context
  );

  render();
  await flush();
  assert.equal(calls, 0);
  assert.equal(render().isLoading, true);
});

test("mutations pass the token and arguments, and refuse to run when logged out", async () => {
  const context = { value: { token: "token-2" } };
  const render = createHookHarness(
    "useApiMutation",
    [async (token, gameId, notes) => ({ token, gameId, notes })],
    context
  );

  const result = await render().mutate(7, "good game");
  assert.deepEqual(result, { token: "token-2", gameId: 7, notes: "good game" });
  assert.equal(render().isLoading, false);

  context.value = { token: null };
  await assert.rejects(render().mutate(7), ApiError);
});
