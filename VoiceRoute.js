/*
VoiceRoute for Nextin - local text adapter, not an official Apple or OpenAI extension.
Only OpenAI Chat Completions receives chat data. No keys included. Disable other Siri
session handlers. The saved settings are shared with the existing local panel.
Siri speech cleanup and event encoder adapted from githubdulong/Script,
BabyBackup/siri-llm/src/{siri,bytes}.mjs @ 0269e9de4ee4ccc120a6fe1585b68e760e9c0c45.
Changes: text event subset only, separate transport, request checks and history.
A first run or voice diagnostic uses empty requests only. On failure the
public module file on jsDelivr can serve as an unsigned GET control.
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
(function () {
"use strict";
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
// A single request-body script. No web page, account lookup or redirect.
var endpoint = "https://api.openai.com/v1/chat/completions";
var slot = "VoiceRoute.Recent.1";
var stateKey = "SiriLLMSettings";
var guard, closed = false, session, title = "\u5bf9\u8bdd", requestStarted = Date.now();
var verifiedSlot = "VoiceRoute.Checked.1";
var routeSlot = "VoiceRoute.LastRoute.1", liveSent = false;
function finish(value) {
  if (closed) return;
  closed = true;
  if(guard && typeof clearTimeout==="function") clearTimeout(guard);
  $done(value);
}
function emit(answer) {
  if (closed) return;
  var textBody = buildSiriBody({text:answer, session:session, summary:title, continueUrl:"https://chatgpt.com"});
  finish({response:{status:200,headers:{"Content-Type":"text/event-stream; charset=utf-8","Cache-Control":"no-cache"},body:textBody}});
}
function problem(code, reason) { emit("VoiceRoute " + code + " \xb7 " + reason); }
function read(k) {
  try {
    var value = $persistentStore.read(k);
    if (typeof value === "string") value = JSON.parse(value);
    return value && typeof value === "object" ? value : null;
  } catch (_) { return null; }
}
function put(k,v) {
  try { return $persistentStore.write(JSON.stringify(v),k) !== false; }
  catch (_) { return false; }
}
function setting(o,k) {return o && typeof o[k] === "string" ? o[k].trim() : "";}
function validThread(t) {
  var age = Date.now() - Number(t && t.when);
  return t && age >= 0 && age < 600000 && typeof t.id === "string" &&
    Array.isArray(t.turns) && t.turns.every(function(m) {
      return m && (m.role === "assistant" || m.role === "user") && typeof m.content === "string";
    });
}
function threads() {
  var all=read(slot);
  if (!Array.isArray(all)) return [];
  var active=all.filter(validThread);
  if (active.length!==all.length) put(slot,active);
  return active;
}
function remember(id,turns) {
  var recent=threads().filter(function(t){return t.id!==id;}).slice(-2);
  var history=turns.slice(-12);
  while(history.length && JSON.stringify(history).length>16000) history.shift();
  while(history.length && history[0].role!=="user") history.shift();
  if(!history.length) return false;
  recent.push({id:id,when:Date.now(),turns:history});
  return put(slot,recent);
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
// Use only fixed endpoints. The probes and the optional GET control are independent
// of the inbound request. The control can never receive a key or chat payload.
var modelsUrl = "https://api.openai.com/v1/models";
var controlUrl = "https://cdn.jsdelivr.net/gh/stqiuzhou/siri-llm-nextin@main/VoiceRoute.sgmodule";
var canTime = typeof setTimeout === "function" && typeof clearTimeout === "function";
function http(method) {
  return typeof $httpClient !== "undefined" && $httpClient && typeof $httpClient[method] === "function";
}
function routes(group) {
  var arr=[];
  if(http("post")) arr.push("normal");
  if(typeof $task!=="undefined" && $task && typeof $task.fetch==="function") arr.push("task");
  if(typeof document==="undefined" && typeof fetch==="function" && typeof AbortController==="function" && canTime) arr.push("fetch");
  if(http("post")) {
    if(group) arr.push("policy","node");
    arr.push("proxyUrl","http","socks","object");
  }
  return arr;
}
function opts(id,group) {
  // Client-specific fields are optional hints. Responses, not parameter names,
  // determine reachability. A success does not identify the actual route.
  if(id==="policy") return {policy:group};
  if(id==="node") return {node:group};
  if(id==="http") return {proxy:"http://127.0.0.1:7890"};
  if(id==="socks") return {proxy:"socks5://127.0.0.1:7890"};
  if(id==="object") return {proxy:{type:"http",host:"127.0.0.1",port:7890}};
  if(id==="proxyUrl") return {proxyURL:"http://127.0.0.1:7890",proxyUrl:"http://127.0.0.1:7890","proxy-url":"http://127.0.0.1:7890"};
  return {};
}
function statusNum(v) {
  if(typeof v==="number" || typeof v==="string") {
    var m=String(v).trim().match(/^(?:HTTP\/\d(?:\.\d)?\s+)?([1-5]\d\d)(?:\s|$)/i);
    return m ? Number(m[1]) : 0;
  }
  return 0;
}
function statusOf(r) {
  return r && typeof r==="object" ?
    (statusNum(r.statusCode)||statusNum(r.status)||statusNum(r.httpStatusCode)||statusNum(r.status_code)||statusNum(r.statuscode)||statusNum(r.code)) : statusNum(r);
}
function failure(e) {
  // Fixed output vocabulary. No native messages, URLs or request IDs are displayed.
  var s=String(e && (e.message||e.localizedDescription)||e||"")+" "+String(e && e.code||"");
  if(/tls|ssl|certificate|secure connection|\u8bc1\u4e66|\u5b89\u5168\u8fde\u63a5|-120[0-6]\b/i.test(s))return "\u8bc1\u4e66\u6216TLS\u5f02\u5e38";
  if(/dns|resolve|host ?name|cannot find host|could not be found|EAI_AGAIN|ENOTFOUND|\u89e3\u6790|\u627e\u4e0d\u5230\u4e3b\u673a|-100[36]\b/i.test(s))return "\u57df\u540d\u89e3\u6790\u5931\u8d25";
  if(/time[\s_-]*out|timed[\s_-]*out|\u8d85\u65f6|\u903e\u6642|-1001\b/i.test(s))return "\u8d85\u65f6";
  if(/offline|not connected to the internet|\u672a\u8fde\u63a5\u5230\u4e92\u8054\u7f51|-1009\b/i.test(s))return "\u79bb\u7ebf";
  if(/refused|reset|connect|network|\u7f51\u7edc|\u8fde\u63a5|-100[45]\b/i.test(s))return "\u8fde\u63a5\u5931\u8d25";
  return e?"\u5ba2\u6237\u7aef\u62a5\u9519":"\u65e0\u72b6\u6001\u7801";
}
function missing(body) {
  var obj=parse(body),err=obj && obj.error;
  var txt=err && err.message || (typeof body==="string" && !/^\s*[<{\[]/.test(body) && body.length<512 ? body:"");
  return typeof txt==="string" && /missing (?:an? )?(?:bearer|auth|api[ _-]?key)|didn.t provide an api key|no api key (?:was )?provided|provide (?:an? |your )?api key/i.test(txt);
}
function classify(err,res,data,url) {
  var r=res,fromError=false;
  if(!statusOf(r) && r && typeof r==="object" && statusOf(r.response))r=r.response;
  if(!statusOf(r) && err && typeof err==="object" && statusOf(err.response)) {
    r=err.response;fromError=true;
  }
  if(!statusOf(r) && err && typeof err==="object" && (statusNum(err.statusCode)||statusNum(err.status)||statusNum(err.httpStatusCode))) {
    r=err;fromError=true;
  }
  var n=statusOf(r);
  var v=data;
  if(v==null && r && typeof r==="object")v=r.body!=null?r.body:r.data;
  if(v==null && fromError && typeof res==="string" && !statusNum(res))v=res;
  if(v==null && err && typeof err==="object")v=err.body;
  if(r && (r.redirected || (r.url && String(r.url)!==url) || (r.responseURL && String(r.responseURL)!==url))) {
    return {code:0,kind:"\u5730\u5740\u53d8\u5316"};
  }
  // An error string alone must never authorize the next request.
  if(!n) {
    // Some carriers report HTTP errors in argument 1 with the actual JSON in
    // argument 3. Only accept a standalone HTTP 401 and an independent API body.
    var m=typeof err==="string" && /^HTTP(?:\/\d(?:\.\d)?)?\s+401(?:\s+Unauthorized)?$/i.test(err.trim());
    var structured=parse(v);
    if(m && structured && structured.error && missing(v))return {code:401,data:v,kind:"401",ok:true};
    var hint=missing(v)||missing(err)||missing(err && err.message)||missing(res);
    return {code:0,kind:hint?"\u6709\u8ba4\u8bc1\u63d0\u793a\u4f46\u65e0\u72b6\u6001\u7801":failure(err),partial:!!hint};
  }
  return {code:n,data:v,kind:String(n),ok:n===401 && missing(v)};
}
function send(id,group,seconds,mode,payload,key,done) {
  var ended=false,timer,ctl;
  var started=Date.now(),auth=mode==="chat",isGet=mode==="list"||mode==="control";
  var url=mode==="list"?modelsUrl:mode==="control"?controlUrl:endpoint;
  function finishOne(r) {
    if(ended||closed)return;
    ended=true;
    if(timer!=null && canTime)clearTimeout(timer);
    r.ms=Math.max(0,Date.now()-started);
    try {done(r);}catch(_){problem("R9","\u5904\u7406\u8fde\u63a5\u7ed3\u679c\u65f6\u51fa\u9519\u3002");}
  }
  function cb(err,res,data) {
    if(ended||closed)return;
    try {
      if(arguments.length===1 && err && statusOf(err) && typeof err==="object" && (err.body!=null||err.data!=null)) {res=err;err=null;}
      else if(arguments.length===2 && statusOf(err) && !statusOf(res) && (typeof res==="string" || res && (res.choices||res.error))) {data=res;res=err;err=null;}
      finishOne(classify(err,res,data,url));
    } catch(_){finishOne({code:0,kind:"\u56de\u8c03\u683c\u5f0f\u5f02\u5e38"});}
  }
  if(auth && (!key || !payload || url!==endpoint || isGet))return finishOne({code:0,kind:"\u8bf7\u6c42\u4e0d\u5b8c\u6574"});
  var o=opts(id,group);
  o.url=url;
  o.method=isGet?"GET":"POST";
  o.headers={Accept:mode==="control"?"*/*":"application/json"};
  if(!isGet){
    o.headers["Content-Type"]="application/json";
    o.body=auth?payload:"{}";
  }
  if(auth)o.headers.Authorization="Bearer "+key;
  if(canTime)timer=setTimeout(function(){
    finishOne({code:0,kind:"\u672a\u6309\u65f6\u56de\u8c03"});
    if(ctl)try{ctl.abort();}catch(_){}
  },seconds*1000+200);
  try {
    if(id==="task") {
      o.timeout=1000*seconds;
      o.opts={redirection:false};
      $task.fetch(o).then(function(r){cb(null,r);},function(e){cb(e,null);});
    } else if(id==="fetch"){
      ctl=new AbortController();
      fetch(url,{method:o.method,headers:o.headers,body:o.body,redirect:"error",credentials:"omit",cache:"no-store",signal:ctl.signal}).then(function(r){
        return r.text().then(function(t){cb(null,r,t);});
      }).catch(function(e){cb(e,null);});
    } else {
      o.timeout=seconds;
      o["auto-redirect"]=false;
      var fn=isGet?"get":"post";
      if(!http(fn))return finishOne({code:0,kind:"\u63a5\u53e3\u4e0d\u53ef\u7528"});
      var pending=$httpClient[fn](o,cb);
      if(pending && typeof pending.then==="function") {
        pending.then(function(r){if(r && typeof r==="object" && statusOf(r))cb(null,r);},
          function(e){cb(e,null);});
      }
    }
  } catch(e){finishOne({code:0,kind:"\u63a5\u53e3\u5f02\u5e38"});}
}
function secondsLabel(ms){return ms<100?"\u4e0d\u52300.1\u79d2":(Math.round(ms/100)/10)+"\u79d2";}
function routeTest(group,diagnostic,ready) {
  var available=routes(group), start=Date.now(), completed=false;
  if(diagnostic) {
    put(verifiedSlot,{});
    put(routeSlot,{});
  }
  if(!available.length)return problem("R6","\u8fd9\u4e2a\u811a\u672c\u73af\u5883\u6ca1\u6709\u53ef\u7528\u7684\u53d1\u9001\u63a5\u53e3\u3002\u672a\u53d1\u5bc6\u94a5\u6216\u63d0\u95ee\u3002");
  var cache=read(routeSlot);
  if(!diagnostic && cache && available.indexOf(cache.id)!==-1 && start-cache.when>=0 && start-cache.when<120000) {
    return ready(cache.id);
  }
  var timer,first,better,list,control,attempts=0;
  function stop() {
    completed=true;
    if(timer!=null && canTime)clearTimeout(timer);
  }
  function fail() {
    if(closed||completed)return;
    stop();
    var p=better||first||{kind:"\u672a\u6309\u65f6\u56de\u8c03"};
    var g=list||{kind:"\u672a\u5b8c\u6210"}, c=control||{kind:"\u672a\u5b8c\u6210"};
    var tag="R5",reason="\u811a\u672c\u672a\u53d6\u5f97\u53ef\u7528\u7684\u5bf9\u8bdd\u54cd\u5e94\u3002";
    if(p.partial || p.code===401) {tag="R1";reason="\u8ba4\u8bc1\u56de\u590d\u4e0d\u5b8c\u6574\uff0c\u672a\u786e\u8ba4\u8fde\u63a5\u3002";}
    else if(p.code){tag="R4";reason="\u5bf9\u8bdd\u63a5\u53e3\u8fd4\u56de\u4e86\u610f\u5916\u54cd\u5e94\u3002";}
    else if(g.code){tag="R2";reason="\u6a21\u578b\u5217\u8868\u6709\u56de\u5e94\uff0c\u5bf9\u8bdd\u8bf7\u6c42\u6ca1\u6536\u5230\u72b6\u6001\u7801\u3002";}
    else if(c.code){tag="R3";reason="\u5bf9\u7167\u6709\u56de\u5e94\uff0c\u4e24\u4e2a OpenAI \u8bf7\u6c42\u90fd\u6ca1\u62ff\u5230\u72b6\u6001\u7801\u3002";}
    else if(p.kind==="\u63a5\u53e3\u5f02\u5e38"||p.kind==="\u63a5\u53e3\u4e0d\u53ef\u7528"){tag="R6";reason="\u811a\u672c\u53d1\u9001\u8bf7\u6c42\u65f6\u53d1\u751f\u5f02\u5e38\u3002";}
    var msg="\u5bf9\u8bdd"+p.kind+"\uff0c\u5217\u8868"+g.kind+"\uff0c\u5bf9\u7167"+c.kind+"\u3002";
    if(first && p!==first && p.kind!==first.kind) msg+="\u9ed8\u8ba4"+first.kind+"\u3002";
    msg+="\u5c1d\u8bd5"+attempts+"\u6b21\uff0c\u7528\u65f6"+secondsLabel(Date.now()-start)+"\u3002";
    return problem(tag,reason+msg+"\u672a\u53d1\u5bc6\u94a5\u6216\u63d0\u95ee\u3002");
  }
  function observe(id,r) {
    if(completed||closed)return;
    if(!first)first=r;
    if(r.ok){
      stop();
      if(diagnostic) {
        var saved=put(verifiedSlot,{when:Date.now()});
        if(saved)put(routeSlot,{id:id,when:Date.now()});
        var what=id==="normal"?"\u5e38\u89c4\u8bf7\u6c42":id==="task"?"\u4efb\u52a1\u63a5\u53e3":id==="fetch"?"Fetch":"\u5907\u7528\u53c2\u6570";
        return problem("R0","\u5bf9\u8bdd\u63a5\u53e3\u5df2\u8fd4\u56de\u9884\u671f\u7684 401\uff0c"+what+"\u7528\u65f6"+secondsLabel(r.ms)+"\u3002\u672a\u53d1\u9001\u5bc6\u94a5\u6216\u63d0\u95ee\u3002"+(saved?"\u5c1a\u672a\u9a8c\u8bc1\u5bc6\u94a5\u3002":"\u672c\u673a\u672a\u80fd\u4fdd\u5b58\u68c0\u67e5\u7ed3\u679c\u3002"));
      }
      return ready(id);
    }
    if(r.code===403 || r.code===429 || (r.code>=300 && r.code<400) || r.kind==="\u5730\u5740\u53d8\u5316") {
      stop();
      return problem("R4",(r.code===403?"\u5bf9\u8bdd\u63a5\u53e3\u62d2\u7edd\u8bbf\u95ee\uff08403\uff09\u3002":r.code===429?"\u5bf9\u8bdd\u63a5\u53e3\u9650\u6d41\uff08429\uff09\u3002":"\u5bf9\u8bdd\u63a5\u53e3\u53d1\u751f\u91cd\u5b9a\u5411\uff0c\u68c0\u67e5\u5df2\u505c\u6b62\u3002")+"\u672a\u53d1\u5bc6\u94a5\u6216\u63d0\u95ee\u3002");
    }
    if((r.code===401||r.partial) || (r.code && !(better && (better.code===401||better.partial))))better=r;
  }
  if(canTime)timer=setTimeout(fail,18800);
  var preferred=available.shift();
  attempts++;
  send(preferred,group,9,"probe",null,null,function(primary){
    observe(preferred,primary);
    if(completed||closed)return;
    // Only failed checks use the independent GETs. Never treat GET as proof of POST.
    var reader=http("get")?"normal":available.concat([preferred]).find(function(x){return x==="task"||x==="fetch";});
    var queue=[];
    if(reader){
      queue.push([reader,"list"],[reader,"control"]);
    } else list=control={kind:"\u65e0\u8bfb\u53d6\u63a5\u53e3"};
    available.forEach(function(id){queue.push([id,"probe"]);});
    var active=0;
    function pump(){
      if(completed||closed)return;
      var remain=Math.floor((18000-(Date.now()-start))/1000);
      while(remain>0 && active<3 && queue.length && !closed && !completed){
        var item=queue.shift();
        active++;
        launch(item[0],item[1],Math.min(item[1]==="probe"?4:5,remain));
        remain=Math.floor((18000-(Date.now()-start))/1000);
      }
      if(!active && !completed && !closed)fail();
    }
    function launch(id,mode,seconds){
      if(mode==="probe")attempts++;
      send(id,group,seconds,mode,null,null,function(r){
        if(completed||closed)return;
        active--;
        if(mode==="probe")observe(id,r);
        else if(mode==="list")list=r;
        else {
          if(r.code===200)r.kind=typeof r.data==="string" && /^#!name=VoiceRoute\s/.test(r.data)?"\u6587\u4ef6\u6b63\u5e38":"200\u672a\u6838\u5b9e\u5185\u5bb9";
          control=r;
        }
        pump();
      });
    }
    pump();
  });
}

