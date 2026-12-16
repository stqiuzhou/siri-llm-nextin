// Response Body test. Does not read the original body, headers, account or storage values.
$done({body:'NX-02 OK | store=' + typeof $persistentStore + ' | http=' + typeof $httpClient});
