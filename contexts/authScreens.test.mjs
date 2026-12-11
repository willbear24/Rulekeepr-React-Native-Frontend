import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const babel = require("@babel/core");

function renderScreen(path, colorScheme = "light", data = {}) {
  const state = [];
  let stateIndex = 0;
  const effectDeps = [];
  const pendingEffects = [];
  let effectIndex = 0;
  let destination;
  const alerts = [];
  const auth = {
    user: { name: "Test User" },
    logout() { this.user = null; },
  };
  const react = {
    Fragment: "Fragment",
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useContext: () => ({ ...auth, logout: () => auth.logout() }),
    useMemo: (factory) => factory(),
    useCallback: (callback) => callback,
    useState(initial) {
      const index = stateIndex++;
      if (!(index in state)) state[index] = initial;
      return [state[index], (value) => {
        state[index] = typeof value === "function" ? value(state[index]) : value;
      }];
    },
    useEffect(effect, deps = []) {
      const index = effectIndex++;
      const previous = effectDeps[index];
      const changed = !previous || deps.some((dep, i) => !Object.is(dep, previous[i]));
      if (changed) {
        effectDeps[index] = deps;
        pendingEffects.push(effect);
      }
    },
  };
  const native = {
    StyleSheet: { create: (styles) => styles },
    Text: "Text",
    View: "View",
    ScrollView: "ScrollView",
    Modal: "Modal",
    Pressable: "Pressable",
    TouchableWithoutFeedback: "TouchableWithoutFeedback",
    Keyboard: { dismiss() {} },
    useColorScheme: () => colorScheme,
    Alert: { alert: (...args) => alerts.push(args) },
    Image: "Image",
    TextInput: "TextInput",
  };
  const timers = {
    setInterval: () => 1,
    clearInterval() {},
  };
  const compiled = babel.transformSync(fs.readFileSync(path, "utf8"), {
    plugins: ["@babel/plugin-transform-react-jsx", "@babel/plugin-transform-modules-commonjs"],
  }).code;
  const exports = {};
  vm.runInNewContext(compiled, {
    React: react,
    exports,
    ...timers,
    require(name) {
      if (name === "react") return react;
      if (name === "react-native") return native;
      if (name === "expo-router") return {
        Link: "Link",
        router: { replace: (value) => { destination = value; }, push: (value) => { destination = value; } },
        useRouter: () => ({ replace: (value) => { destination = value; }, push: (value) => { destination = value; } }),
        useFocusEffect: () => {},
      };
      if (name === "@expo/vector-icons") return { Ionicons: "Ionicons" };
      if (name === "react-native-svg/css") return { LocalSvg: "LocalSvg" };
      if (name.endsWith(".svg")) return name;
      if (name === "react-native-safe-area-context") return { useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) };
      if (name.includes("/components/")) return name.split("/").at(-1);
      if (name.includes("/constants/")) return {
        Colors: { light: { placeholder: "#656565" }, dark: { placeholder: "#9a535c" } },
      };
      if (name.includes("/contexts/")) return { UserContext: {} };
      if (name.includes("/hooks/")) return {
        useApiQuery: (fetcher) => {
          const key = typeof fetcher === "string" ? fetcher : fetcher.name;
          return {
            reload() {},
            ...(data.queries?.[key] ?? data.query ?? { data: null, error: null, isLoading: false }),
          };
        },
        useApiMutation: (mutator) => data.mutations?.[mutator] ?? data.mutation ?? { mutate: async () => {}, error: null },
      };
      if (name.includes("/services/")) return {
        listGames: "listGames",
        addToShelf: "addToShelf",
        myGames: "myGames",
        listSessions: "listSessions",
        createSession: "createSession",
        endSession: "endSession",
        updateNotes: "updateNotes",
        loadPlayStats: "loadPlayStats",
      };
      throw new Error(`Unexpected import: ${name}`);
    },
  });

  function render() {
    stateIndex = 0;
    effectIndex = 0;
    const tree = exports.default();
    for (const effect of pendingEffects.splice(0)) effect();
    return tree;
  }

  return { render, auth, alerts, destination: () => destination };
}

