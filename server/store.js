import {
  mkdirSync, readdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  openSync,
  fsyncSync,
  closeSync,
  unlinkSync,
} from "node:fs";
import {gzipSync,gunzipSync} from "node:zlib";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

// One atomic snapshot keeps a state transition and its replay response together.
// Individual v1 anonymous files are deliberately never read or imported.
export function createStore(dataDir) {
  mkdirSync(dataDir, { recursive: true });
  const path = join(dataDir, "v2-state.json");
  let state = { version: 2, users: {}, sessions: {}, games: {} };
  if (existsSync(path)) {
    state = JSON.parse(readFileSync(path, "utf8"));
    if (state.version !== 2 || !state.users || !state.sessions || !state.games)
      throw new Error("Invalid v2 data repository");
  }
  // V5 runs live separately. A receipt is durable before the atomic save
  // points to it. An interrupted write can leave only an unreferenced receipt.
  const root=join(dataDir,"runs");
  mkdirSync(root,{recursive:true});
  const records=new Map();
  for(const name of readdirSync(root)){
    if(!/^[a-f0-9-]{36}\.json$/.test(name))continue;
    const row=JSON.parse(readFileSync(join(root,name),"utf8"));
    if(name!==row.id+".json"||!row.game.plan)throw Error("Invalid game repository");
    records.set(row.id,row);
  }
  function atomic(destination,bytes){
    const tmp=join(root,"."+randomUUID()+".tmp");
    let fd;
    try{
      fd=openSync(tmp,"wx",0o600);
      writeFileSync(fd,bytes);
      fsyncSync(fd);
      closeSync(fd);fd=undefined;
      renameSync(tmp,destination);
    }finally{
      if(fd!==undefined)closeSync(fd);
      if(existsSync(tmp))unlinkSync(tmp);
    }
  }
  function commit(change) {
    const next = structuredClone(state);
    const result = change(next);
    const temporary = join(dataDir, `.v2-${randomUUID()}.tmp`);
    let descriptor;
    try {
      descriptor = openSync(temporary, "wx", 0o600);
      writeFileSync(descriptor, JSON.stringify(next));
      fsyncSync(descriptor);
      closeSync(descriptor);
      descriptor = undefined;
      renameSync(temporary, path);
      state = next;
    } finally {
      if (descriptor !== undefined) closeSync(descriptor);
      if (existsSync(temporary)) unlinkSync(temporary);
    }
    return result;
  }
  return {
    user(id) {
      return state.users[id];
    },
    userByEmail(email) {
      return Object.values(state.users).find(
        (user) => !user.guest && user.email === email,
      );
    },
    session(hash) {
      return state.sessions[hash];
    },
    game(id) {
      return records.get(id)??state.games[id];
    },
    games() {
      return [...Object.values(state.games),...records.values()];
    },
    saveRun(row,requestId,receipt){
      if(!row.game.plan){
        commit(next=>{next.games[row.id]=row});
        return;
      }
      if(requestId){
        const folder=join(root,row.id);
        mkdirSync(folder,{recursive:true});
        atomic(join(folder,requestId+".gz"),gzipSync(JSON.stringify(receipt),{level:1}));
      }
      atomic(join(root,row.id+".json"),JSON.stringify(row));
      records.set(row.id,row);
    },
    replay(row,key){
      return row.game.plan?JSON.parse(gunzipSync(readFileSync(join(root,row.id,key+".gz"))).toString()):row.actions[key];
    },
    commit,
  };
}
