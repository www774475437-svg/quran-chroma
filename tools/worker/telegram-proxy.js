// وسيط تيليجرام لتطبيق «القرآن كروما»: يستقبل الفيديو من مستخدم مسجّل ويرسله إلى القناة.
// المتغيرات السرية (BOT_TOKEN, CHAT_ID, FB_KEY) تُضبط في إعدادات الـ Worker ولا تُكتب هنا.
// 2026-12-25: يرسل مع المقطع عرضه وارتفاعه ومدته (بدونها يمطّ تيليجرام المقاطع الكبيرة مربعاً)،
// ويخدم خادم quran-align من الداخل (ربط خدمة TGW بالمدخل Tg، ولا يصل إليه أحد من الإنترنت): إصلاح المنشور وحذفه وصورة القناة.
import { WorkerEntrypoint } from "cloudflare:workers";
const cors = {"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type,range","access-control-allow-methods":"GET,POST,OPTIONS"};
const J = (o, s=200) => new Response(JSON.stringify(o), {status:s, headers:{...cors,"content-type":"application/json"}});
const METHODS = new Set(["sendVideo", "editMessageMedia", "editMessageCaption", "deleteMessage", "setChatPhoto"]);
// أبعاد المقطع ومدته من ملف MP4 نفسه
function mp4Dims(ab){
  const d = new DataView(ab), L = ab.byteLength, out = {w:0, h:0, dur:0};
  const T = o => String.fromCharCode(d.getUint8(o), d.getUint8(o+1), d.getUint8(o+2), d.getUint8(o+3));
  const walk = (a, b) => {
    for (let o = a; o + 8 <= b;){
      let n = d.getUint32(o), hd = 8; const t = T(o+4);
      if (n === 1){ n = Number(d.getBigUint64(o+8)); hd = 16; } else if (n === 0) n = b - o;
      if (n < hd || o + n > b) break;
      if (t === "moov" || t === "trak") walk(o+hd, o+n);
      else if (t === "mvhd"){ const v1 = d.getUint8(o+hd) === 1, q = o + hd + (v1 ? 20 : 12), ts = d.getUint32(q), du = v1 ? Number(d.getBigUint64(q+4)) : d.getUint32(q+4); if (ts) out.dur = du/ts; }
      else if (t === "tkhd"){ const w = d.getUint32(o+n-8)/65536, h = d.getUint32(o+n-4)/65536; if (w > 0 && h > 0 && !out.w){ out.w = Math.round(w); out.h = Math.round(h); } }
      o += n;
    }
  };
  try{ walk(0, L); }catch(e){}
  return out;
}
// نشر من التطبيق: مستخدم مسجّل يرسل مقطعه إلى القناة
async function post(req, env){
  const tok = (req.headers.get("authorization")||"").replace(/^Bearer /,"");
  if (!tok) return J({error:"auth"}, 401);
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+env.FB_KEY, {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({idToken:tok})});
  if (!r.ok) return J({error:"auth"}, 401);
  const fd = await req.formData(), video = fd.get("video");
  if (!video || video.size > 49*1048576) return J({error:"size"}, 413);
  const ab = await video.arrayBuffer(), dm = mp4Dims(ab), out = new FormData();
  out.append("chat_id", env.CHAT_ID);
  out.append("caption", String(fd.get("caption")||"").slice(0,1000));
  out.append("supports_streaming", "true");
  if (dm.w && dm.h){ out.append("width", String(dm.w)); out.append("height", String(dm.h)); }
  if (dm.dur) out.append("duration", String(Math.round(dm.dur)));
  const th = fd.get("thumb"); if (th && th.size && th.size < 190*1024) out.append("thumbnail", th, "cover.jpg");
  out.append("video", new File([ab], "video.mp4", {type:"video/mp4"}));
  const t = await (await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/sendVideo", {method:"POST", body:out})).json();
  if (!t.ok) return J({error:"telegram", detail:t.description}, 502);
  return J({file_id:t.result.video.file_id, message_id:t.result.message_id});
}
async function file(req, env, id){
  const g = await (await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/getFile?file_id="+id)).json();
  if (!g.ok) return J({error:"nofile"}, 404);
  const h = {}; const rg = req.headers.get("range"); if (rg) h.range = rg;
  const f = await fetch("https://api.telegram.org/file/bot"+env.BOT_TOKEN+"/"+g.result.file_path, {headers:h});
  return new Response(f.body, {status:f.status, headers:{...cors,"content-type":"video/mp4","accept-ranges":"bytes","content-length":f.headers.get("content-length")||"","content-range":f.headers.get("content-range")||""}});
}
// مدخل داخلي لخادم quran-align وحده (service binding بالاسم)
export class Tg extends WorkerEntrypoint {
  async fetch(req){
    try{
      const m = new URL(req.url).pathname.slice(1); if (req.method !== "POST" || !METHODS.has(m)) return J({ok:false, description:"method "+m}, 400);
      const fd = await req.formData(); fd.set("chat_id", this.env.CHAT_ID);
      const r = await fetch("https://api.telegram.org/bot"+this.env.BOT_TOKEN+"/"+m, {method:"POST", body:fd}), t = await r.text();
      return new Response(t[0]==="{" ? t : JSON.stringify({ok:false, description:"tg "+r.status}), {status:r.status, headers:{"content-type":"application/json"}});
    }catch(e){ return J({ok:false, description:"relay "+String(e && e.message || e)}, 500); }
  }
}
export default {
  async fetch(req, env){
    if (req.method === "OPTIONS") return new Response(null, {headers:cors});
    const url = new URL(req.url);
    if (req.method === "POST") return post(req, env);
    const m = url.pathname.match(/^\/f\/([\w-]+)$/);
    if (req.method === "GET" && m) return file(req, env, m[1]);
    return J({ok:true, v:3});
  }
};
