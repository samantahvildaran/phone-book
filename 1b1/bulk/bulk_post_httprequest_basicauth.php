<?php
require_once 'HTTP/Request2.php';
$request = new HTTP_Request2();
$request->setUrl('//api/message/bulk');
$request->setMethod(HTTP_Request2::METHOD_POST);
$request->setConfig(array(
  'follow_redirects' => TRUE
));
$request->setHeader(array(
  'Content-Type' => 'application/json',
  'Authorization' => 'Basic dXNlcjpwYXNz'
));
$request->setBody('{\n  "sourceAddress": "9890001234",\n  "destinationAddress": [\n    "989123456789",\n    "989123456789"\n  ],\n  "messageText": "تست"\n}');
try {
  $response = $request->send();
  if ($response->getStatus() == 200) {
    echo $response->getBody();
  }
  else {
    echo 'Unexpected HTTP status: ' . $response->getStatus() . ' ' .
    $response->getReasonPhrase();
  }
}
catch(HTTP_Request2_Exception $e) {
  echo 'Error: ' . $e->getMessage();
}