/* NX12: anonymous iPhone handoff. No keys, user prompts or logs stored.
   Only the test page can initiate an anonymous {} connection probe.
   Optional Siri rule accepts only the fixed test command. Redirects stay
   on the same host and contain only a synthetic ID and a bounded counter.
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
  var root="https://prod-yabuli.qianwen.com/nx12",api="https://api.openai.com/v1/chat/completions";
  var r=typeof $request==="object" && $request || {};
  var url=String(r.url||"").replace(":443/","/"),verb=String(r.method||"").toUpperCase();
  var done=false, clock=Date.now();
  function local(body,t) {
    if(done)return;
    done=true;
    return $done({response:{status:200,headers:headers(t||"text/plain"),body:body}});
  }
  function report(s){return local("NX12 "+s);}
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

  var slot="NX12.ProbeState.v1",mark=header(r.headers,"x-nx12");
  function read(){
    try{
      var a=parse($persistentStore.read(slot));
      if(a && /^[a-f0-9]{16}$/.test(a.id) && a.ts<=clock && clock-a.ts<135000 && /^(open|job|sent|auth|error)$/.test(a.state))return a;
    }catch(_){}
    return null;
  }
  function save(a){
    try{
      var t=a?JSON.stringify(a):"";
      $persistentStore.write(t,slot);
      return ($persistentStore.read(slot)||"")===t;
    }catch(_){return false;}
  }
  function reply(code){
    return local(buildSiriBody({text:"NX12 "+code,summary:"NX12",continueUrl:"https://chatgpt.com",session:{id:newSessionId(),resumed:false}}),"text/event-stream");
  }
  function turn(id,n){
    var a=read();
    if(!a || a.id!==id)return reply("E0");
    if(a.state==="auth" || a.state==="error"){
      save(null);return reply((a.state==="auth"?"A401":"E1")+" H"+n);
    }
    if(n>=9 || clock-a.start>12500 || typeof setTimeout!=="function")return reply(a.state==="sent"?"E2":"E3");
    // A 303 discards the incoming POST body. Never redirect the assistant
    // to a provider. Only the isolated page may send an anonymous probe.
    function next(){
      var h=headers("text/plain");
      h.Location=root+"/turn/"+a.id+"/"+(n+1);
      $done({response:{status:303,headers:h,body:""}});
    }
    if(n===0)return next();
    setTimeout(next,n<3?350:n<6?700:1200);
  }
  function begin(mode){
    var a=read();
    if(!a || a.mode!==mode || a.state!=="open")return reply("E0");
    a.state="job";a.start=clock;
    if(!save(a))return reply("E4");
    return turn(a.id,0);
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
    if(/^检查模型连接(十二|12)号$/.test(cmd))return begin("siri");
    if(/^取(回)?回答(十二|12)号$/.test(cmd)){
      var s=read();
      if(s && s.mode==="siri" && s.state==="auth"){save(null);return reply("B401");}
      return reply("E5");
    }
    return $done({});
  }
  var path=url.indexOf(root+"/")===0?url.slice(root.length+1):"";
  var hop=/^turn\/([0-9a-f]{16})\/([1-9])$/.exec(path);
  if(hop && verb==="GET")return turn(hop[1],Number(hop[2]));
  if(url===root && verb==="GET")return page();
  if(!path || verb!=="POST" || r.body!=="{}" || mark!=="empty")return report("SKIP");
  if(path==="clear")return report(save(null)?"CLEARED":"ERROR");
  if(path==="mock")return begin("mock");
  if(path==="arm" || path==="listen"){
    var a={state:"open",id:randomHex(16),ts:clock,mode:path==="arm"?"mock":"siri"};
    return report(save(a)?"READY":"ERROR");
  }
  var a=read();
  if(!a)return report("OFF");
  if(path==="work"){
    if(a.state!=="job")return report(a.state==="open"?"WAIT":"BUSY");
    a.state="sent";
    if(!save(a))return report("ERROR");
    return $done({url:api,method:"POST",body:"{}",headers:{Host:"api.openai.com","Content-Type":"application/json",Accept:"application/json"}});
  }
  if((path==="ok"||path==="fail") && a.state==="sent"){
    a.state=path==="ok"?"auth":"error";
    return report(save(a)?"SAVED":"ERROR");
  }
  return report("SKIP");
  function screen(){
    var $=function(k){return document.getElementById(k);};
    var log=$("log"),run=$("run"),arm=$("arm"),clear=$("clear"),busy=false,stopped=false,t0;
    function note(s){
      var line=document.createElement("p");
      line.textContent=((Date.now()-t0)/1000).toFixed(2)+"s   "+s;
      log.append(line);
    }
    async function task(k){
      var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort();},k==="mock"?17000:9500);
      try{
        var res=await fetch("/nx12/"+k,{method:"POST",body:"{}",headers:{"Content-Type":"application/json","X-NX12":"empty"},
          mode:"same-origin",cache:"no-store",redirect:k==="mock"?"follow":"error",credentials:"omit",referrerPolicy:"no-referrer",signal:ctl.signal});
        var v=await res.text();
        if(k==="work" && res.status===401 && /missing bearer|missing authentication|provide an api key/i.test(v))return "AUTH";
        if(k==="mock" && res.status===200 && /session\.response\.done/.test(v) && /text\/event-stream/i.test(res.headers.get("Content-Type")||"")){
          var m=v.match(/NX12 (A401 H[0-9]|E[0-9])/);
          if(m)return "SSE "+m[1];
        }
        if(res.status===200 && /^NX12 [A-Z ]{2,10}$/.test(v))return v.slice(5);
        return "HTTP "+res.status;
      }catch(_){return ctl.signal.aborted?"TIME":"WEB ERR";}finally{clearTimeout(timer);}
    }
    function delay(ms){return new Promise(function(resolve){setTimeout(resolve,ms);});}
    async function start(mock){
      if(busy)return;
      busy=run.disabled=arm.disabled=true;stopped=false;t0=Date.now();log.textContent="";
      try{
        var state=await task(mock?"arm":"listen");
        note("Store "+state);if(state!=="READY")return;
        var pending=mock?task("mock").then(function(v){note(v);return v;}):null;
        var limit=mock?11500:120000,step=mock?140:550,attempts=0;
        if(!mock)note("Listening for one test / 120s");
        while(!stopped && Date.now()-t0<limit && attempts++<225){
          await delay(step);if(stopped)break;
          var result=await task("work");
          if(result==="WAIT")continue;
          note("Empty POST "+result);
          if(result==="AUTH")note("Return "+await task("ok"));
          else if(result!=="OFF" && result!=="BUSY")note("Stop "+await task("fail"));
          break;
        }
        if(pending)await pending;
        if(!mock && !stopped && result==="AUTH")note("Check Siri. Tap Clear when done.");
        else note(await task("clear"));
      }finally{busy=run.disabled=arm.disabled=false;}
    }
    run.onclick=function(){return start(true);};
    arm.onclick=function(){return start(false);};
    clear.onclick=async function(){stopped=true;t0=t0||Date.now();note(await task("clear"));};
  }
  function page(){
    return local('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NX12</title><style>body{font:14px -apple-system,system-ui;margin:16px;background:#102434;color:white}h1{font-size:20px}p{font:13px ui-monospace,monospace;color:#9bedd5}button{background:#9bedd5;color:#102434;border:0;border-radius:8px;font-size:14px;padding:12px;margin:4px 3px 8px 0}button:disabled{opacity:.4}</style><h1>NX12 / iPhone</h1><button id="run">Test</button><button id="arm">Listen 120s</button><button id="clear">Clear</button><div id="log"></div><small>One anonymous empty request only. No conversation or key. A401 = network check, not a model answer.</small><script>('+screen.toString()+')();<\/script>',"text/html");
  }
})();
