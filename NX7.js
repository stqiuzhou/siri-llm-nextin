/* NX7. Disposable iPhone only test. No settings, keys or logging.
   Only the fixed "检查模型连接七号" Siri command yields a local marker.
   No user text is forwarded by this script.
   Open https://prod-yabuli.qianwen.com/nx7 in Safari and tap Run once.
   Do not use as a relay. Only synthetic anonymous {} requests are tested.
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
  var origin="https://prod-yabuli.qianwen.com";
  var chat="https://api.openai.com/v1/chat/completions";
  var req=typeof $request==="object" && $request || {};
  var path=String(req.url||"").replace(/^https:\/\/prod-yabuli\.qianwen\.com:443\//,origin+"/");
  var method=String(req.method||"").toUpperCase();
  var env="fetch "+typeof fetch+" / abort "+typeof AbortController+" / timer "+typeof setTimeout;
  var closed=false, timer, controller;
  function finish(o){
    if(closed)return;
    closed=true;
    if(timer!=null && typeof clearTimeout==="function")clearTimeout(timer);
    $done(o);
  }
  function headers(html){
    return {"Content-Type":(html?"text/html":"text/plain")+"; charset=utf-8",
      "X-Content-Type-Options":"nosniff","Cache-Control":"no-store",
      "Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; connect-src 'self' https://api.openai.com; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
  }
  function report(s){finish({response:{status:200,headers:headers(false),body:"NX7 "+s}});}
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
  function siriMarker() {
    // Same SSE generator and input parsing as VoiceRoute on main @ 90e9c4f9.
    // Only a dedicated test phrase can return a local response. No storage.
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

    if(method!=="POST")return finish({});
    var test=path===origin+"/v1/sessions/nx7diag/responses" && req.body==="{}" && marker(req.headers);
    var body=test?{input:[{type:"message",message:{role:"user",content:"检查模型连接七号"}}]}:parse(req.body);
    if(!body || !Array.isArray(body.input))return finish({});
    var last=body.input.filter(function(it){return it && it.type==="message" && it.message && it.message.role==="user";}).pop();
    if(!last)return finish({});
    var asked=messages({input:[last]});
    var cmd=asked && asked.length && asked[0].content;
    if(!cmd || !/^(检查模型连接)(七|7)号$/.test(cmd.replace(/[，。！？、,.!?\s]/g,"")))return finish({});
    var m=/^https:\/\/prod-yabuli\.qianwen\.com\/v1\/sessions\/(?:([^/?#]+)\/)?responses\/?(?:[?].*)?$/.exec(path);
    if(!m)return finish({});
    var ua=test?"Siri/1":header(req.headers,"user-agent");
    var group=String(body.configuration && body.configuration.response_configuration_group_id||"");
    var key=body.response_format && body.response_format.json_schema && body.response_format.json_schema.content_property;
    var original=/^https:\/\/prod-yabuli\.qianwen\.com\/v1\/sessions\/(?:[A-Za-z0-9_-]+\/)?responses(?:[?].*)?$/.test(path);
    var code=!original?"S1":
      !test && (header(req.headers,"origin") || header(req.headers,"sec-fetch-site"))?"S2":
      /^(WritingTools|VisualIntelligence|Mozilla)\b/i.test(ua)?"S3":
      /^(compose|writing)|visualintelligence/i.test(group) || (key && key!=="content")?"S4":
      !/^Siri\b/i.test(ua) && !/^siri\./i.test(group) && (ua||group)?"S5":
      !messages(body)?"S6":"S0";
    var valid=m[1] && /^[a-zA-Z0-9_-]+$/.test(m[1]);
    var value=buildSiriBody({text:"NX7 "+code+" 本机测试已接管，未调用模型。",summary:"NX7",continueUrl:"https://chatgpt.com",session:{id:valid?m[1]:newSessionId(),resumed:!!valid}});
    return finish({response:{status:200,headers:{"Content-Type":"text/event-stream; charset=utf-8","Cache-Control":"no-store"},body:value}});
  }
  if(path.indexOf(origin+"/v1/sessions/")===0){
    try{return siriMarker();}catch(_){return finish({});}
  }
  function screen(){
    var rows=[["mock","SSE control"],["web","Safari"],["via","URL rewrite"],["chain","URL + response"],["fetch","JS fetch"],["policy","Policy PROXY"],["long","Client 16s"]];
    var box=document.getElementById("box"),run=document.getElementById("run");
    async function test(pair){
      var k=pair[0],out=document.createElement("b"),row=document.createElement("p");
      row.append(pair[1],out);box.append(row);out.textContent="...";
      var web=k==="web",url=web?"https://api.openai.com/v1/chat/completions":k==="mock"?"/v1/sessions/nx7diag/responses":"/nx7/"+k;
      var ctl=new AbortController(),start=Date.now(),wait=setTimeout(function(){ctl.abort();},22000);
      var h={"Content-Type":"application/json"};
      if(!web)h["X-NX7-Empty"]="1";
      try{
        var res=await fetch(url,{method:"POST",body:"{}",headers:h,signal:ctl.signal,
          cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",mode:web?"cors":"same-origin"});
        var raw=await res.text(),msg="HTTP "+res.status;
        if(res.status===401 && /missing bearer|missing authentication|provide an api key/i.test(raw))msg="401 AUTH";
        if(!web && /^NX7 [A-Z0-9 -]{1,42}$/.test(raw))msg=raw.slice(4);
        if(k==="mock" && /NX7 S0/.test(raw) && /session\.response\.done/.test(raw))msg="SSE OK";
        out.textContent=msg;
      }catch(_){out.textContent=ctl.signal.aborted?"WEB TIME":"WEB ERROR";}
      clearTimeout(wait);out.textContent+=" ("+((Date.now()-start)/1000).toFixed(1)+"s)";
    }
    run.onclick=async function(){
      run.disabled=true;box.textContent="";
      for(var i=0;i<rows.length;i++)await test(rows[i]);
      run.textContent="Run again";run.disabled=false;
    };
  }
  if(path===origin+"/nx7" && method==="GET"){
    var html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NX7</title><style>body{font:15px -apple-system,system-ui;margin:24px 18px;background:#11293b;color:white}h1{font-size:21px}p{display:flex;justify-content:space-between}b{color:#7edfd3}button{display:block;margin:22px auto;width:100%;padding:12px;background:#7edfd3;color:#11293b;border:0;border-radius:8px;font-size:16px}</style><h1>NX7 / Nextin</h1>'+env+'<section id="box"></section><button id="run">Run empty POST tests</button>No key or question. Only a 401 AUTH counts as a valid network check. CHAIN marks the response script.<script>('+screen.toString()+')();<\/script>';
    return finish({response:{status:200,headers:headers(true),body:html}});
  }
  if(typeof $response!=="undefined" && $response){
    if(path!==origin+"/nx7/chain" && path!==chat)return finish({});
    return finish({status:200,headers:headers(false),body:"NX7 CHAIN "+summary(null,$response,$response.body)});
  }
  if(path.indexOf(origin+"/nx7/")!==0)return finish({});
  var k=path.slice(origin.length+5);
  if(!/^(via|chain|fetch|policy|long)$/.test(k))return finish({});
  if(method!=="POST" || req.body!=="{}")return report("SKIP BODY");
  function marker(h){
    var keys=Object.keys(h||{});
    for(var i=0;i<keys.length;i++)if(keys[i].toLowerCase()==="x-nx7-empty")return String(h[keys[i]])==="1";
    return false;
  }
  if(!marker(req.headers))return report("SKIP MARKER");
  var h={"Content-Type":"application/json","Accept":"application/json"};
  if(k==="via" || k==="chain"){
    h.Host="api.openai.com";
    return finish({url:chat,method:"POST",headers:h,body:"{}"});
  }
  var seconds=k==="long"?16:7;
  function done(e,r,d){if(!closed)report(summary(e,r,d==null && r?r.body:d));}
  if(typeof setTimeout==="function")timer=setTimeout(function(){
    if(controller)try{controller.abort();}catch(_){}
    report("NO CALLBACK");
  },seconds*1000+700);
  try{
    if(k==="fetch"){
      if(typeof fetch!=="function")return report("NO FETCH");
      var opt={method:"POST",body:"{}",headers:h,credentials:"omit",redirect:"error",cache:"no-store",timeout:seconds};
      if(typeof AbortController==="function"){controller=new AbortController();opt.signal=controller.signal;}
      var p=fetch(chat,opt);
      if(!p||typeof p.then!=="function")return report("NO PROMISE");
      p.then(function(r){
        if(r && typeof r.text==="function")return Promise.resolve(r.text()).then(function(t){done(null,r,t);});
        done(null,r);
      }).catch(function(e){done(e);});
    }else{
      var o={url:chat,body:"{}",headers:h,timeout:seconds,"auto-redirect":false};
      if(k==="policy")o.policy="PROXY";
      $httpClient.post(o,done);
    }
  }catch(_){report("THREW");}
})();
