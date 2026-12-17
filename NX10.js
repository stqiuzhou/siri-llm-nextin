/* NX10: on-device connection diagnostics. No settings, prompts, keys or logs.
   Only the test page can initiate an anonymous {} connection probe.
   Short-lived synthetic marker for two concurrent local transactions.
   Disable the module after testing. No model calls.
   Siri speech cleanup and event encoder adapted from githubdulong/Script,
BabyBackup/siri-llm/src/{siri,bytes}.mjs @ 0269e9de4ee4ccc120a6fe1585b68e760e9c0c45.
Changes: fixed local marker and empty test requests only.
MIT License

Copyright (c) 2026 baby (Yu9191)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(function(){
  "use strict";
  var root="https://prod-yabuli.qianwen.com/nx10",api="https://api.openai.com/v1/chat/completions";
  var r=typeof $request==="object" && $request || {};
  var url=String(r.url||"").replace(":443/","/"),verb=String(r.method||"").toUpperCase();
  var done=false, clock=Date.now();
  function local(body,t) {
    if(done)return;
    done=true;
    return $done({response:{status:200,headers:headers(t||"text/plain"),body:body}});
  }
  function report(s){return local("NX10 "+s);}
  function headers(t) {
    return {"Content-Type":t+"; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer",
      "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
  }
  function status(r){
    var v=r && (r.status||r.statusCode||r.httpStatusCode||r.code||r);
    var m=String(v||"").match(/^(?:HTTP\/\d(?:\.\d)?\s+)?([1-5]\d\d)(?:\s|$)/i);
    return m?m[1]:"0";
  }
  function summary(e,r,d){
    var s=status(r);
    if(s==="0")s=status(e && e.response);
    var text=typeof d==="string"?d:JSON.stringify(d||{});
    var err=String(e && (e.message||e.localizedDescription||e)||"");
    if(s==="401" && /missing bearer|missing authentication|provide an api key/i.test(text))return "401 AUTH";
    if(s!=="0")return "HTTP "+s;
    if(/time[\s_-]*out|timed[\s_-]*out|超时|-1001/i.test(err))return "TIME";
    if(/tls|ssl|certificate|证书|-120\d/i.test(err))return "TLS";
    if(/dns|resolve|find host|解析|-100[36]/i.test(err))return "DNS";
    if(/connect|network|连接|网络|-100[45]/i.test(err))return "CONNECT";
    return e?"ERROR":"NO STATUS";
  }
    const randomHex = length => Array.from({ length }, () => Math.floor(Math.random() * 16).toString(16)).join("");
const SIRI_MODEL_ID = "qwenapp-apple-tqa";
const NAMES = ["\u901a\u4e49\u5343\u95ee", "\u5343\u95ee", "Qwen"].join("|");
const WAKE = new RegExp(`^\\s*(?:${["\u563f", "hey", "hi"].join("|")})\\s*siri[,\uff0c\u3001\\s]*`, "i");
const ROUTE_VERB = new RegExp(
	`^(?:${["\u5e2e\u6211", "\u5e2e\u5fd9", "\u9ebb\u70e6", "\u8bf7", "\u66ff\u6211", "\u7ed9\u6211", "\u4f60"].join("|")})?(?:\u53bb|\u6765)?(?:${["\u95ee\u95ee", "\u95ee\u4e00\u4e0b", "\u95ee\u4e0b", "\u95ee", "\u8bf7\u6559", "\u8be2\u95ee", "\u544a\u8bc9", "\u8ba9", "\u53eb", "\u8bf7", "\u7528", "\u627e", "\u8ddf", "\u5bf9"].join("|")})\\s*(?:${NAMES})(?:\u5927\u6a21\u578b)?(?:\u4e00\u4e0b|\u4e0b|\u5427|\u5440|\u554a)?[,\uff0c\u3001:\uff1a\\s]*(?:\u5e2e\u6211|\u7ed9\u6211|\u66ff\u6211|\u6765|\u53bb)?\\s*`,
	"i",
);
const ROUTE_NAME = new RegExp(`^(?:${NAMES})(?:\u5927\u6a21\u578b)?(?:[,\uff0c\u3001:\uff1a]\\s*|(?:\u5e2e\u6211|\u5e2e\u5fd9|\u7ed9\u6211|\u66ff\u6211)\\s*[,\uff0c\u3001:\uff1a]?\\s*)`, "i");
function cleanSpeech(text) {
	const noWake = text.replace(WAKE, "").trimStart();
	const route = ROUTE_VERB.exec(noWake) ?? ROUTE_NAME.exec(noWake);
	return (route ? noWake.slice(route[0].length) : noWake).trim() || noWake.trim() || text.trim();
}
function splitText(text, size) {
	const chars = Array.from(text);
	const chunks = [];
	for (let i = 0; i < chars.length; i += size) chunks.push(chars.slice(i, i + size).join(""));
	return chunks;
}
const E = {
	sessionCreated: "session.created",
	responseCreated: "session.response.created",
	choiceAdded: "session.response.choices[].added",
	itemAdded: "session.response.choices[].items[].added",
	contentAdded: "session.response.choices[].items[].message.content[].added",
	delta: "session.response.choices[].items[].message.content[].text.value.delta",
	valueDone: "session.response.choices[].items[].message.content[].text.value.done",
	contentDone: "session.response.choices[].items[].message.content[].done",
	itemDone: "session.response.choices[].items[].done",
	choiceCompleted: "session.response.choices[].completed",
	choiceDone: "session.response.choices[].done",
	responseDone: "session.response.done",
	imageInProgress: "session.response.choices[].items[].image_generator_call.in_progress",
	imagePrompt: "session.response.choices[].items[].image_generator_call.prompt.done",
	imageGenerating: "session.response.choices[].items[].image_generator_call.generating",
	imageAdded: "session.response.choices[].items[].image_generator_call.images[].added",
	imageCompleted: "session.response.choices[].items[].image_generator_call.completed",
};
const frame = (name, payload) => `event: ${name}\ndata: ${JSON.stringify({ [name]: payload, type: name })}\n\n`;
const escapeInner = text => JSON.stringify(text).slice(1, -1);
const randomUUID = () => `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-${(8 + Math.floor(Math.random() * 4)).toString(16)}${randomHex(3)}-${randomHex(12)}`;
const text = value => ({ text: { annotations: [], value }, type: "text" });
const messageItem = content => ({ type: "message", message: { role: "assistant", content } });
const newSessionId = (uuid = randomUUID) => `sess_${uuid()}`;
function envelope({ continueUrl, now, uuid, session }) {
	const sessionId = session?.id ?? newSessionId(uuid);
	const responseId = `resp_${uuid().replaceAll("-", "")}`;
	const choiceId = `choice_${uuid()}`;
	const createdAt = now();
	const created = () =>
		frame(E.sessionCreated, {
			expires_at: createdAt + 600,
			expires_after: { seconds: 600, anchor: "last_active_at" },
			last_active_at: createdAt,
			created_at: createdAt,
			id: sessionId,
			object: "session",
		});
	return {
		opening: () =>
			(session?.resumed ? "" : created()) +
			frame(E.responseCreated, { notices: [], session_id: sessionId, created_at: createdAt, model: SIRI_MODEL_ID, id: responseId, choices: [], object: "session.response" }) +
			frame(E.choiceAdded, { index: 0, choice: { output: [], id: choiceId, continue_url: continueUrl, status: "incomplete" } }),
		closing: (output, model) => {
			const completed = { output, moderation: [], id: choiceId, continue_url: continueUrl, status: "completed" };
			return (
				frame(E.choiceCompleted, { index: 0, choice: completed }) +
				frame(E.choiceDone, { index: 0, choice: completed }) +
				frame(E.responseDone, { notices: [], session_id: sessionId, created_at: now(), model, id: responseId, choices: [completed], object: "session.response" })
			);
		},
	};
}
function createSiriResponse({ continueUrl, summary, contentKey = "content", rest, model = SIRI_MODEL_ID, session, now = () => Math.floor(Date.now() / 1000), uuid = randomUUID }) {
	const shell = envelope({ continueUrl, now, uuid, session });
	const head = `{${JSON.stringify(contentKey)}:"`;
	const members = rest ?? `, "suggestions":["", "", ""], "summary": ${JSON.stringify(summary)}`;
	let full = "";
	let started = false;
	const deltaFrame = fragment => {
		full += fragment;
		return frame(E.delta, { item_index: 0, choice_index: 0, content_index: 0, delta: fragment });
	};
	return {
		start: () => shell.opening() + frame(E.itemAdded, { choice_index: 0, item: messageItem([]), index: 0 }) + frame(E.contentAdded, { item_index: 0, choice_index: 0, index: 0, content: text("") }),
		delta(chunk) {
			const prefix = started ? "" : head;
			started = true;
			return deltaFrame(prefix + escapeInner(chunk));
		},
		finish() {
			const tail = `${started ? "" : head}"${members}}`;
			started = true;
			const tailFrame = deltaFrame(tail);
			return (
				tailFrame +
				frame(E.valueDone, { item_index: 0, choice_index: 0, content_index: 0, value: full }) +
				frame(E.contentDone, { item_index: 0, choice_index: 0, index: 0, content: text(full) }) +
				frame(E.itemDone, { choice_index: 0, item: messageItem([text(full)]), index: 0 }) +
				shell.closing([messageItem([text(full)])], model)
			);
		},
	};
}
function buildSiriBody({ text: answer, continueUrl, summary, model, session, chunkSize = 40 }) {
	const siri = createSiriResponse({ continueUrl, summary, model, session });
	return siri.start() + splitText(answer, chunkSize).map(chunk => siri.delta(chunk)).join("") + siri.finish();
}
function parse(raw) {
  if(typeof raw==="string") {
    try {return JSON.parse(raw);} catch (_) {return null;}
  }
  return raw;
}
function messages(body) {
  var asked=[];
  for (var i=0;i<body.input.length;i++) {
    var it=body.input[i];
    if(!it || it.type!=="message" || !it.message) continue;
    var m=it.message;
    if(m.role!=="user" && m.role!=="assistant") continue;
    var parts = Array.isArray(m.content) ? m.content : [{text:m.content}];
    var lines=[];
    for(var j=0;j<parts.length;j++) {
      var part=parts[j];
      if(!part || (part.type && !/^(text|input_text|output_text)$/.test(part.type))) return null;
      var v=typeof part.text==="string" ? part.text : part.text && part.text.value;
      if(typeof v==="string" && v.trim()) lines.push(v.trim());
    }
    if(!lines.length)continue;
    var content=lines.join("\n");
    if(m.role==="user")content=cleanSpeech(content);
    else {
      var prior=parse(content);
      if(prior && typeof prior.content==="string" && (Array.isArray(prior.suggestions) || typeof prior.summary==="string")) content=prior.content;
      content=content.replace(/^\u3010GPT\u3011\s*/,"");
    }
    asked.push({role:m.role,content:content});
  }
  return asked;
}
function header(h,name) {
  var k=Object.keys(h||{}).find(function(p){return p.toLowerCase()===name;});
  return k ? String(h[k]) : "";
}

  function sse(value) {
    var body=buildSiriBody({text:"NX10 "+value,summary:"NX10",continueUrl:"https://chatgpt.com",session:{id:newSessionId(),resumed:false}});
    return local(body,"text/event-stream");
  }
  function screen(){
    var view=document.getElementById("view"), link=document.getElementById("link"), proxy=document.getElementById("proxy");
    function row(name){
      var b=document.createElement("b"),p=document.createElement("p");
      p.append(name,b);view.append(p);b.textContent="...";return b;
    }
    function pause(n){return new Promise(function(res){setTimeout(res,n);});}
    async function request(id,ms){
      var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort();},ms||11000);
      try {
        var res=await fetch("/nx10/"+id,{method:"POST",body:"{}",headers:{"Content-Type":"application/json","X-NX10-Check":"empty"},
          mode:"same-origin",cache:"no-store",redirect:"error",credentials:"omit",referrerPolicy:"no-referrer",signal:ctl.signal});
        var t=await res.text();
        if(id==="net")return res.status===401 && /missing bearer|missing authentication|provide an api key/i.test(t)?"AUTH":"HTTP "+res.status;
        if(id==="wait" && /session\.response\.done/.test(t) && /text\/event-stream/.test(res.headers.get("Content-Type")||"")){
          var m=t.match(/NX10 (ACK [0-9]+|EXPIRED [0-9]+|NO CLOCK|NO STORE|CHANGED|LIMIT)/);
          if(m)return "SSE "+m[1];
        }
        if(res.status===200 && /^NX10 [A-Z0-9 -]{1,55}$/.test(t))return t.slice(5);
        return "RAW "+res.status;
      }catch(_){return ctl.signal.aborted?"WEB TIME":"WEB ERROR";}finally{clearTimeout(timer);}
    }
    async function timed(id,name){
      var o=row(name||id),start=Date.now(),v=await request(id);
      o.textContent=v+" / "+((Date.now()-start)/1000).toFixed(1)+"s";
      return v;
    }
    async function pair(){
      if(await timed("arm","Store write")!=="READY")return;
      if(await timed("poll","Store read")!=="READY")return;
      await timed("tick","Timer 250ms");
      var pending=timed("wait","Simulated Siri");
      await pause(150);
      var state=await timed("poll","Concurrent poll");
      if(state==="PENDING" && await timed("net","Empty POST")==="AUTH")await timed("ack","Return code");
      await pending;
    }
    function lock(b){proxy.disabled=link.disabled=b;if(b)view.textContent="";}
    link.onclick=async function(){
      lock(true);try{await pair();}finally{await timed("clear","Clear marker");lock(false);}
    };
    proxy.onclick=async function(){
      lock(true);
      try{
        var all=["http","proxyurl","object","socks","settings","normal"];
        for(var i=0;i<all.length;i++)if(await timed(all[i])==="401 AUTH")break;
        await timed("net","Network control");
      }finally{lock(false);}
    };
  }
  if(verb==="GET" && url===root){
    var client=typeof $httpClient==="object" && $httpClient || {};
    var methods=["post","get","request","send","fetch","setProxy","connect","useProxy","postWithProxy"].filter(function(k){return typeof client[k]==="function";});
    var env="API "+methods.join(" / ")+" &middot; timer "+typeof setTimeout+" &middot; store "+typeof $persistentStore;
    var html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NX10</title><style>body{font:14px -apple-system,system-ui;margin:20px;background:#102434;color:white}h1{font-size:20px}p{display:flex;justify-content:space-between;gap:6px}b{color:#9bedd5;text-align:right}button{background:#9bedd5;color:#102434;border:0;border-radius:8px;font-size:15px;width:48%;padding:12px 0;margin:12px 0}button:disabled{opacity:.4}</style><h1>NX10 / iPhone</h1>'+env+'<div><button id="link">Reply test</button> <button id="proxy">Route test</button></div><section id="view"></section><small>Anonymous tests only. No question or API key. A 401 checks connectivity only.</small><script>('+screen.toString()+')();<\/script>';
    return local(html,"text/html");
  }
  if(url.indexOf(root+"/")!==0)return $done({});
  var id=url.slice(root.length+1);
  if(verb!=="POST" || r.body!=="{}" || header(r.headers,"x-nx10-check")!=="empty")return report("SKIP");
  var h={"Content-Type":"application/json","Accept":"application/json"};
  if(id==="net"){
    h.Host="api.openai.com";
    return $done({url:api,method:"POST",headers:h,body:"{}"});
  }
  if(/^(http|proxyurl|object|socks|settings|normal)$/.test(id)){
    var o={url:api,method:"POST",body:"{}",headers:h,timeout:7,"auto-redirect":false};
    var addr="http://127.0.0.1:7890";
    if(id==="http")o.proxy=addr;
    if(id==="proxyurl")o.proxyURL=o.proxyUrl=o["proxy-url"]=addr;
    if(id==="object")o.proxy={host:"127.0.0.1",port:7890,type:"http"};
    if(id==="socks")o.proxy="socks5://127.0.0.1:7890";
    if(id==="settings")o.connectionProxyDictionary={HTTPSEnable:1,HTTPSProxy:"127.0.0.1",HTTPSPort:7890,HTTPEnable:1,HTTPProxy:"127.0.0.1",HTTPPort:7890};
    try{
      $httpClient.post(o,function(e,res,data){
        if(!done)report(summary(e,res,data==null && res?res.body:data));
      });
    }catch(_){return report("THREW");}
    return;
  }
  if(id==="tick"){
    if(typeof setTimeout!=="function")return report("NO CLOCK");
    setTimeout(function(){report("MS "+Math.max(0,Date.now()-clock));},250);
    return;
  }
  var slot="NX10.SingleSyntheticProbe.v1";
  function read(){
    try{
      var m=/^(READY|PENDING|ACK) (\d{13})$/.exec(String($persistentStore.read(slot)||""));
      if(m && Date.now()-Number(m[2])<30000 && Date.now()>=Number(m[2]))return {code:m[1],ts:Number(m[2])};
    }catch(_){}
    return {code:"EMPTY",ts:0};
  }
  function set(code,ts){
    try{
      var t=code?code+" "+ts:"";
      $persistentStore.write(t,slot);
      return ($persistentStore.read(slot)||"")===t;
    }catch(_){return false;}
  }
  if(id==="clear")return report(set("",0)?"CLEARED":"NO STORE");
  if(id==="arm")return report(set("READY",clock)?"READY":"NO STORE");
  if(id==="poll")return report(read().code);
  if(id==="ack"){
    var v=read();
    return report(v.code==="PENDING" && set("ACK",v.ts)?"OK":"LATE");
  }
  if(id==="wait"){
    if(typeof setTimeout!=="function")return sse("NO CLOCK");
    if(read().code!=="READY" || !set("PENDING",clock))return sse("NO STORE");
    var n=0;
    function check(){
      var v=read(),t=Math.max(0,Date.now()-clock);
      if(v.ts!==clock)return sse("CHANGED");
      if(v.code==="ACK")return sse("ACK "+t);
      if(t>=6200)return sse("EXPIRED "+t);
      if(++n>68)return sse("LIMIT");
      setTimeout(check,100);
    }
    check();return;
  }
  return report("SKIP");
})();