function find(node, predicate) {
  if (!node || typeof node !== "object") return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const match = find(child, predicate);
      if (match) return match;
    }
    return undefined;
  }
  if (predicate(node)) return node;
  for (const child of node.props?.children ?? []) {
    const match = find(child, predicate);
    if (match) return match;
  }
}

function logoutButton(tree) {
  return find(tree, (node) => node.type === "ThemedButton" &&
    node.props.children.some((child) => child?.props?.children?.includes("Log Out")));
}

test("registration logout clears fields and opens login", () => {
  const screen = renderScreen("app/(auth)/register.jsx");
  let tree = screen.render();
  for (const label of ["Name", "Email", "Password", "Re-Enter Password"]) {
    find(tree, (node) => node.type === "ThemedTextInput" && node.props.label === label)
      .props.onChangeText("test");
  }
  tree = screen.render();
  logoutButton(tree).props.onPress();
  tree = screen.render();
  assert.equal(screen.auth.user, null);
  assert.equal(screen.destination(), "/login");
  for (const label of ["Name", "Email", "Password", "Re-Enter Password"]) {
    assert.equal(find(tree, (node) => node.type === "ThemedTextInput" && node.props.label === label).props.value, "");
  }
  assert.equal(logoutButton(tree), undefined);
});

test("registration password toggles are independent and match the current theme", () => {
  for (const [scheme, color] of [["light", "#656565"], ["dark", "#9a535c"]]) {
    const screen = renderScreen("app/(auth)/register.jsx", scheme);
    const input = (tree, label) =>
      find(tree, (node) => node.type === "ThemedTextInput" && node.props.label === label);
    const toggle = (field) => field.props.rightElement.type(field.props.rightElement.props);
    let tree = screen.render();
    let password = input(tree, "Password");
    let confirmation = input(tree, "Re-Enter Password");
    assert.equal(password.props.secureTextEntry, true);
    assert.equal(confirmation.props.secureTextEntry, true);
    assert.equal(toggle(password).props.children[0].props.color, color);
    assert.equal(toggle(password).props.children[1].props.style.color, color);
    toggle(password).props.onPress();
    tree = screen.render();
    password = input(tree, "Password");
    confirmation = input(tree, "Re-Enter Password");
    assert.equal(password.props.secureTextEntry, false);
    assert.equal(confirmation.props.secureTextEntry, true);
    assert.equal(toggle(password).props.children[0].props.name, "eye-off");
    assert.equal(toggle(password).props.children[1].props.children[0], "Hide password");
    toggle(confirmation).props.onPress();
    toggle(password).props.onPress();
    tree = screen.render();
    assert.equal(input(tree, "Password").props.secureTextEntry, true);
    assert.equal(input(tree, "Re-Enter Password").props.secureTextEntry, false);
  }
});

function submitButton(tree) {
  return find(tree, (node) => node.type === "ThemedButton" && "disabled" in node.props);
}

test("profile greets the signed-in user by name", () => {
  const screen = renderScreen("app/(dashboard)/profile.jsx");
  const tree = screen.render();
  const greeting = find(tree, (node) => node.type === "ThemedText");
  assert.deepEqual(greeting.props.children, ["Welcome back, ", "Test User", "!"]);
});

test("profile lists catalog games and adds the chosen one to the shelf", () => {
  const added = [];
  const screen = renderScreen("app/(dashboard)/profile.jsx", "light", {
    queries: {
      listGames: { data: [{ id: 7, title: "Camel Up" }], error: null, isLoading: false },
    },
    mutation: { mutate: async (id) => { added.push(id); }, error: null },
  });
  const tree = screen.render();
  const card = find(tree, (node) => node.type === "GameCard");
  assert.equal(card.props.title, "Camel Up");
  card.props.onAddToShelf();
  assert.deepEqual(added, [7]);
});

test("profile shows play totals and the most played game", () => {
  const screen = renderScreen("app/(dashboard)/profile.jsx", "light", {
    queries: {
      loadPlayStats: {
        data: {
          hours: 2.5,
          sessionCount: 4,
          gameCount: 2,
          mostPlayed: { game: { id: 7, title: "Catan", image_url: null }, ms: 5400000 },
        },
        error: null,
        isLoading: false,
      },
    },
  });
  const tree = screen.render();
  const text = JSON.stringify(tree);
  assert.ok(text.includes('"2.5"') && text.includes('" hrs"'));
  assert.ok(text.includes("Catan") && text.includes("1.5 hrs"));
  assert.ok(text.includes("sessions"));
});


