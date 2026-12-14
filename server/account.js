import {randomBytes} from "node:crypto";
import {hashPassword,verifyPassword,normalizeName,normalizeEmail,validatePassword,sessionHash,httpError,publicUser,sessionCookie} from "./auth.js";
import {readJsonObject} from "./request-body.js";

export function mailSender(){
  const url=process.env.MAIL_WEBHOOK,secret=process.env.MAIL_SECRET;
  if(!url||!secret)return null;
  if(new URL(url).protocol!=="https:")throw Error("Mail requires HTTPS");
  return async payload=>{
    const result=await fetch(url,{method:"POST",redirect:"error",signal:AbortSignal.timeout(7000),
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+secret},body:JSON.stringify(payload)});
    if(!result.ok)throw Error("Mail delivery failed");
  };
}
export async function manageAccount(req,res,path,{store,currentAuth,requireUser,send,throttle,mailer}){
  const op=path.split("/").at(-1);
  throttle(req,"account-"+op);
  const input=await readJsonObject(req);
  const fail=()=>{throw httpError(400,"Invalid or expired code","INVALID_CODE")};
  const revoke=(state,id,keep)=>{
    for(const [key,session] of Object.entries(state.sessions))
      if(session.userId===id&&key!==keep)delete state.sessions[key];
  };
  if(op==="request-reset"||op==="request-verification"){
    if(!mailer)throw httpError(503,"Email delivery is not configured","NO_MAIL");
    const reset=op==="request-reset";
    const email=reset?normalizeEmail(input.email):requireUser().email;
    if(!email)fail();
    throttle(req,"credential",email);
    const user=store.userByEmail(email);
    if(user&&(!reset||user.verified)){
      const code=randomBytes(16).toString("hex"),field=reset?"reset":"verify";
      store.commit(s=>{s.users[user.id][field]={hash:sessionHash(code),expiresAt:Date.now()+900000}});
      Promise.resolve().then(()=>mailer({to:email,purpose:field,code,expiresMinutes:15})).catch(()=>console.warn("Mail delivery failed"));
    }
    return send(200,{ok:true});
  }
  if(op==="reset"||op==="verify"){
    const reset=op==="reset",field=reset?"reset":"verify";
    const user=reset?store.userByEmail(normalizeEmail(input.email)):requireUser();
    const hash=sessionHash(String(input.code||"").trim());
    const valid=u=>u?.[field]?.hash===hash&&u[field].expiresAt>Date.now();
    if(!valid(user))fail();
    const credential=reset?await hashPassword(validatePassword(input.newPassword)):null;
    store.commit(s=>{
      const u=s.users[user.id];
      if(!valid(u))fail();
      delete u[field];
      if(reset){u.credential=credential;revoke(s,u.id);}
      else u.verified=true;
    });
    return send(200,{ok:true});
  }
  const user=requireUser();
  if(op==="profile"){
    const name=normalizeName(input.displayName);
    const avatar=Number(input.avatar);
    if(!Number.isInteger(avatar)||avatar<0||avatar>5)throw httpError(400,"Invalid avatar","AVATAR");
    store.commit(s=>Object.assign(s.users[user.id],{displayName:name,avatar}));
    return send(200,{user:publicUser(store.user(user.id))});
  }
  if(op==="password"||op==="logout-all"){
    if(user.guest||!await verifyPassword(validatePassword(input.currentPassword),user.credential))
      throw httpError(400,"Incorrect password","BAD_PASSWORD");
    const credential=op==="password"?await hashPassword(validatePassword(input.newPassword)):null;
    const current=currentAuth();
    if(current?.user.id!==user.id||current.user.credential.hash!==user.credential.hash)fail();
    store.commit(s=>{
      const u=s.users[user.id];
      if(credential){u.credential=credential;delete u.reset;}
      revoke(s,user.id,credential?current.hash:null);
    });
    if(!credential)res.setHeader("Set-Cookie",sessionCookie(req,"",0));
    return send(200,{ok:true});
  }
  throw httpError(404,"Unknown action","NOT_FOUND");
}
