/* NX9: synthetic iPhone-only request/response checks. Never install as
   a conversation handler. Only /nx9 requests created by the test page
   can be forwarded. No access to keys, saved settings or user prompts. */
(function () {
  "use strict";
  var base="https://prod-yabuli.qianwen.com/nx9";
  var api="https://api.openai.com/v1/chat/completions?nx9_empty=9afdb2";
  var r=typeof $request==="object" && $request || {};
  var u=String(r.url||"").replace(":443/","/");
  var resp=typeof $response==="object" && $response;
  var arg=typeof $argument==="string"?$argument:"";
  function headers(t) {
    return {"Content-Type":t+"; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer",
      "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
  }
  function local(body,t) {return $done({response:{status:200,headers:headers(t||"text/plain"),body:body}});}
  function board(){
    var run=document.getElementById("run"), view=document.getElementById("view");
    var cases=["plain","pass","body","same","move","url","nohost","host","inhead","outhead","binary","external","accept"];
    async function one(name){
      var row=document.createElement("div"),out=document.createElement("b");
      row.append(name,out);view.append(row);out.textContent="...";
      var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort();},11000);
      try{
        var res=await fetch("/nx9/"+name,{method:"POST",headers:{"X-NX9-Case":name,"Content-Type":"application/json"},body:"{}",
          mode:"same-origin",cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:ctl.signal});
        var txt=await res.text(),t="RAW";
        if(/^NX9 [A-Z0-9 -]{1,38}$/.test(txt))t=txt.slice(4);
        else if(/^NX-02 OK/.test(txt))t="BODY OK";
        else if(/missing bearer|missing authentication|provide an api key/i.test(txt))t="AUTH";
        if(res.headers.get("X-NX9-Reply")==="yes")t+=" HEAD";
        if(t==="AUTH" || t==="RAW"){
          var enc=res.headers.get("Content-Encoding")||"";
          var mime=res.headers.get("Content-Type")||"";
          t+=(/json/i.test(mime)?" J":/event-stream/i.test(mime)?" E":" -")+(enc?"Z":"-");
        }
        out.textContent=res.status+" "+t;
      }catch(_){out.textContent=ctl.signal.aborted?"TIME":"WEB ERR";}
      clearTimeout(tm);
    }
    run.onclick=async function(){
      run.disabled=true;view.textContent="";
      for(var i=0;i<cases.length;i++)await one(cases[i]);
      run.textContent="Run again";run.disabled=false;
    };
  }
  if(resp || /^out=/.test(arg)){
    if(!resp)return $done({body:"NX9 NO RESPONSE"});
    var n=Number(resp.status||resp.statusCode||0);
    if(!(n>=100&&n<=599&&n%1===0))n=0;
    var h=headers("text/plain");
    h["X-NX9-Reply"]="yes";
    if(/outhead/.test(arg+u))return $done({headers:h});
    var body=String(resp.body||"");
    var kind=/missing bearer|missing authentication|provide an api key/i.test(body)?"AUTH":"REPLY";
    var path=u.indexOf("https://api.openai.com/")===0?"API":u===base+"/arrive"?"NEW":u.indexOf(base+"/")===0?"OLD":"NA";
    return $done({status:200,statusCode:200,headers:h,body:"NX9 "+kind+" "+n+" "+path});
  }
  if(u===base && r.method==="GET"){
    return local('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>NX9</title><style>body{background:#10263a;color:white;font:14px system-ui;margin:14px}h1{font-size:18px}div{display:flex;justify-content:space-between;padding:3px 0}b{color:#8fe1d5}button{width:100%;padding:9px;font-size:15px;border:0;background:#8fe1d5;border-radius:8px;margin-top:10px}</style><h1>NX9 / request and reply</h1><section id="view"></section><button id="run">Run empty tests</button><script>('+board.toString()+')();<\/script>',"text/html");
  }
  if(u.indexOf(base+"/")!==0)return $done({});
  var key=u.slice(base.length+1);
  if(!/^(pass|body|same|move|url|nohost|host|inhead|outhead|binary|external|accept)$/.test(key))return $done({});
  var names=Object.keys(r.headers||{});
  if(r.method!=="POST" || (key!=="inhead" && r.body!=="{}") ||
    names.some(function(k){return /^(authorization|cookie|proxy-authorization|x-siri-token|x-api-key)$/i.test(k);}) ||
    !names.some(function(k){return /^x-nx9-case$/i.test(k)&&r.headers[k]===key;}))return local("NX9 STOP");
  if(key==="pass")return $done({});
  if(key==="body")return $done({body:"{}"});
  if(key==="same"||key==="move")return $done({url:key==="same"?u:base+"/arrive",body:"{}"});
  var to=api+key;
  if(key==="url")return $done({url:to});
  var out={"Content-Type":"application/json","Accept":"application/json","Accept-Encoding":"identity","Content-Length":"2"};
  if(key!=="nohost")out.Host="api.openai.com";
  if(key==="accept")out.Accept="*/*";
  return $done({url:to,method:"POST",headers:out,body:"{}"});
})();
