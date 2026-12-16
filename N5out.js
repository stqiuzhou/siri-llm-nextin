// NX5 synthetic routes only. No raw response, request data or headers are echoed.
(function(){
  var r=$response||{}, body=String(r.body||"");
  var method=String($request.method||"").toUpperCase();
  var code=Number(r.status||r.statusCode||0);
  var type=/missing bearer|missing authentication|didn.t provide an api key/i.test(body)?"MISSING":
    /invalid_api_key|incorrect api key/i.test(body)?"DUMMY":"OTHER";
  $done({body:"N5-OUT-"+(/^(GET|POST)$/.test(method)?method:"NA")+"-"+type+(code>=100&&code<600?code:0)});
}());
