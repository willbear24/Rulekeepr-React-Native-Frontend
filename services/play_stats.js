import { listGames, listSessions } from "./api_client.js";

// The API sends UTC timestamps without a timezone suffix.
function parseServerTime(value) {
  return new Date(/([zZ]|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`);
}

// Only ended sessions count toward play time; open sessions have no end yet.
export function summarizePlay(sessions, games) {
  const gamesById = new Map(games.map((game) => [game.id, game]));
  const msByGame = new Map();
  let totalMs = 0;

  for (const session of sessions) {
    if (session.ended_at == null) continue;
    const ms = Math.max(
      0,
      parseServerTime(session.ended_at).getTime() -
        parseServerTime(session.started_at).getTime(),
    );
    totalMs += ms;
    msByGame.set(session.game_id, (msByGame.get(session.game_id) ?? 0) + ms);
  }

  let mostPlayed = null;
  for (const [gameId, ms] of msByGame) {
    const game = gamesById.get(gameId);
    if (game && (!mostPlayed || ms > mostPlayed.ms)) {
      mostPlayed = { game, ms };
    }
  }

  return {
    hours: totalMs / 3600000,
    sessionCount: sessions.length,
    gameCount: new Set(sessions.map((session) => session.game_id)).size,
    mostPlayed,
  };
}

export async function loadPlayStats(token) {
  const [sessions, games] = await Promise.all([
    listSessions(token),
    listGames(token),
  ]);
  return summarizePlay(sessions, games);
}
