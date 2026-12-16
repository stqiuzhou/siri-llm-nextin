// NX-03 | fixed-destination, unauthenticated transport checks for Nextin.
// No persistent storage, API keys, user input, upstream body forwarding or logging.
(() => {
  'use strict';
  const base = 'https://oauth2-open.qianwen.com/nx03';
  const upstream = 'https://api.openai.com/v1/chat/completions';
  const local = 'http://127.0.0.1:7890';
  const variants = {
    D: {},
    P: {proxy: local},
    O: {proxy: {type:'http', host:'127.0.0.1', port:7890}},
    S: {proxy: 'socks5://127.0.0.1:7890'},
    V: {proxyURL:local, proxyUrl:local, 'proxy-url':local},
    R: {useProxy:true, policy:'PROXY'},
    F: {}
  };
  let closed = false;
  const done = result => { if (!closed) { closed = true; $done(result); } };
  function reply(body, type='text/plain', status=200) {
    done({response:{status, headers:{
      'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    }, body}});
  }
  function classify(status,body) {
    const code = Number(status);
    if (code===401 && /missing bearer|didn.t provide an api key|no api key provided|missing authentication|you must provide an api key/i.test(String(body))) return 'AUTH401';
    return code>=100 && code<600 ? 'HTTP'+code : 'UNKNOWN';
  }
  function test(id) {
    const request = {url:upstream, method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:'{}', timeout:6, 'auto-redirect':false, ...variants[id]};
    const cb = (error,res,data) => {
      if (res && (res.status||res.statusCode)) return reply(classify(res.status||res.statusCode,data||res.body));
      reply(/time.?out|timed out|超时/i.test(String(error))?'TIME':'ERR');
    };
    try {
      if (id==='F') {
        if (typeof $task==='undefined'||typeof $task.fetch!=='function') return reply('NA');
        return $task.fetch({url:upstream,method:'POST',headers:request.headers,body:'{}',opts:{redirection:false}}).then(r=>cb(null,r,r.body),err=>cb(err));
      }
      if (typeof $httpClient==='undefined'||typeof $httpClient.post!=='function') return reply('NA');
      $httpClient.post(request,cb);
    } catch (_) { reply('ERR'); }
  }
  function page() {
    const tests = {N:'脚本改写地址',H:'原生 HEADER 转发',D:'脚本默认出口',P:'HTTP 代理',S:'SOCKS5 代理',O:'代理对象',V:'代理 URL',R:'策略开关',F:'另一路请求接口'};
    const byId = id => document.getElementById(id);
    const results={};
    async function run(id) {
      const out=byId(id), ctrl=new AbortController();
      const timer=setTimeout(()=>ctrl.abort(),9500);
      out.textContent='检测中';
      const path = id==='H' ? 'header/'+Date.now() : id==='N' ? 'native' : 'probe/'+id;
      let result;
      try {
        const r=await fetch('/nx03/'+path,{method:'POST',body:'{}',cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json','X-NX03':'check'},signal:ctrl.signal});
        const body=await r.text();
        if (/^(?:AUTH401|HTTP[1-5]\d\d|UNKNOWN|TIME|ERR|NA|HOOK-(?:AUTH401|HTTP[1-5]\d\d|UNKNOWN))$/.test(body)) result=body;
        else if(r.status===401 && /missing bearer|didn.t provide an api key|no api key provided|missing authentication|you must provide an api key/i.test(body)) result='AUTH401';
        else result='OTHER'+r.status;
      } catch (_) { result=ctrl.signal.aborted?'TIME':'ERR'; }
      clearTimeout(timer);
      results[id]=result; out.textContent=result; out.className=result.endsWith('AUTH401')?'ok':'';
    }
    for (const id of Object.keys(tests)) {
      const row=document.createElement('div'), label=document.createElement('span'), out=document.createElement('b');
      label.textContent=id+' · '+tests[id]; out.id=id; out.textContent='等待';
      row.append(label,out);byId('rows').append(row);
    }
    async function group(ids) {for(const id of ids) await run(id);}
    Promise.all([group('NHP'),group('DFO'),group('SVR')]).then(()=>{
      const list=Object.keys(tests).filter(id=>results[id].endsWith('AUTH401'));
      byId('summary').textContent=list.length?'收到鉴权响应 · '+list.join(' / '):'未识别到 OpenAI 鉴权响应';
      byId('code').textContent='NX03 '+Object.keys(tests).map(id=>id+'='+results[id]).join(' ');
    });
  }
  const req = globalThis.$request || {};
  const res = globalThis.$response;
  const url=String(req.url||'');
  if (res && (res.status || res.statusCode || typeof res.body==='string')) {
    // Response rule is restricted to synthetic paths in the module.
    if (url!==upstream && !/^https:\/\/oauth2-open\.qianwen\.com\/nx03\/(?:native|header\/\d{13})$/.test(url)) return done({});
    return done({body:'HOOK-'+classify(res.status||res.statusCode,res.body)});
  }
  if (url===base && req.method==='GET') {
    return reply('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NX-03</title>'+
      '<style>body{background:#111a25;color:#f2f6fa;font:15px system-ui;margin:25px auto;padding:0 18px;max-width:480px}h1{font-size:23px}p{color:#abc3d8;line-height:1.55}#rows div{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #334557}b{font:600 14px monospace;color:#ffcd80}.ok,#summary{color:#6be7cd}#code{user-select:all;font:13px/1.5 monospace;overflow-wrap:anywhere}</style>'+
      '<h1>NX-03 · 请求出口</h1><p id="summary">正在检测，请保持本页打开…</p><section id="rows"></section><p>只发送空 JSON，不使用密钥。AUTH401 表示收到鉴权提示，HOOK 表示响应脚本也已运行。</p><p id="code"></p><script>('+page.toString()+')();</script></html>','text/html');
  }
  const marker = Object.keys(req.headers||{}).find(k=>k.toLowerCase()==='x-nx03');
  if(req.method!=='POST'||!marker||req.headers[marker]!=='check') return reply('INVALID','text/plain',400);
  if(url===base+'/native') return done({url:upstream,method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:'{}'});
  const match=/^https:\/\/oauth2-open\.qianwen\.com\/nx03\/probe\/([DPOSVRF])$/.exec(url);
  if(match) return test(match[1]);
  reply('INVALID','text/plain',400);
})();
