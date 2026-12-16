// Nextin NX5: only fixed synthetic requests. No account or storage access.
(function () {
  var base = "https://oauth2-open.qianwen.com/nx5";
  var path = String($request.url || "").split("?")[0];
  var dest = "https://api.openai.com/v1/chat/completions";
  function answer(body,html) {
    $done({response:{status:200,headers:{
      "Cache-Control":"no-store",
      "Content-Type":html?"text/html; charset=utf-8":"text/plain; charset=utf-8",
      "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      "Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"
    },body:body}});
  }
  function client() {
    var ids="LCRHNB".split(""), result={};
    var board=document.getElementById("board"), info=document.getElementById("status");
    function show(){
      board.textContent=ids.map(function(id){return id+"  "+(result[id]||"...");}).join("\n");
    }
    async function check(id){
      var ctl=new AbortController(), timer=setTimeout(function(){ctl.abort();},10500);
      try{
        var r=await fetch("/nx5/"+id.toLowerCase(),{method:"POST",body:"{}",cache:"no-store",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json","X-NX5":"empty"},signal:ctl.signal});
        var text=await r.text();
        var tag="HTTP"+r.status;
        if(/^N5-(?:LOCAL|STOP|ERR|OUT-(?:POST|GET|NA)-(?:MISSING|DUMMY|OTHER)[0-9]{1,3})$/.test(text)) tag=text;
        else if(/^NX-02 OK/.test(text))tag="NX02-OK";
        else if(/missing bearer|missing authentication|didn.t provide an api key/i.test(text))tag="RAW-MISSING"+r.status;
        else if(/invalid_api_key|incorrect api key/i.test(text))tag="RAW-DUMMY"+r.status;
        result[id]=tag;
      }catch(_){result[id]=ctl.signal.aborted?"TIME":"ERR";}
      clearTimeout(timer);
      show();
    }
    show();
    (async function(){
      for(var i=0;i<ids.length;i+=2)await Promise.all([check(ids[i]),check(ids[i+1])]);
      info.textContent="DONE";
    }());
  }
  if(path===base){
    answer('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NX-05</title><style>body{background:#102336;color:#f2f8ff;font:17px system-ui;margin:28px auto;padding:0 20px;max-width:450px}h2{font-size:24px}pre{font:600 16px/2 monospace;color:#a0f1d6;white-space:pre-wrap;user-select:all}small{color:#bacbd6}#status{color:#a0f1d6}</style><h2>NX-05 &middot; &#36716;&#21457;&#26816;&#27979;</h2><pre id="board">PAGE OK</pre><p id="status">&#26816;&#27979;&#20013;...</p><small>&#19981;&#35835;&#21462; API Key</small><script>('+client.toString()+')();<\/script>',true);
    return;
  }
  var h=$request.headers||{},mark=false,unsafe=false;
  for(var key in h){
    if(/^x-nx5$/i.test(key)&&h[key]==="empty")mark=true;
    if(/^(cookie|authorization|proxy-authorization|x-siri-token)$/i.test(key)&&h[key])unsafe=true;
    if(/^sec-fetch-site$/i.test(key)&&h[key]!=="same-origin")unsafe=true;
  }
  if($request.method!=="POST"||!mark||unsafe){answer("N5-STOP");return;}
  if(path===base+"/l"){answer("N5-LOCAL");return;}
  if(path!==base+"/n"&&path!==base+"/b"&&path!==dest){answer("N5-STOP");return;}
  // The literal below is deliberately invalid. Only classify errors; never display upstream data.
  var change={headers:{"Content-Type":"application/json","Accept":"application/json","Authorization":"Bearer nx5-placeholder"},body:"{}"};
  if(path===base+"/n")change.url=dest;
  $done(change);
}());