test("gameshelf starts a session for a shelf game and opens play log", async () => {
  const started = [];
  const entry = {
    game: { id: 1, title: "Camel Up", min_player: 3, max_player: 8, play_time_minutes: "30-45", image_url: null },
    rating: null,
    notes: null,
    added_at: "2026-12-01T10:00:00",
  };
  const screen = renderScreen("app/(dashboard)/gameshelf.jsx", "light", {
    query: { data: [[entry], []], error: null, isLoading: false },
    mutation: { mutate: async (id) => { started.push(id); }, error: null },
  });
  const tree = screen.render();
  const card = find(tree, (node) => node.props && node.props.entry);
  const button = find(card.type(card.props), (node) => node.type === "ThemedButton");
  button.props.onPress();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(started, [1]);
  assert.equal(screen.destination(), "/play-log");
});

test("gameshelf blocks a second session while one is already active", async () => {
  const started = [];
  const entry = {
    game: { id: 1, title: "Camel Up", min_player: 3, max_player: 8, play_time_minutes: "30-45", image_url: null },
    rating: null,
    notes: null,
    added_at: "2026-12-01T10:00:00",
  };
  const screen = renderScreen("app/(dashboard)/gameshelf.jsx", "light", {
    query: { data: [[entry], [{ id: 9, game_id: 2, ended_at: null }]], error: null, isLoading: false },
    mutation: { mutate: async (id) => { started.push(id); }, error: null },
  });
  const tree = screen.render();
  const card = find(tree, (node) => node.props && node.props.entry);
  const button = find(card.type(card.props), (node) => node.type === "ThemedButton");
  button.props.onPress();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(started, []);
  assert.equal(screen.alerts[0][0], "Session in progress");
});

test("gameshelf search filters the shelf by title", () => {
  const entry = (id, title) => ({
    game: { id, title, min_player: 2, max_player: 4, play_time_minutes: "30", image_url: null },
    rating: null,
    notes: null,
    added_at: "2026-12-01T10:00:00",
  });
  const screen = renderScreen("app/(dashboard)/gameshelf.jsx", "light", {
    query: { data: [[entry(1, "Camel Up"), entry(2, "Catan")], []], error: null, isLoading: false },
  });
  let tree = screen.render();
  const titles = () => findAll(tree, (node) => node.props && node.props.entry)
    .map((card) => card.props.entry.game.title);
  assert.deepEqual(titles(), ["Camel Up", "Catan"]);
  find(tree, (node) => node.type === "TextInput" && node.props.placeholder === "Search games...")
    .props.onChangeText("  CAT ");
  tree = screen.render();
  assert.deepEqual(titles(), ["Catan"]);
  find(tree, (node) => node.type === "TextInput" && node.props.placeholder === "Search games...")
    .props.onChangeText("zzz");
  tree = screen.render();
  assert.deepEqual(titles(), []);
});

test("gameshelf rating dropdown saves a half-point rating and reloads the shelf", async () => {
  const rated = [];
  let reloads = 0;
  const entry = {
    game: { id: 1, title: "Camel Up", min_player: 3, max_player: 8, play_time_minutes: "30-45", image_url: null },
    rating: 2,
    notes: null,
    added_at: "2026-12-01T10:00:00",
  };
  const screen = renderScreen("app/(dashboard)/gameshelf.jsx", "light", {
    query: { data: [[entry], []], error: null, isLoading: false, reload: () => { reloads += 1; } },
    mutation: { mutate: async (...args) => { rated.push(args); }, error: null },
  });
  const card = find(screen.render(), (node) => node.props && node.props.entry);
  find(card.type(card.props), (node) => node.props && node.props.accessibilityLabel === "Rate Camel Up").props.onPress();
  const tree = screen.render();
  find(tree, (node) => node.props && node.props.accessibilityLabel === "Rate 4.5 stars").props.onPress();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(rated, [[1, 4.5]]);
  assert.equal(reloads, 1);
});

