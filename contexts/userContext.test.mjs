import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const babel = require("@babel/core");
const source = fs.readFileSync(new URL("./userContext.jsx", import.meta.url), "utf8");
const compiled = babel.transformSync(source, {
  plugins: ["@babel/plugin-transform-react-jsx", "@babel/plugin-transform-modules-commonjs"],
}).code;

function createHarness(api) {
  let state = null;
  const ref = { current: 0 };
  const react = {
    createContext: () => ({ Provider: "Provider" }),
    useRef: () => ref,
    useState: () => [state, (value) => { state = value; }],
    createElement: (type, props, children) => ({ type, props: { ...props, children } }),
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    React: react,
    exports,
    require: (name) => name === "react" ? react : api,
  });
  return () => exports.UserProvider({ children: null }).props.value;
}

const profile = { id: 1, name: "Test User", email: "user@example.test" };

test("login and registration use their token to load and share a user", async () => {
  const calls = [];
  const context = createHarness({
    login: async (...args) => { calls.push(["login", ...args]); return "login-token"; },
    register: async (...args) => { calls.push(["register", ...args]); return "register-token"; },
    getMe: async (token) => { calls.push(["getMe", token]); return profile; },
  });

  assert.equal(context().authChecked, true);
  assert.equal(context().user, null);
  await context().login("user@example.test", "password");
  assert.deepEqual(calls, [
    ["login", "user@example.test", "password"],
    ["getMe", "login-token"],
  ]);
  assert.equal(context().user, profile);
  assert.equal(context().token, "login-token");

  context().logout();
  assert.equal(context().user, null);
  assert.equal(context().token, null);
  await context().register("Test User", "user@example.test", "password");
  assert.deepEqual(calls.slice(2), [
    ["register", "Test User", "user@example.test", "password"],
    ["getMe", "register-token"],
  ]);
  assert.equal(context().token, "register-token");
});

test("failed authentication or invalid profiles do not create a session", async () => {
  const backendError = new Error("Invalid email or password");
  const context = createHarness({
    login: async () => { throw backendError; },
    register: async () => "token",
    getMe: async () => null,
  });

  await assert.rejects(context().login("user@example.test", "wrong"), (error) => error === backendError);
  await assert.rejects(context().register("Test User", "user@example.test", "password"), /invalid user profile/);
  assert.equal(context().user, null);
  assert.equal(context().token, null);
});

test("logout prevents a pending login from restoring the session", async () => {
  let finishLogin;
  let profileRequested = false;
  const context = createHarness({
    login: () => new Promise((resolve) => { finishLogin = resolve; }),
    getMe: async () => { profileRequested = true; return profile; },
  });

  const pending = context().login("user@example.test", "password");
  context().logout();
  finishLogin("token");
  await assert.rejects(pending, /cancelled/);
  assert.equal(profileRequested, false);
  assert.equal(context().user, null);
  assert.equal(context().token, null);
});
