<?php

$curl = curl_init();

curl_setopt_array($curl, array(
  CURLOPT_URL => '//api/message/send',
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_ENCODING => '',
  CURLOPT_MAXREDIRS => 10,
  CURLOPT_TIMEOUT => 0,
  CURLOPT_FOLLOWLOCATION => true,
  CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
  CURLOPT_CUSTOMREQUEST => 'POST',
  CURLOPT_POSTFIELDS =>'[
  {
    "sourceAddress": "9890001234",
    "destinationAddress": "989123456789",
    "messageText": "تست"
  },
  {
    "sourceAddress": "9890001234",
    "destinationAddress": "989123456789",
    "messageText": "تست"
  }
]',
  CURLOPT_HTTPHEADER => array(
    'Content-Type: application/json',
    'Authorization: Basic dXNlcjpwYXNz'
  ),
));

$response = curl_exec($curl);

curl_close($curl);
echo $response;