test("gameshelf rating dropdown can clear a rating", async () => {
  const rated = [];
  const entry = {
    game: { id: 1, title: "Camel Up", min_player: 3, max_player: 8, play_time_minutes: "30-45", image_url: null },
    rating: 4,
    notes: null,
    added_at: "2026-12-01T10:00:00",
  };
  const screen = renderScreen("app/(dashboard)/gameshelf.jsx", "light", {
    query: { data: [[entry], []], error: null, isLoading: false, reload() {} },
    mutation: { mutate: async (...args) => { rated.push(args); }, error: null },
  });
  const card = find(screen.render(), (node) => node.props && node.props.entry);
  find(card.type(card.props), (node) => node.props && node.props.accessibilityLabel === "Rate Camel Up").props.onPress();
  find(screen.render(), (node) => node.props && node.props.accessibilityLabel === "No rating").props.onPress();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(rated, [[1, null]]);
});

test("successful login opens the profile page", async () => {
  const screen = renderScreen("app/(auth)/login.jsx");
  screen.auth.login = async () => { screen.auth.user = { name: "Test User" }; };
  let tree = screen.render();
  find(tree, (node) => node.type === "ThemedTextInput" && node.props.label === "Email")
    .props.onChangeText("test@example.com");
  find(tree, (node) => node.type === "ThemedTextInput" && node.props.label === "Password")
    .props.onChangeText("secret");
  tree = screen.render();
  await submitButton(tree).props.onPress();
  assert.equal(screen.destination(), "/profile");
});

test("successful registration opens the profile page", async () => {
  const screen = renderScreen("app/(auth)/register.jsx");
  screen.auth.register = async () => { screen.auth.user = { name: "New User" }; };
  let tree = screen.render();
  for (const label of ["Name", "Email", "Password", "Re-Enter Password"]) {
    find(tree, (node) => node.type === "ThemedTextInput" && node.props.label === label)
      .props.onChangeText("value");
  }
  tree = screen.render();
  await submitButton(tree).props.onPress();
  assert.equal(screen.destination(), "/profile");
});

test("login logout clears credentials and hides the signed-in controls", () => {
  const screen = renderScreen("app/(auth)/login.jsx");
  let tree = screen.render();
  for (const label of ["Email", "Password"]) {
    find(tree, (node) => node.type === "ThemedTextInput" && node.props.label === label)
      .props.onChangeText("test");
  }
  tree = screen.render();
  logoutButton(tree).props.onPress();
  screen.render();
  tree = screen.render();
  assert.equal(screen.auth.user, null);
  for (const label of ["Email", "Password"]) {
    assert.equal(find(tree, (node) => node.type === "ThemedTextInput" && node.props.label === label).props.value, "");
  }
  assert.equal(logoutButton(tree), undefined);
});

function buttonLabeled(tree, label) {
  return find(tree, (node) => node.type === "ThemedButton" &&
    JSON.stringify(node.props.children).includes(label));
}

const activeSession = {
  id: "session-1",
  game_id: "game-1",
  started_at: "2024-05-01T12:00:00",
  ended_at: null,
  notes: "Saved notes",
};
const activeGame = { id: "game-1", title: "Catan", image_url: null };

test("play log shows the open session and ends it by id", async () => {
  const calls = [];
  const screen = renderScreen("app/(dashboard)/play-log.jsx", "light", {
    query: { data: { active: [{ session: activeSession, game: activeGame }], finished: [] }, error: null, isLoading: false },
    mutations: { endSession: { mutate: async (...args) => calls.push(args) } },
  });
  let tree = screen.render();
  assert.ok(JSON.stringify(tree).includes("Catan"));
  await buttonLabeled(tree, "End Session").props.onPress();
  assert.deepEqual(calls, [["session-1"]]);
});

