import assert from "node:assert/strict";
import test from "node:test";
import { summarizePlay } from "./play_stats.js";

const games = [
  { id: 1, title: "Catan" },
  { id: 2, title: "Camel Up" },
];

test("summarizePlay totals ended sessions and picks the most played game", () => {
  const stats = summarizePlay(
    [
      { game_id: 1, started_at: "2024-05-01T12:00:00", ended_at: "2024-05-01T13:00:00" },
      { game_id: 2, started_at: "2024-05-02T12:00:00", ended_at: "2024-05-02T12:30:00" },
      { game_id: 1, started_at: "2024-05-03T12:00:00", ended_at: "2024-05-03T12:30:00" },
    ],
    games,
  );
  assert.equal(stats.hours, 2);
  assert.equal(stats.sessionCount, 3);
  assert.equal(stats.gameCount, 2);
  assert.equal(stats.mostPlayed.game.title, "Catan");
  assert.equal(stats.mostPlayed.ms, 5400000);
});

test("summarizePlay ignores open sessions for time and most played", () => {
  const stats = summarizePlay(
    [{ game_id: 2, started_at: "2024-05-01T12:00:00", ended_at: null }],
    games,
  );
  assert.equal(stats.hours, 0);
  assert.equal(stats.sessionCount, 1);
  assert.equal(stats.mostPlayed, null);
});
