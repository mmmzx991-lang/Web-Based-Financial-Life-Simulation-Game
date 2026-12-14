import { randomUUID } from "node:crypto";
import {publishAwards} from "./core/awards.js";
import * as core from "./core/simulation.js";
import { httpError } from "./auth.js";
import { readJsonObject } from "./request-body.js";

const uuid =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

function owner(store, id, userId) {
  const record = store.game(id);
  if (!record || record.ownerId !== userId)
    throw httpError(404, "Game not found", "GAME_NOT_FOUND");
  return record;
}
function result(record) {
  return {
    id: record.id,
    revision:record.revision??0,
    game: record.game,
    summary: core.report(record.game),
  };
}
function compactResponse(response) {
  const { history, ...game } = response.game;
  const { history: summaryHistory, ...summary } = response.summary;
  return {
    id: response.id,revision:response.revision,unlocked:response.unlocked,
    game,
    summary,
    historyLength: history.length,
    summaryHasHistory: Array.isArray(summaryHistory),
  };
}
function replayResponse(replay, currentGame) {
  const history = currentGame.history.slice(0, replay.historyLength);
  return {
    id: replay.id,revision:replay.revision,unlocked:replay.unlocked,
    game: { ...replay.game, history },
    summary: {
      ...replay.summary,
      ...(replay.summaryHasHistory ? { history } : {}),
    },
  };
}

export async function handleGameRequest(req, path, { store, requireUser, send }) {
  if (path === "/api/games" && req.method === "GET") {
    const user = requireUser();
    const games = store
      .games()
      .filter((record) => record.ownerId === user.id)
      .map((record) => ({
        id: record.id,
        title:record.title,archived:!!record.archived,revision:record.revision??0,
        elapsedMonths:record.game.elapsedMonths,netWorth:core.report(record.game).netWorth,
        awardLog:record.game.plan?.awardLog,progress:record.game.plan?.progress,
        best:record.game.plan?.stats.best,
        achievements: record.game.journey?.achievements || [],
        results: record.game.journey?.results || [],
        mode: record.game.mode,
        difficulty: record.game.difficulty,
        ruleset: record.game.ruleset,
        status: record.game.status,
        ageMonths: record.game.ageMonths,
        updatedAt: record.updatedAt,
      }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return send(200, { games });
  }
  if (path === "/api/games" && req.method === "POST") {
    requireUser();
    const input = await readJsonObject(req),
      user = requireUser();
    const options = {};
    for (const field of ["mode", "difficulty", "ruleset","chaptersEnabled"])
      if (Object.hasOwn(input, field)) options[field] = input[field];
    const game = core.createGame(options),
      id = randomUUID(),
      now = new Date().toISOString();
    const record = {
      id,
      ownerId: user.id,
      createdAt: now,
      updatedAt: now,
      game,
      actions: {},
    };
    const response = result(record);
    store.saveRun(record);
    return send(201, response);
  }
  const match = path.match(
    /^\/api\/games\/([a-f0-9-]{36})(?:\/(action|save|report))?$/i,
  );
  if (!match) return send(404, { error: "Not found", code: "NOT_FOUND" });
  const [, id, route] = match;
  let user = requireUser(),
    record = owner(store, id, user.id);
  if (req.method === "GET" && !route) return send(200, result(record));
  if (req.method === "GET" && route === "report")
    return send(200, core.report(record.game));
  if (req.method !== "POST" || !["action", "save"].includes(route))
    return send(405, {
      error: "Method not allowed",
      code: "METHOD_NOT_ALLOWED",
    });
  const input = await readJsonObject(req);
  // Read identity and game only after the complete body, then settle without awaits.
  user = requireUser();
  record = owner(store, id, user.id);
  const stale=()=>{if(input.revision!==undefined && input.revision!==(record.revision??0))
    throw httpError(409,"This game changed. Reload the latest save.","STALE_SAVE");};
  const update=(game,extra={})=>({...record,game,revision:(record.revision??0)+1,updatedAt:new Date().toISOString(),...extra});
  const publish=game=>publishAwards(game,record.game,store.games().filter(x=>x.ownerId===user.id && x.id!==id).map(x=>x.game));
  if (route === "save") {
    stale();
    let unlocked=[];
    if(input.title!==undefined || input.archived!==undefined){
      const changes={};
      if(typeof input.title==="string") changes.title=input.title.trim().slice(0,48);
      if(typeof input.archived==="boolean")changes.archived=input.archived;
      store.saveRun(update(record.game,changes));
      return send(200,{saved:true,...result(owner(store,id,user.id))});
    }
    if (input.seen && record.game.journey?.notice === input.seen) {
      let game=structuredClone(record.game);
      game.journey.notice = null;
      game.journey.pendingMedals = [];
      if(input.continueBatch===true&&game.journey.carry)
        game=core.act(game,{type:"continue-months"});
      unlocked=publish(game);
      store.saveRun(update(game));
    }
    return send(200, { saved: true, unlocked, ...result(owner(store,id,user.id)) });
  }
  if (typeof input.requestId !== "string" || !uuid.test(input.requestId))
    throw httpError(
      400,
      "A UUID requestId is required",
      "INVALID_REQUEST_ID",
    );
  if (
    !input.action ||
    Array.isArray(input.action) ||
    typeof input.action !== "object" ||
    typeof input.action.type !== "string"
  )
    throw httpError(
      400,
      "A game action object is required",
      "INVALID_ACTION",
    );
  const requestId = input.requestId.toLowerCase();
  if (Object.hasOwn(record.actions, requestId))
    return send(
      200,
      replayResponse(store.replay(record,requestId), record.game),
    );
  stale();
  const nextGame = core.act(record.game, input.action);
  const latest = nextGame.journey?.results.at(-1);
  if (latest && !latest.earnedAt) latest.earnedAt = new Date().toISOString();
  const unlocked=publish(nextGame);
  const next=update(nextGame,{actions:{...record.actions}});
  const response={...result(next),unlocked};
  const receipt=compactResponse(response);
  next.actions[requestId]=nextGame.plan?true:receipt;
  store.saveRun(next,requestId,receipt);
  return send(200,response);
}
