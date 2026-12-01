// وسيط تيليجرام لتطبيق «القرآن كروما»: يستقبل الفيديو من مستخدم مسجّل ويرسله إلى القناة.
// المتغيرات السرية (BOT_TOKEN, CHAT_ID, FB_KEY) تُضبط في إعدادات الـ Worker ولا تُكتب هنا.
const cors = {"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type,range","access-control-allow-methods":"GET,POST,OPTIONS"};
const J = (o, s=200) => new Response(JSON.stringify(o), {status:s, headers:{...cors,"content-type":"application/json"}});
export default {
  async fetch(req, env){
    if (req.method === "OPTIONS") return new Response(null, {headers:cors});
    const url = new URL(req.url);
    if (req.method === "POST"){
      const tok = (req.headers.get("authorization")||"").replace(/^Bearer /,"");
      if (!tok) return J({error:"auth"}, 401);
      const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+env.FB_KEY, {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({idToken:tok})});
      if (!r.ok) return J({error:"auth"}, 401);
      const fd = await req.formData(), video = fd.get("video");
      if (!video || video.size > 49*1048576) return J({error:"size"}, 413);
      const out = new FormData();
      out.append("chat_id", env.CHAT_ID);
      out.append("caption", String(fd.get("caption")||"").slice(0,1000));
      out.append("supports_streaming", "true");
      out.append("video", video, "video.mp4");
      const t = await (await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/sendVideo", {method:"POST", body:out})).json();
      if (!t.ok) return J({error:"telegram", detail:t.description}, 502);
      return J({file_id:t.result.video.file_id, message_id:t.result.message_id});
    }
    const m = url.pathname.match(/^\/f\/([\w-]+)$/);
    if (req.method === "GET" && m){
      const g = await (await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/getFile?file_id="+m[1])).json();
      if (!g.ok) return J({error:"nofile"}, 404);
      const h = {}; const rg = req.headers.get("range"); if (rg) h.range = rg;
      const f = await fetch("https://api.telegram.org/file/bot"+env.BOT_TOKEN+"/"+g.result.file_path, {headers:h});
      return new Response(f.body, {status:f.status, headers:{...cors,"content-type":"video/mp4","accept-ranges":"bytes","content-length":f.headers.get("content-length")||"","content-range":f.headers.get("content-range")||""}});
    }
    return J({ok:true});
  }
};
