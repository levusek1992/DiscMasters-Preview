/**
 * Real-Time Online Multiplayer & Live Lobby Engine for DiscMasters.
 * Uses MQTT-over-WSS (wss://broker.emqx.io:8084/mqtt) so it works 100% natively
 * on GitHub Pages HTTPS and mobile LTE/5G with $0 VPS costs!
 *
 * Features:
 *  - Live Presence Roster (retained topics + automatic LWT disconnect cleanup + heartbeat)
 *  - Instant 1v1 Duel Challenges (send / accept / decline / cancel)
 *  - Real-time 30Hz authoritative Host -> Guest match state sync & Guest -> Host input stream
 */

const BROKER_URLS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt'
];
const PREFIX = 'discmasters_pro_v1';

export function createOnlineManager({ getProfile, getLoadout, callbacks }) {
  let client = null;
  let connected = false;
  let brokerIdx = 0;
  let heartbeatTimer = null;
  let pruneTimer = null;

  // Map<playerId, { id, nick, points, leagueName, leagueIcon, leagueColor, charId, status, ts }>
  const onlinePlayers = new Map();

  // Active match session state
  let activeMatch = null; // { matchId, role: 'host'|'guest', opponentId, opponentNick, opponentChar }
  let pendingOutChallenge = null; // { toId, toNick, matchId }
  let pendingInChallenge = null;  // { fromId, fromNick, fromPoints, fromLeague, fromChar, arena, pointsToWin, matchId }

  let myStatus = 'lobby'; // 'lobby' | 'ingame'

  function presenceTopic(id) { return `${PREFIX}/presence/${id}`; }
  function challengeTopic(id) { return `${PREFIX}/challenge/${id}`; }
  function matchStateTopic(mid) { return `${PREFIX}/match/${mid}/state`; }
  function matchInputTopic(mid) { return `${PREFIX}/match/${mid}/input`; }
  function matchCtrlTopic(mid) { return `${PREFIX}/match/${mid}/ctrl`; }

  function publishPresence() {
    if (!client || !connected) return;
    const prof = getProfile();
    if (!prof.nick) return;
    const ld = getLoadout();
    const payload = JSON.stringify({
      id: prof.id,
      nick: prof.nick,
      points: prof.points,
      leagueName: ld.leagueName,
      leagueIcon: ld.leagueIcon,
      leagueColor: ld.leagueColor,
      charId: ld.charId,
      status: myStatus,
      ts: Date.now()
    });
    client.publish(presenceTopic(prof.id), payload, { qos: 0, retain: true });
  }

  function connect() {
    if (typeof window.mqtt === 'undefined') {
      callbacks.onStatusChange?.('offline', 'Brak biblioteki MQTT');
      return;
    }
    const prof = getProfile();
    if (!prof.nick) return;

    if (client) {
      try { client.end(true); } catch {}
      client = null;
    }

    const url = BROKER_URLS[brokerIdx % BROKER_URLS.length];
    callbacks.onStatusChange?.('connecting', 'Łączenie z serwerem lobby...');

    client = window.mqtt.connect(url, {
      clientId: `${prof.id}_${Math.random().toString(36).slice(2, 6)}`,
      clean: true,
      connectTimeout: 8000,
      reconnectPeriod: 4000,
      will: {
        topic: presenceTopic(prof.id),
        payload: '',
        qos: 0,
        retain: true
      }
    });

    client.on('connect', () => {
      connected = true;
      callbacks.onStatusChange?.('online', 'Online');
      client.subscribe(`${PREFIX}/presence/+`);
      client.subscribe(challengeTopic(prof.id));
      publishPresence();

      clearInterval(heartbeatTimer);
      heartbeatTimer = setInterval(publishPresence, 12000);

      clearInterval(pruneTimer);
      pruneTimer = setInterval(() => {
        const now = Date.now();
        let changed = false;
        for (const [id, p] of onlinePlayers.entries()) {
          if (now - p.ts > 35000) { onlinePlayers.delete(id); changed = true; }
        }
        if (changed) emitPlayers();
      }, 6000);
    });

    client.on('error', () => {
      brokerIdx++;
    });

    client.on('close', () => {
      connected = false;
      callbacks.onStatusChange?.('offline', 'Rozłączono (ponawianie...)');
    });

    client.on('message', (topic, message) => {
      const str = message.toString();
      if (topic.startsWith(`${PREFIX}/presence/`)) {
        const id = topic.split('/').pop();
        if (!str) {
          onlinePlayers.delete(id);
        } else {
          try {
            const data = JSON.parse(str);
            if (Date.now() - (data.ts || 0) < 40000) {
              onlinePlayers.set(id, data);
            }
          } catch {}
        }
        emitPlayers();
        return;
      }

      if (topic === challengeTopic(prof.id)) {
        try {
          const msg = JSON.parse(str);
          handleChallengeMessage(msg);
        } catch {}
        return;
      }

      if (activeMatch) {
        if (topic === matchStateTopic(activeMatch.matchId) && activeMatch.role === 'guest') {
          try { callbacks.onRemoteState?.(JSON.parse(str)); } catch {}
        } else if (topic === matchInputTopic(activeMatch.matchId) && activeMatch.role === 'host') {
          try { callbacks.onRemoteInput?.(JSON.parse(str)); } catch {}
        } else if (topic === matchCtrlTopic(activeMatch.matchId)) {
          try {
            const ctrl = JSON.parse(str);
            if (ctrl.type === 'leave' && ctrl.fromId !== prof.id) {
              const opp = activeMatch.opponentNick;
              leaveMatch(false);
              callbacks.onOpponentLeft?.(opp);
            }
          } catch {}
        }
      }
    });

    // Cleanly remove presence on tab close
    window.addEventListener('beforeunload', () => {
      if (client && connected) {
        try { client.publish(presenceTopic(prof.id), '', { retain: true }); } catch {}
      }
    });
  }

  function emitPlayers() {
    const prof = getProfile();
    const list = Array.from(onlinePlayers.values())
      .filter(p => p.id !== prof.id)
      .sort((a, b) => b.points - a.points);
    callbacks.onPlayersUpdated?.(list, onlinePlayers.size);
  }

  function handleChallengeMessage(msg) {
    const prof = getProfile();
    if (msg.type === 'invite') {
      if (activeMatch || myStatus === 'ingame') {
        sendChallengeRaw(msg.fromId, { type: 'busy', fromId: prof.id, fromNick: prof.nick, matchId: msg.matchId });
        return;
      }
      pendingInChallenge = msg;
      callbacks.onIncomingChallenge?.(msg);
    } else if (msg.type === 'accept' && pendingOutChallenge && msg.matchId === pendingOutChallenge.matchId) {
      const opp = pendingOutChallenge;
      pendingOutChallenge = null;
      startMatchSession({
        matchId: msg.matchId,
        role: 'host',
        opponentId: msg.fromId,
        opponentNick: msg.fromNick,
        opponentChar: msg.fromChar || 'kora',
        arena: opp.arena,
        pointsToWin: opp.pointsToWin
      });
    } else if ((msg.type === 'decline' || msg.type === 'busy') && pendingOutChallenge && msg.matchId === pendingOutChallenge.matchId) {
      const reason = msg.type === 'busy' ? `${msg.fromNick} jest już w trakcie meczu.` : `${msg.fromNick} odrzucił(a) wyzwanie.`;
      pendingOutChallenge = null;
      callbacks.onChallengeCancelled?.(reason);
    } else if (msg.type === 'cancel' && pendingInChallenge && msg.matchId === pendingInChallenge.matchId) {
      pendingInChallenge = null;
      callbacks.onChallengeCancelled?.('Wyzwanie zostało anulowane.');
    }
  }

  function sendChallengeRaw(targetId, payload) {
    if (!client || !connected) return;
    client.publish(challengeTopic(targetId), JSON.stringify(payload), { qos: 0 });
  }

  function sendChallenge(targetPlayer) {
    if (!client || !connected || activeMatch) return false;
    const prof = getProfile();
    const ld = getLoadout();
    const matchId = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    pendingOutChallenge = {
      toId: targetPlayer.id,
      toNick: targetPlayer.nick,
      matchId,
      arena: ld.arena,
      pointsToWin: ld.pointsToWin
    };
    sendChallengeRaw(targetPlayer.id, {
      type: 'invite',
      matchId,
      fromId: prof.id,
      fromNick: prof.nick,
      fromPoints: prof.points,
      fromLeague: `${ld.leagueIcon} ${ld.leagueName}`,
      fromChar: ld.charId,
      arena: ld.arena,
      pointsToWin: ld.pointsToWin
    });
    return true;
  }

  function cancelOutgoingChallenge() {
    if (!pendingOutChallenge) return;
    const prof = getProfile();
    sendChallengeRaw(pendingOutChallenge.toId, { type: 'cancel', fromId: prof.id, matchId: pendingOutChallenge.matchId });
    pendingOutChallenge = null;
  }

  function acceptIncomingChallenge() {
    if (!pendingInChallenge) return;
    const ch = pendingInChallenge;
    pendingInChallenge = null;
    const prof = getProfile();
    const ld = getLoadout();
    sendChallengeRaw(ch.fromId, {
      type: 'accept',
      matchId: ch.matchId,
      fromId: prof.id,
      fromNick: prof.nick,
      fromChar: ld.charId
    });
    startMatchSession({
      matchId: ch.matchId,
      role: 'guest',
      opponentId: ch.fromId,
      opponentNick: ch.fromNick,
      opponentChar: ch.fromChar || 'vex',
      arena: ch.arena || 'discjam',
      pointsToWin: ch.pointsToWin || 30
    });
  }

  function declineIncomingChallenge() {
    if (!pendingInChallenge) return;
    const ch = pendingInChallenge;
    pendingInChallenge = null;
    const prof = getProfile();
    sendChallengeRaw(ch.fromId, { type: 'decline', fromId: prof.id, fromNick: prof.nick, matchId: ch.matchId });
  }

  function startMatchSession(session) {
    activeMatch = session;
    myStatus = 'ingame';
    publishPresence();
    if (client && connected) {
      client.subscribe(matchStateTopic(session.matchId));
      client.subscribe(matchInputTopic(session.matchId));
      client.subscribe(matchCtrlTopic(session.matchId));
    }
    callbacks.onMatchStart?.(session);
  }

  function leaveMatch(notifyPeer = true) {
    if (!activeMatch) return;
    const prof = getProfile();
    if (notifyPeer && client && connected) {
      client.publish(matchCtrlTopic(activeMatch.matchId), JSON.stringify({ type: 'leave', fromId: prof.id }));
    }
    if (client && connected) {
      client.unsubscribe(matchStateTopic(activeMatch.matchId));
      client.unsubscribe(matchInputTopic(activeMatch.matchId));
      client.unsubscribe(matchCtrlTopic(activeMatch.matchId));
    }
    activeMatch = null;
    myStatus = 'lobby';
    publishPresence();
  }

  function sendMatchState(stateObj) {
    if (!client || !connected || !activeMatch || activeMatch.role !== 'host') return;
    client.publish(matchStateTopic(activeMatch.matchId), JSON.stringify(stateObj), { qos: 0 });
  }

  function sendGuestInput(inputObj) {
    if (!client || !connected || !activeMatch || activeMatch.role !== 'guest') return;
    client.publish(matchInputTopic(activeMatch.matchId), JSON.stringify(inputObj), { qos: 0 });
  }

  return {
    connect,
    publishPresence,
    sendChallenge,
    cancelOutgoingChallenge,
    acceptIncomingChallenge,
    declineIncomingChallenge,
    leaveMatch,
    sendMatchState,
    sendGuestInput,
    isConnected: () => connected,
    getActiveMatch: () => activeMatch,
    setStatus: st => { myStatus = st; publishPresence(); }
  };
}
