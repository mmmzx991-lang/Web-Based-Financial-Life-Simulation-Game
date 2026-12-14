import {getLanguage,money} from "./i18n.js";
const l=(en,zh)=>getLanguage()==="zh"?zh:en;
const avatars=["🦉","🦊","🐳","🐼","🐢","🐯"];
export const avatar=user=>avatars[user?.avatar]||"";
const password=(key,title)=>`<label>${title}<input type="password" required minlength="8" maxlength="256" name="${key}" autocomplete="${key==="currentPassword"?"current-password":"new-password"}"></label>`;
const field=(key,title,type="text")=>`<label>${title}<input name="${key}" required type="${type}" maxlength="254"></label>`;
const form=(op,inputs,title)=>`<form class="stack-form" data-account="${op}">${inputs}<button class="button secondary" type="submit">${title}</button></form>`;
export function forgot(){
  const email=field("email",l("Email","邮箱"),"email");
  return `<h2>${l("Reset password","找回密码")}</h2>${form("request-reset",email,l("Send code","发送验证码"))}
    ${form("reset",email+field("code",l("Email code","邮件验证码"))+password("newPassword",l("New password","新密码")),l("Reset and sign in again","重置后重新登录"))}
    <p id="dialog-error" role="status"></p>`;
}
export function accountTools({user,config,games=[]}){
  const total=games.filter(g=>g.status==="completed").length;
  return `<section class="panel"><p>${l("Completed runs","已通关")} · ${total}　${l("Best month-end net worth","最高月末净资产")} · ${money(Math.max(0,...games.map(g=>g.best||g.netWorth||0)))}</p>
    <details><summary>${l("Profile & settings","个人资料与设置")}</summary>
    ${form("profile",field("displayName",l("New display name","新昵称"))+`<select aria-label="Avatar" name="avatar">${avatars.map((a,i)=>`<option value="${i}" ${user?.avatar===i?"selected":""}>${a}</option>`).join("")}</select>`,l("Save profile","更新资料"))}
    <button data-sound class="button secondary">${l("Sound","音效")} · ${localStorage.getItem("sound")==="on"?l("On","开"):l("Off","关")}</button>
    <button data-theme class="button secondary">${l("Light / dark","切换明暗")}</button></details>
    ${!user?.guest?`<details><summary>${l("Password & devices","密码和设备")}</summary>
    ${form("password",password("currentPassword",l("Current password","原密码"))+password("newPassword",l("New password","新密码")),l("Change and sign out other devices","修改密码并退出其他设备"))}
    ${form("logout-all",password("currentPassword",l("Current password","原密码")),l("Sign out everywhere","退出所有设备"))}
    ${config?.mailEnabled?(user?.verified?l("Email verified","邮箱已验证"):form("request-verification","",l("Send verification code","获取验证码"))+form("verify",field("code",l("Code","验证码")),l("Verify email","验证邮箱"))):""}</details>`:""}
  </section>`;
}
