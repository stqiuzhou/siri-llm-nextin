/* NX13. A single foreground arithmetic check. No conversation history,
   no incoming Siri headers or user content in the external request.
   Content displayed in Safari is limited to diagnostics and a numeric reply.
   Do not deploy for chat or leave enabled after the check.
   Siri speech cleanup and event encoder adapted from githubdulong/Script,
BabyBackup/siri-llm/src/{siri,bytes}.mjs @ 0269e9de4ee4ccc120a6fe1585b68e760e9c0c45.
Changes: reuse speech cleanup and session event encoding for one diagnostic reply.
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
  var root="https://prod-yabuli.qianwen.com/nx13",api="https://api.openai.com/v1/chat/completions";
  var r=typeof $request==="object" && $request || {};
  var url=String(r.url||"").replace(":443/","/"),verb=String(r.method||"").toUpperCase();
  var done=false, clock=Date.now();
  var host="https://prod-yabuli.qianwen.com";
  function local(body,t) {
    if(done)return;
    done=true;
    return $done({response:{status:200,headers:headers(t||"text/plain"),body:body}});
  }
  function report(s){return local("NX13 "+s);}
  function headers(t) {
    return {"Content-Type":t+"; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer",
      "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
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

  var slot="NX13.Session.v1",once="NX13.OneFixedRequest.v1",mark=header(r.headers,"x-nx13");
  function get(k){
    try {return $persistentStore.read(k)||"";} catch(_){return undefined;}
  }
  function put(k,v){
    try{return $persistentStore.write(v,k)!==false && get(k)===v;} catch(_){return false;}
  }
  function save(a){return put(slot,a?JSON.stringify(a):"");}
  function read(){
    var a=parse(get(slot));
    if(!a || typeof a!=="object" || !/^[0-9a-f]{16}$/.test(a.id) || !/^[0-9a-f]{48}$/.test(a.tab) ||
       !/^(open|job|sent|result|error)$/.test(a.state) || !Number.isFinite(a.ts) || a.ts>clock || clock-a.ts>180000)return null;
    return a;
  }
  function sse(code){
    var payload=buildSiriBody({text:"NX13 "+code,summary:"NX13",continueUrl:"https://chatgpt.com",session:{id:newSessionId(),resumed:false}});
    return local(payload,"text/event-stream");
  }
  function sealed(a){
    return a && (a.state==="result" || a.state==="error");
  }
  function emit(a){
    var text=a.state==="result" && /^[0-9]{1,8}$/.test(a.value)?"M "+a.value:
      /^(HTTP[1-5][0-9]{2}|FORMAT|DELAY|NETWORK|CONFIG|PROVIDER|KEY|DISABLED|LOCK|MODEL|STORE|EMPTY|LIMIT)$/.test(a.code)?a.code:"FAILED";
    save(null);
    return sse(text);
  }
  function hop(a,n){
    if(!a || a.state==="open")return sse("E0");
    if(sealed(a))return emit(a);
    if(n>=9 || !Number.isFinite(a.start) || clock-a.start>=13000 || typeof setTimeout!=="function")
      return sse(a.state==="sent"?"E2":"E3");
    function step(){
      var h=headers("text/plain");
      h.Location=root+"/turn/"+a.id+"/"+(n+1);
      return $done({response:{status:303,headers:h,body:""}});
    }
    if(n===0)return step();
    setTimeout(step,n<3?350:n<6?850:1450);
  }
  function fail(a,code){
    a.state="error";a.code=code;
    return report(save(a)?code:"STORE");
  }
  var siri=/^https:\/\/prod-yabuli\.qianwen\.com\/v1\/sessions\/(?:[a-zA-Z0-9_-]+\/)?responses\/?(?:\?.*)?$/.test(url);
  if(siri){
    if(verb!=="POST" || header(r.headers,"origin") || header(r.headers,"sec-fetch-site"))return $done({});
    var b=parse(r.body),ua=header(r.headers,"user-agent"),group=String(b && b.configuration && b.configuration.response_configuration_group_id||"");
    if(!b || !Array.isArray(b.input) || /^(WritingTools|VisualIntelligence|Mozilla)\b/i.test(ua) || /^(compose|writing)|visualintelligence/i.test(group))return $done({});
    if(!/^Siri\b/i.test(ua) && !/^siri\./i.test(group) && (ua||group))return $done({});
    var last=b.input.filter(function(it){return it && it.type==="message" && it.message && it.message.role==="user";}).pop();
    var items=last && messages({input:[last]});
    var cmd=items && items.length && items[0].content.replace(/[，。！？、,.!?\s]/g,"");
    if(!cmd)return $done({});
    if(!/^验证模型(十三|13)号$/.test(cmd) && !/^取(回)?回答(十三|13)号$/.test(cmd))return $done({});
    var x=read();
    if(/^取/.test(cmd))return sealed(x)?emit(x):sse("E5");
    if(!x || clock-x.ts>120000 || x.state!=="open")return sse("E0");
    if(get(once)!=="")return sse("USED");
    x.start=clock;
    x.state="job";
    return save(x)?hop(x,0):sse("STORE");
  }
  var path=url.indexOf(root+"/")===0?url.slice(root.length+1):"";
  var redirect=/^turn\/([0-9a-f]{16})\/([1-9])$/.exec(path);
  var a=read();
  if(redirect && verb==="GET")return a && a.id===redirect[1]?hop(a,+redirect[2]):sse("E0");
  if(url===root && verb==="GET")return page();
  var origin=header(r.headers,"origin"),site=header(r.headers,"sec-fetch-site");
  if(!path || verb!=="POST" || r.body!=="{}" || !/^[0-9a-f]{48}$/.test(mark) ||
      (site && site!=="same-origin") || (origin!==host && !((!origin || origin==="null") && site==="same-origin")) ||
      header(r.headers,"cookie") || header(r.headers,"authorization"))return report("SKIP");
  if(path==="arm"){
    if(get(once)===undefined)return report("STORE");
    if(get(once)!=="")return report("USED");
    if(a && ((a.state==="open" && clock-a.ts<120000) || a.state==="sent" || a.state==="job"))return report("BUSY");
    return report(save({state:"open",id:randomHex(16),tab:mark,ts:clock})?"READY":"STORE");
  }
  if(!a || a.tab!==mark)return report("OFF");
  if(path==="close")return report(a.state==="sent"?"BUSY":save(null)?"CLOSED":"STORE");
  if(path==="work"){
    if(a.state!=="job")return report(a.state==="open"?"WAIT":"BUSY");
    if(!Number.isFinite(a.start) || clock-a.start>9500 || clock<a.start)return fail(a,"DELAY");
    if(get(once)!=="")return fail(a,"LOCK");
    return deliverOnce(a);
  }
  if(path==="finish" && a.state==="sent"){
    var result=header(r.headers,"x-nx13-result");
    a.ts=clock;
    if(/^[0-9]{1,8}$/.test(result)){a.state="result";a.value=result;}
    else {a.state="error";a.code=/^(HTTP[1-5][0-9]{2}|FORMAT|DELAY|NETWORK|EMPTY|LIMIT)$/.test(result)?result:"FORMAT";}
    return report(save(a)?"SAVED":"STORE");
  }
  return report("SKIP");
  function deliverOnce(a){
    var cfg=parse(get("SiriLLMSettings"));
    if(!cfg || typeof cfg!=="object")return fail(a,"CONFIG");
    function field(k){return typeof cfg[k]==="string"?cfg[k].trim():"";}
    if(field("EnableChat")==="0" || cfg.EnableChat===false || cfg.EnableChat===0)return fail(a,"DISABLED");
    var provider=field("Provider");
    if(provider && !/^(openai|gpt|chatgpt)$/i.test(provider))return fail(a,"PROVIDER");
    var model=field("OpenAIModel")||"gpt-6-luna";
    if(!/^gpt-[a-z0-9._-]{1,96}$/i.test(model))return fail(a,"MODEL");
    var key=field("OpenAIKey").replace(/^Bearer\s+/i,"").trim();
    if(!/^sk-[A-Za-z0-9_-]{18,2045}$/.test(key) || /^sk-(?:test|demo|example|placeholder|dummy|fake|invalid)(?:[-_]|$)/i.test(key))return fail(a,"KEY");
    var data={model:model,store:false,stream:false,max_completion_tokens:64,
      messages:[{role:"user",content:"197 × 47 等于多少？只输出十进制整数，不加标点。"}]};
    if(/^gpt-6-luna$/i.test(model))data.reasoning_effort="none";
    if(/^gpt-5(?:-mini|-nano)?(?:-\d{4}-\d\d-\d\d)?$/i.test(model))data.reasoning_effort="minimal";
    // Save both guards before the sole outbound request. Never clear the spent flag.
    a.state="sent";
    if(!save(a) || get(once)!=="" || !put(once,"used"))return fail(a,"LOCK");
    return $done({url:api,method:"POST",headers:{Host:"api.openai.com","Content-Type":"application/json",
      Accept:"application/json",Authorization:"Bearer "+key},body:JSON.stringify(data)});
  }
  function screen(){
    var button=document.getElementById("run"),out=document.getElementById("out"),wipe=document.getElementById("wipe");
    var tab=Array.from(crypto.getRandomValues(new Uint8Array(24)),function(n){return n.toString(16).padStart(2,"0");}).join("");
    var stop=false;
    function note(v){
      var o=document.createElement("p");
      o.textContent=v;out.append(o);
    }
    function delay(ms){return new Promise(function(ok){setTimeout(ok,ms);});}
    async function task(path,value){
      var h={"Content-Type":"application/json","X-NX13":tab};
      if(value)h["X-NX13-Result"]=value;
      var c=new AbortController(),timer=setTimeout(function(){c.abort();},16000);
      try{
        var res=await fetch("/nx13/"+path,{method:"POST",body:"{}",headers:h,signal:c.signal,mode:"same-origin",
          redirect:"error",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer"});
        if(!res.ok)return res.status>=100 && res.status<=599?"HTTP"+res.status:"NETWORK";
        if(res.status!==200)return "FORMAT";
        var t=await res.text();
        if(/^NX13 (READY|WAIT|SAVED|CLOSED|CONFIG|PROVIDER|KEY|DISABLED|STORE|LOCK|DELAY|MODEL|USED|SKIP|OFF|BUSY)$/.test(t))return t.slice(5);
        if(path!=="work")return "FORMAT";
        var x;
        try{x=JSON.parse(t);}catch(_){return "FORMAT";}
        if(!x || x.object!=="chat.completion" || typeof x.id!=="string" || !x.id || typeof x.model!=="string" ||
           !/^gpt-/i.test(x.model) || !Array.isArray(x.choices) || x.choices.length!==1 || !x.choices[0])return "FORMAT";
        var first=x.choices[0],m=first.message;
        if(first.finish_reason==="length")return "LIMIT";
        if(first.finish_reason!=="stop" || !m || m.role!=="assistant" || typeof m.content!=="string")return "FORMAT";
        var answer=m.content.trim();
        if(!answer)return "EMPTY";
        return /^[0-9]{1,8}$/.test(answer)?answer:"FORMAT";
      }catch(_){return c.signal.aborted?"DELAY":"NETWORK";}finally{clearTimeout(timer);}
    }
    button.onclick=async function(){
      if(button.disabled)return;
      button.disabled=true;
      var ready=await task("arm");
      note(ready);
      if(ready!=="READY")return;
      var start=Date.now(),n=0;
      while(!stop && Date.now()-start<120000 && n++<235){
        await delay(520);
        if(stop || Date.now()-start>=120000)break;
        var v=await task("work");
        if(v==="WAIT")continue;
        wipe.disabled=true;
        note(/^[0-9]{1,8}$/.test(v)?"HTTP 200 · "+v:v);
        if(/^(HTTP[1-5][0-9]{2}|[0-9]{1,8}|FORMAT|DELAY|NETWORK|EMPTY|LIMIT)$/.test(v))note(await task("finish",v));
        return;
      }
      if(!stop)note(await task("close"));
    };
    wipe.onclick=async function(){stop=true;button.disabled=true;note(await task("close"));};
  }
  function page(){
    return local('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NX13</title><style>body{font:16px/1.45 -apple-system,system-ui;color:#f0f7fc;background:#102434;margin:22px}h1{font-size:22px}p{padding:.3em 0}button{color:#102434;background:#9bedd5;border:none;border-radius:10px;font-weight:600;font-size:16px;padding:12px;margin-right:6px}button:disabled{opacity:.48}#wipe{background:#d6e0e6}#out{font:16px ui-monospace,monospace;color:#9bedd5}small{color:#cbdae2}</style><h1>NX13 · 单次验证</h1><p>仅发送算式 197 × 47，最多 64 个输出 token。可能产生少量 API 费用。无需在网页输入密钥。</p><button id="run">监听 120 秒</button><button id="wipe">结束</button><p>显示 READY 后，在此页唤起 Siri。</p><p>问千问，验证模型十三号</p><div id="out"></div><small>请勿重复触发。如果已显示 SAVED 但 Siri 没收到，可说「问千问，取回答十三号」，只读取本机结果。</small><script>('+screen.toString()+')();<\/script></html>',"text/html");
  }
})();
