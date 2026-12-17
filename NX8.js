/* NX8. Disposable synthetic response checks for Nextin. No Siri URL,
   stored values, incoming credentials or user content. Disable after use.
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
  var base="https://prod-yabuli.qianwen.com/nx8";
  var chat="https://api.openai.com/v1/chat/completions";
  var tag="?nx8_empty=317da91";
  var req=typeof $request==="object" && $request || {};
  var url=String(req.url||"").replace(":443/","/");
  function hdr(t) {
    return {"Content-Type":t+"; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer",
      "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
  }
  function local(body,t) {return $done({response:{status:200,headers:hdr(t||"text/plain"),body:body}});}
  function page(){
    var run=document.getElementById("run"),box=document.getElementById("results");
    var cases=[["local","Request"],["control","Response"],["self","Local pair"],["raw","Original URL"],["dest","Target URL"],["pair","Dual body"],["code","Status"],["stream","SSE"],["dual","Dual SSE"]];
    async function probe(k){
      var row=document.createElement("p"),out=document.createElement("strong");
      row.append(k[1],out);box.append(row);out.textContent="...";
      var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort();},14000);
      try{
        var r=await fetch("/nx8/"+k[0],{method:"POST",headers:{"X-NX8-Test":"empty","Content-Type":"application/json"},
          mode:"same-origin",cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",body:"{}",signal:ctl.signal});
        var data=await r.text(),kind="RAW";
        if(/^NX8 (OK|SKIP|NO RESPONSE|API [0-9]{1,3}|OTHER [0-9]{1,3})$/.test(data))kind=data.slice(4);
        else if(/^NX-02 OK/.test(data))kind="BODY OK";
        else if(/^N5-OUT-(?:POST|GET|NA)-(?:MISSING|DUMMY|OTHER)\d{1,3}$/.test(data))kind=data.slice(7);
        else if(/NX8 AUTH/.test(data) && /session\.response\.done/.test(data))kind="SSE AUTH";
        else if(/NX8 OTHER/.test(data) && /session\.response\.done/.test(data))kind="SSE OTHER";
        else if(/missing bearer|missing authentication|provide an api key/i.test(data))kind="RAW AUTH";
        out.textContent=r.status+" "+kind;
      }catch(_){out.textContent=ctl.signal.aborted?"TIME":"WEB ERROR";}
      clearTimeout(timer);
    }
    run.onclick=async function(){run.disabled=true;box.textContent="";
      for(var i=0;i<cases.length;i++)await probe(cases[i]);
      run.textContent="Run again";run.disabled=false;
    };
  }
  function eventBody(ok){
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

    return buildSiriBody({text:ok?"NX8 AUTH":"NX8 OTHER",summary:"NX8",continueUrl:"https://chatgpt.com",session:{id:"nx8-synthetic",resumed:false}});
  }
  var response=typeof $response==="object" && $response;
  var arg=typeof $argument==="string"?$argument:"";
  if(response || /^reply=/.test(arg)){
    if(!response)return $done({body:"NX8 NO RESPONSE"});
    var n=Number(response.status||response.statusCode||0);
    if(!(n>=100 && n<600 && n%1===0))n=0;
    var isAuth=/missing bearer|missing authentication|provide an api key/i.test(String(response.body||""));
    var stream=arg==="reply=sse" || /\/nx8\/(stream|dual)$/.test(url) || url===chat+tag+"s";
    var msg="NX8 "+(isAuth?"API ":"OTHER ")+n;
    return $done({status:200,statusCode:200,headers:hdr(stream?"text/event-stream":"text/plain"),body:stream?eventBody(isAuth && n===401):msg});
  }
  if(url===base && req.method==="GET"){
    return local('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NX8</title><style>body{font:15px -apple-system,system-ui;margin:18px;background:#102538;color:white}h1{font-size:20px}p{display:flex;justify-content:space-between;margin:12px 0}strong{color:#83dccc}button{width:100%;background:#8be3cb;padding:12px;font-size:16px;border:none;border-radius:10px}</style><h1>NX8 / Response tests</h1><section id="results"></section><button id="run">Run empty POST tests</button><p>Fixed synthetic requests only. No key or question.</p><script>('+page.toString()+')();<\/script>',"text/html");
  }
  if(url.indexOf(base+"/")!==0)return $done({});
  var k=url.slice(base.length+1);
  if(!/^(local|self|raw|dest|pair|code|stream|dual)$/.test(k))return $done({});
  var names=Object.keys(req.headers||{});
  if(req.method!=="POST" || req.body!=="{}" ||
     names.some(function(h){return /^(authorization|cookie|proxy-authorization|x-siri-token)$/i.test(h);}) ||
     !names.some(function(h){return /^x-nx8-test$/i.test(h) && req.headers[h]==="empty";}))return local("NX8 SKIP");
  if(k==="local" || k==="self")return local("NX8 OK");
  var dest=chat+(k==="dest"||k==="pair"?tag+"b":k==="dual"?tag+"s":"");
  return $done({url:dest,method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json",Host:"api.openai.com"},body:"{}"});
})();