function handle(req) {
  if(!req || String(req.method||"POST").toUpperCase()!=="POST")return finish({});
  var matched=/^https:\/\/prod-yabuli\.qianwen\.com(?::443)?\/v1\/sessions\/(?:([A-Za-z0-9_-]+)\/)?responses(?:\?.*)?$/.exec(String(req.url||""));
  if(!matched) return finish({});
  var ua=header(req.headers,"user-agent");
  if(header(req.headers,"origin") || header(req.headers,"sec-fetch-site") || /^(WritingTools|VisualIntelligence|Mozilla)\b/i.test(ua))return finish({});
  var body=parse(req.body);
  var groupId=String(body && body.configuration && body.configuration.response_configuration_group_id||"");
  var contentKey=body && body.response_format && body.response_format.json_schema && body.response_format.json_schema.content_property;
  if(/^(compose|writing)|visualintelligence/i.test(groupId) || (contentKey && contentKey!=="content")) return finish({});
  var previous=matched[1];
  var known=previous && threads().find(function(t){return t.id===previous;});
  // The upstream minimal Siri sample lacks both user-agent and group ID.
  var minimal=!ua && !groupId && body && Array.isArray(body.input) && body.input.some(function(v) {
    return v && v.type==="message" && v.message && v.message.role==="user";
  });
  if(!/^Siri\b/i.test(ua) && !/^siri\./i.test(groupId) && !known && !minimal)return finish({});
  session={id:previous || newSessionId(),resumed:!!previous};
  if(!body || !Array.isArray(body.input))return problem("V0","\u5df2\u6536\u5230 Siri \u8bf7\u6c42\uff0c\u4f46\u6ca1\u8bfb\u5230\u95ee\u53e5\u3002");
  var asked=messages(body);
  if(asked===null)return finish({});
  if(!asked.length || asked[asked.length-1].role!=="user")return problem("V0","\u6ca1\u6709\u627e\u5230\u6587\u5b57\u95ee\u53e5\u3002");
  var query=asked[asked.length-1].content;
  title=Array.from(query).slice(0,20).join("") || "\u63d0\u95ee";
  var command=query.replace(/[\uff0c\u3002\uff01\uff1f\u3001,.!?\s]/g,"");
  // Diagnostic always runs before loading provider settings. A first use that is
  // misrecognized as an ordinary question is still a keyless connectivity check.
  var checkNetwork=/(?:\u68c0\u67e5|\u68c0\u6d4b|\u6d4b\u8bd5|\u6d4b\u4e00\u4e0b|\u68c0\u67e5\u4e00\u4e0b|\u6d4b\u8bd5\u4e00\u4e0b)(?:\u6a21\u578b|\u5927\u6a21\u578b|\u672c\u673a|\u8bed\u97f3|\u7f51\u7edc|GPT|OpenAI)(?:\u7684)?(?:\u8fde\u63a5|\u8fde\u901a\u6027|\u7ebf\u8def|\u7f51\u7edc|\u94fe\u63a5|\u94fe\u8def|\u8fde\u7ed3|\u8fde\u63a5\u6027|\u8054\u63a5|\u8fde\u8857)/i.test(command);
  if(checkNetwork) {
    title="\u8fde\u63a5\u68c0\u67e5";
    return routeTest("",true,null);
  }
  var cfg=read(stateKey);
  var provider=setting(cfg,"Provider").toLowerCase();
  var key=setting(cfg,"OpenAIKey").replace(/^Bearer\s+/i,"").trim();
  var model=setting(cfg,"OpenAIModel")||"gpt-6-luna";
  var enabled=setting(cfg,"EnableChat")!=="0";
  var ready=key && !/[\s\x00-\x1f\x7f]/.test(key) && !/[\uff0a*\u2022]/.test(key) && key.length<=2048;
  var right=!provider || /^(openai|gpt|chatgpt)$/.test(provider);
  if(command==="\u68c0\u67e5\u672c\u673a\u8bed\u97f3" || command==="\u68c0\u67e5\u672c\u673a\u8bed\u97f3\u8fde\u63a5") {
    title="\u672c\u673a\u68c0\u67e5";
    return emit("VoiceRoute \u5df2\u63a5\u5230 Siri\u3002"+(!enabled?"\u539f\u8bbe\u7f6e\u4e2d\u5bf9\u8bdd\u5df2\u5173\u95ed\u3002":!right?"\u539f\u8bbe\u7f6e\u9009\u62e9\u4e86\u5176\u4ed6\u670d\u52a1\u5546\u3002":!ready?"\u6ca1\u6709\u8bfb\u5230\u53ef\u7528\u7684 OpenAI \u5bc6\u94a5\u3002":"\u53ef\u4ee5\u8bfb\u53d6\u672c\u673a\u914d\u7f6e\u3002")+"\u672c\u6b21\u4ec5\u68c0\u67e5\u624b\u673a\u7aef\uff0c\u672a\u8c03\u7528\u6a21\u578b\u3002");
  }
  if(!enabled) return finish({});
  var group=setting(cfg,"Policy");
  if(group.length>120 || /[\r\n]/.test(group))group="";
  var verified=read(verifiedSlot);
  var testKey=/^(?:sk-)?(?:test|demo|example|placeholder|dummy|fake|invalid)(?:[-_]|$)/i.test(key);
  if(!verified || !(verified.when>0) || testKey){
    title="\u8fde\u63a5\u68c0\u67e5";
    return routeTest(group,true,null);
  }
  if(!right) return problem("V1","\u539f\u9762\u677f\u9009\u62e9\u4e86\u5176\u4ed6\u670d\u52a1\u5546\u3002\u8bf7\u5728\u539f\u9762\u677f\u9009 ChatGPT \u5e76\u4fdd\u5b58\u3002");
  if(!ready)return problem("V1","\u6ca1\u6709\u8bfb\u5230\u672c\u673a\u4fdd\u5b58\u7684 OpenAI API \u5bc6\u94a5\u3002\u8bf7\u52ff\u5728\u804a\u5929\u4e2d\u53d1\u9001\u5bc6\u94a5\u3002");
  if(!/^[a-zA-Z0-9._:/-]{1,150}$/.test(model))return problem("V1","\u8bf7\u6838\u5bf9\u4fdd\u5b58\u7684\u6a21\u578b\u540d\u79f0\u3002");
  var limit=Math.min(65,Math.max(10,parseInt(setting(cfg,"Timeout"),10)||45));
  var turns=(known && !asked.some(function(m){return m.role==="assistant";}) ? known.turns : []).concat(asked);
  var instruction=setting(cfg,"SystemPrompt") || "\u76f4\u63a5\u56de\u7b54\u7528\u6237\u521a\u624d\u8bf4\u7684\u8bdd\u3002\u9ed8\u8ba4\u7528\u7b80\u6d01\u81ea\u7136\u7684\u4e2d\u6587\uff0c\u9002\u5408\u8bed\u97f3\u6717\u8bfb\u3002\u4e0d\u590d\u8ff0\u5524\u9192\u8bcd\u3002";
  var data={model:model,messages:[{role:"system",content:instruction}].concat(turns),stream:false,store:false};
  if(/^gpt-6-luna$/i.test(model))data.reasoning_effort="none";
  var cap=parseInt(setting(cfg,"MaxTokens"),10);
  if(cap>0)data.max_completion_tokens=cap;
  var encoded=JSON.stringify(data);
  if(encoded.length>90000)return problem("V0","\u63d0\u95ee\u592a\u957f\uff0c\u8bf7\u65b0\u5efa\u5bf9\u8bdd\u6216\u7f29\u77ed\u63d0\u95ee\u3002");
  if(canTime)guard=setTimeout(function(){
    if(!closed)problem(liveSent?"V5":"V3",liveSent?"\u7b49\u5f85\u6a21\u578b\u56de\u590d\u8d85\u65f6\u3002\u6ca1\u6709\u81ea\u52a8\u91cd\u53d1\u3002":"\u7b49\u5f85\u8fde\u63a5\u8d85\u65f6\u3002\u6ca1\u6709\u53d1\u9001\u5bc6\u94a5\u548c\u63d0\u95ee\u3002");
  },81000);
  routeTest(group,false,function(id) {
    if(liveSent||closed)return;
    liveSent=true;
    var secs=Math.min(limit,Math.max(1,80-Math.ceil((Date.now()-requestStarted)/1000)));
    send(id,group,secs,"chat",encoded,key,function(received) {
      var code=received.code, raw=received.data;
      var result=parse(raw);
      if(!code){
        put(routeSlot,{});
        return problem("V5","\u5df2\u5c1d\u8bd5\u53d1\u9001\u95ee\u9898\uff0c"+received.kind+"\u3002\u672a\u81ea\u52a8\u91cd\u53d1\u3002");
      }
      if(code===401) {
        var reason=result && result.error && result.error.message || raw;
        var missing=/missing (bearer|auth|api)|didn.t provide an api key|no api key/i.test(String(reason));
        return problem("V6",missing?"\u6b63\u5f0f\u8bf7\u6c42\u7f3a\u5c11\u8ba4\u8bc1\u4fe1\u606f\u3002":"OpenAI \u672a\u63a5\u53d7\u672c\u673a\u4fdd\u5b58\u7684 API \u5bc6\u94a5\u3002");
      }
      if(code===429) {
        var exhausted=result && result.error && (result.error.code==="insufficient_quota" || result.error.type==="insufficient_quota");
        return problem("V7",exhausted?"OpenAI \u63d0\u793a API \u989d\u5ea6\u4e0d\u8db3\u3002":"OpenAI \u5f53\u524d\u9650\u5236\u8bf7\u6c42\uff0c\u8bf7\u7a0d\u540e\u518d\u8bd5\u3002");
      }
      if(code===400||code===404)return problem("V7","OpenAI \u8fd4\u56de "+code+"\u3002\u8bf7\u6838\u5bf9\u6a21\u578b\u540d\u79f0\u548c\u53ef\u7528\u6743\u9650\u3002");
      if(code<200||code>=300)return problem("V7","\u6a21\u578b\u63a5\u53e3\u8fd4\u56de "+code+"\uff0c\u672a\u80fd\u5b8c\u6210\u56de\u7b54\u3002");
      var choice=result && result.choices && result.choices[0];
      var answer=choice && choice.message && (choice.message.content||choice.message.refusal);
      if(typeof answer!=="string"||!answer.trim()||result.error) return problem("V8","\u6536\u5230\u4e86\u56de\u590d\uff0c\u4f46\u6ca1\u6709\u53ef\u663e\u793a\u7684\u6587\u5b57\u3002");
      answer=answer.trim().split(key).join("[\u5df2\u9690\u85cf]");
      if(answer.length>35000) answer=Array.from(answer).slice(0,17000).join("")+"\u2026";
      put(routeSlot,{id:id,when:Date.now()});
      var stored=remember(session.id,turns.concat([{role:"assistant",content:answer}]));
      var shown=previous ? answer : "\u3010GPT\u3011"+answer;
      if(!stored)shown+="\n\u672c\u673a\u672a\u80fd\u4fdd\u5b58\u672c\u8f6e\u4e0a\u4e0b\u6587\u3002";
      emit(shown);
    });
  });
}
try {handle(typeof $request==="undefined" ? null : $request);}
catch (_) {
  if(session)problem("V9","\u624b\u673a\u5904\u7406\u95ee\u9898\u65f6\u51fa\u9519\u3002");
  else finish({});
}

})();