test("play log loads saved notes and saves edits by session id", async () => {
  const calls = [];
  const screen = renderScreen("app/(dashboard)/play-log.jsx", "light", {
    query: { data: { active: [{ session: activeSession, game: activeGame }], finished: [] }, error: null, isLoading: false },
    mutations: { updateNotes: { mutate: async (...args) => calls.push(args) } },
  });
  screen.render();
  let tree = screen.render();
  const notesInput = () => find(tree, (node) => node.type === "ThemedTextInput" &&
    node.props.placeholder === "Add notes about this session...");
  assert.equal(notesInput().props.value, "Saved notes");
  notesInput().props.onChangeText("Updated notes");
  tree = screen.render();
  await buttonLabeled(tree, "Save Notes").props.onPress();
  assert.deepEqual(calls, [["session-1", "Updated notes"]]);
});

test("ending a session saves unsaved notes before ending it", async () => {
  const calls = [];
  const screen = renderScreen("app/(dashboard)/play-log.jsx", "light", {
    query: { data: { active: [{ session: activeSession, game: activeGame }], finished: [] }, error: null, isLoading: false },
    mutations: {
      updateNotes: { mutate: async (...args) => calls.push(["updateNotes", ...args]) },
      endSession: { mutate: async (...args) => calls.push(["endSession", ...args]) },
    },
  });
  let tree = screen.render();
  find(tree, (node) => node.type === "ThemedTextInput" &&
    node.props.placeholder === "Add notes about this session...")
    .props.onChangeText("Typed after load");
  tree = screen.render();
  await buttonLabeled(tree, "End Session").props.onPress();
  assert.deepEqual(calls, [
    ["updateNotes", "session-1", "Typed after load"],
    ["endSession", "session-1"],
  ]);
});

test("ask passes the active session id to the ask screen", () => {
  const screen = renderScreen("app/(dashboard)/play-log.jsx", "light", {
    query: { data: { active: [{ session: activeSession, game: activeGame }], finished: [] }, error: null, isLoading: false },
  });
  const tree = screen.render();
  buttonLabeled(tree, "Ask RuleKeepr").props.onPress();
  assert.deepEqual(JSON.parse(JSON.stringify(screen.destination())), {
    pathname: "/ask",
    params: { sessionId: "session-1" },
  });
});

test("play log counts finished sessions and shows their total time", () => {
  const finishedSession = {
    id: "session-2",
    game_id: "game-1",
    started_at: "2024-05-01T12:00:00",
    ended_at: "2024-05-01T13:30:00",
    notes: null,
  };
  const screen = renderScreen("app/(dashboard)/play-log.jsx", "light", {
    query: { data: { active: [], finished: [{ session: finishedSession, game: activeGame }] }, error: null, isLoading: false },
  });
  let tree = screen.render();
  assert.ok(JSON.stringify(tree).includes("Finished (1)") && JSON.stringify(tree).includes("In Progress (0)"));
  find(tree, (node) => node.type === "Pressable" && JSON.stringify(node.props.children).includes("Finished"))
    .props.onPress();
  tree = screen.render();
  const card = find(tree, (node) => node.type?.name === "FinishedSessionCard");
  assert.equal(card.props.session.id, "session-2");
  assert.equal(card.props.game.title, "Catan");
});

test("profile hides catalog games already on the shelf and reloads it after adding", async () => {
  const added = [];
  let shelfReloads = 0;
  const screen = renderScreen("app/(dashboard)/profile.jsx", "light", {
    queries: {
      listGames: {
        data: [{ id: 7, title: "Camel Up" }, { id: 8, title: "Catan" }],
        error: null,
        isLoading: false,
      },
      myGames: {
        data: [{ game: { id: 7, title: "Camel Up" }, notes: null, rating: null, added_at: "" }],
        error: null,
        isLoading: false,
        reload: () => { shelfReloads += 1; },
      },
    },
    mutation: { mutate: async (id) => { added.push(id); }, error: null },
  });
  const tree = screen.render();
  const titles = findAll(tree, (node) => node.type === "GameCard").map((card) => card.props.title);
  assert.deepEqual(titles, ["Catan"]);
  await find(tree, (node) => node.type === "GameCard").props.onAddToShelf();
  assert.deepEqual(added, [8]);
  assert.equal(shelfReloads, 1);
});

function findAll(node, predicate, found = []) {
  if (!node || typeof node !== "object") return found;
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, predicate, found);
    return found;
  }
  if (predicate(node)) found.push(node);
  for (const child of node.props?.children ?? []) findAll(child, predicate, found);
  return found;
}
