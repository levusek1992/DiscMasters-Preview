/**
 * FIFA Ultimate / Division Rivals-style League & Ranking Engine for DiscMasters.
 * Persists player profile (nick, points, W/L, win streak, best league) in localStorage.
 */

export const LEAGUES = [
  { id: 0,  name: 'Brąz III',       minPts: 0,    nextPts: 100,  color: '#cd7f32', icon: '🥉' },
  { id: 1,  name: 'Brąz II',        minPts: 100,  nextPts: 200,  color: '#d98c40', icon: '🥉' },
  { id: 2,  name: 'Brąz I',         minPts: 200,  nextPts: 300,  color: '#e69b4e', icon: '🥉' },
  { id: 3,  name: 'Srebro III',     minPts: 300,  nextPts: 450,  color: '#a8b5c4', icon: '🥈' },
  { id: 4,  name: 'Srebro II',      minPts: 450,  nextPts: 600,  color: '#c0ccd9', icon: '🥈' },
  { id: 5,  name: 'Srebro I',       minPts: 600,  nextPts: 750,  color: '#dbe5f0', icon: '🥈' },
  { id: 6,  name: 'Złoto III',      minPts: 750,  nextPts: 950,  color: '#e6b800', icon: '🥇' },
  { id: 7,  name: 'Złoto II',       minPts: 950,  nextPts: 1150, color: '#f5c71a', icon: '🥇' },
  { id: 8,  name: 'Złoto I',        minPts: 1150, nextPts: 1400, color: '#ffd84d', icon: '🥇' },
  { id: 9,  name: 'Diament',        minPts: 1400, nextPts: 1700, color: '#00e5ff', icon: '💎' },
  { id: 10, name: 'ELITA ULTIMATE', minPts: 1700, nextPts: 9999, color: '#ff3b4e', icon: '👑' }
];

const STORAGE_KEY = 'discmasters_profile_v1';

export function getLeagueForPoints(pts) {
  let current = LEAGUES[0];
  for (const l of LEAGUES) {
    if (pts >= l.minPts) current = l;
  }
  return current;
}

export function getLeagueProgress(pts) {
  const lg = getLeagueForPoints(pts);
  if (lg.id === LEAGUES.length - 1) return { league: lg, pct: 100, needed: 0 };
  const span = lg.nextPts - lg.minPts;
  const into = pts - lg.minPts;
  return {
    league: lg,
    pct: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
    needed: Math.max(0, lg.nextPts - pts)
  };
}

export function createProfileManager() {
  let profile = load();

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          id: raw.id || ('dm_' + Math.random().toString(36).slice(2, 10)),
          nick: raw.nick || '',
          points: Number.isFinite(raw.points) ? Math.max(0, raw.points) : 0,
          wins: raw.wins || 0,
          losses: raw.losses || 0,
          streak: raw.streak || 0,
          bestPoints: raw.bestPoints || 0
        };
      }
    } catch {}
    return {
      id: 'dm_' + Math.random().toString(36).slice(2, 10),
      nick: '',
      points: 0,
      wins: 0,
      losses: 0,
      streak: 0,
      bestPoints: 0
    };
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch {}
  }

  function setNick(nick) {
    profile.nick = String(nick || '').trim().slice(0, 16);
    save();
    return profile;
  }

  /**
   * Records match result and updates FIFA-style League Points.
   * Returns { delta, prevLeague, newLeague, promoted, relegated, streakBonus }.
   */
  function recordMatchResult({ won, isOnline, botDifficulty = 'medium' }) {
    const prevLeague = getLeagueForPoints(profile.points);
    let delta = 0;
    let streakBonus = 0;

    if (won) {
      profile.wins++;
      profile.streak++;
      if (isOnline) {
        delta = 35;
      } else {
        delta = botDifficulty === 'pro' ? 28 : (botDifficulty === 'medium' ? 20 : 12);
      }
      if (profile.streak >= 3) {
        streakBonus = 10;
        delta += streakBonus;
      }
      profile.points += delta;
      if (profile.points > profile.bestPoints) profile.bestPoints = profile.points;
    } else {
      profile.losses++;
      profile.streak = 0;
      delta = isOnline ? -20 : -14;
      profile.points = Math.max(0, profile.points + delta);
    }

    const newLeague = getLeagueForPoints(profile.points);
    save();

    return {
      delta,
      streakBonus,
      prevLeague,
      newLeague,
      promoted: newLeague.id > prevLeague.id,
      relegated: newLeague.id < prevLeague.id
    };
  }

  return {
    get: () => profile,
    setNick,
    recordMatchResult,
    getLeague: () => getLeagueForPoints(profile.points),
    getProgress: () => getLeagueProgress(profile.points)
  };
}
