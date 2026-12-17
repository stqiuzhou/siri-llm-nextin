/* NX11: measure whether two independent scripts can complete one local exchange.
   For synthetic diagnostics only. Requires the NX10 module. No saved settings,
   credentials, user questions, network logs, real Siri or live model calls. */
(function(){
  "use strict";
  var origin="https://prod-yabuli.qianwen.com";
  var req=typeof $request==="object" && $request || {};
  var url=String(req.url||"").replace(":443/","/"),method=String(req.method||"").toUpperCase();
  var res=typeof $response==="object" && $response;
  var slot="NX10.SingleSyntheticProbe.v1";
  function read(){
    try {
      var m=/^(READY|PENDING|ACK) (\d{13})$/.exec(String($persistentStore.read(slot)||""));
      var age=m?Date.now()-Number(m[2]):-1;
      if(m && age>=0 && age<30000)return {code:m[1],ts:Number(m[2])};
    } catch(_){}
    return {code:"EMPTY",ts:0};
  }
  function ack(){
    var v=read();
    try{
      if(v.code==="PENDING" && $persistentStore.write("ACK "+v.ts,slot)!==false && read().code==="ACK")return "OK";
    }catch(_){}
    return "LATE";
  }
  function headers(html){
    return {"Content-Type":(html?"text/html":"text/plain")+"; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer",
      "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
  }
  function local(s,html){return $done({response:{status:200,headers:headers(html),body:html?s:"NX11 "+s}});}
  if(res){
    if(url!==origin+"/nx10/net" && url!==origin+"/nx11/origin")return $done({});
    var code=Number(res.statusCode||res.status);
    var body=String(res.body||"");
    var auth=code===401 && /missing bearer|missing authentication|provide an api key/i.test(body);
    return $done({status:200,headers:headers(false),body:"NX11 "+(auth?"PAIRED AUTH":code===404?"CONTROL":"RESPONSE")});
  }
  if(url.indexOf(origin+"/nx11")!==0 || method!=="GET")return $done({});
  var id=url.slice(origin.length+5);
  if(id){
    var h=req.headers||{};
    var marker=Object.keys(h).some(function(k){return k.toLowerCase()==="x-nx11" && h[k]==="empty";});
    if(!marker)return local("SKIP");
    if(id==="/read")return local(read().code);
    if(id==="/ack")return local(ack());
    if(id==="/fresh"){
      var now=Date.now();
      return local(read().code==="READY" && $persistentStore.write("PENDING "+now,slot)!==false?"QUEUED":"SKIP");
    }
    if(id==="/end"){
      if(read().code!=="ACK")return local("NO ACK");
      $persistentStore.write("",slot);
      return local(read().code==="EMPTY"?"CONSUMED":"CLEAR FAILED");
    }
    return local("SKIP");
  }
  function board(){
    var view=document.getElementById("view"),run=document.getElementById("run");
    function line(name){
      var p=document.createElement("p"),b=document.createElement("b");
      p.append(name,b);view.append(p);b.textContent="...";return b;
    }
    async function send(path,label){
      var old=path.indexOf("10/")===0,start=Date.now(),o=line(label);
      var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort();},11500);
      var opts={method:old?"POST":"GET",signal:ctl.signal,credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",
        cache:"no-store",mode:"same-origin",headers:old?{"X-NX10-Check":"empty","Content-Type":"application/json"}:{"X-NX11":"empty"}};
      if(old)opts.body="{}";
      var code;
      try{
        var res=await fetch("/nx"+path,opts);
        var raw=await res.text();
        var a=raw.match(/NX10 (ACK|EXPIRED|NO STORE|CHANGED|LIMIT)\b/);
        if(path==="10/wait" && a && /session\.response\.done/.test(raw))code="SSE "+a[1];
        else if(res.status===401 && /missing bearer|missing authentication|provide an api key/i.test(raw))code="RAW AUTH";
        else if(res.status===200 && /^NX1[01] [A-Z0-9 -]{1,26}$/.test(raw))code=raw.slice(5);
        else code="RAW "+res.status;
      }catch(_){code=ctl.signal.aborted?"TIME":"WEB ERR";}
      clearTimeout(tm);
      o.textContent=code+" "+((Date.now()-start)/1000).toFixed(2)+"s";
      return code;
    }
    function ok(v){return v==="RAW AUTH" || v==="PAIRED AUTH";}
    run.onclick=async function(){
      run.disabled=true;view.textContent="";
      try{
        await send("11/origin","Reply control");
        await send("10/net","Cross-group");
        if(await send("10/arm","Arm 10")!=="READY" || await send("11/read","Read 11")!=="READY")return;
        var current=send("10/wait","Wait 10");
        await new Promise(function(resolve){setTimeout(resolve,200);});
        var raw=send("11/plain","No script");
        var check=send("11/read","Read 11");
        var link=await check==="PENDING" && ok(await send("10/net","Empty POST")) && await send("11/ack","Answer 11")==="OK";
        var result=await current;
        await raw;
        if(link && result==="SSE ACK")return;
        if(link)await send("11/end","Next request");
        if(await send("10/arm","Reset")!=="READY" || await send("11/fresh","Create job")!=="QUEUED")return;
        if(ok(await send("10/net","New POST")) && await send("10/ack","Save 10")==="OK")await send("11/end","Read once");
      }finally{await send("10/clear","Cleanup");run.disabled=false;}
    };
  }
  return local('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NX11</title><style>body{font:13px -apple-system,system-ui;margin:14px;background:#102434;color:white}h1{font-size:18px}p{display:flex;justify-content:space-between;margin:7px 0}b{color:#9bedd5;text-align:right}button{background:#9bedd5;color:#102434;border:0;border-radius:8px;font-size:15px;width:100%;padding:10px 0;margin:5px 0}button:disabled{opacity:.4}</style><h1>NX11 / Script timing</h1><button id="run">Run once</button><section id="view"></section><script>('+board.toString()+')();<\/script>',true);
})();
