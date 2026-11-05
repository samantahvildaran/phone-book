<?php

return [

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'asterisk' => [
        'host' => env('ASTERISK_HOST', '127.0.0.1'),
        'ami_port' => (int) env('ASTERISK_AMI_PORT', 5038),
        'ami_username' => env('ASTERISK_AMI_USERNAME'),
        'ami_secret' => env('ASTERISK_AMI_SECRET'),
        'incoming_extension' => env('ASTERISK_INCOMING_EXTENSION', ''),
        'incoming_channel_prefix' => env('ASTERISK_INCOMING_CHANNEL_PREFIX', 'SIP/GS'),
        'outbound_mode' => env('ASTERISK_OUTBOUND_MODE', 'ami'),
        'context' => env('ASTERISK_CONTEXT', 'from-internal'),
        'channel_template' => env('ASTERISK_CHANNEL_TEMPLATE', 'SIP/{ext}'),
        'trunk' => env('ASTERISK_TRUNK', 'SIP/GS1'),
        'originate_timeout' => (int) env('ASTERISK_ORIGINATE_TIMEOUT', 30),
        'outbound_prefix' => env('ASTERISK_OUTBOUND_PREFIX', '9'),
        'call_url' => env('ASTERISK_CALL_URL', ''),
        'verify_tls' => (bool) env('ASTERISK_VERIFY_TLS', false),
        'timeout' => (int) env('ASTERISK_TIMEOUT', 4),
    ],

    'sms' => [
        'enabled' => (bool) env('SMS_ENABLED', false),
        'base_url' => rtrim(env('SMS_API_BASE_URL', ''), '/'),
        'token' => env('SMS_API_TOKEN'),
        'source_address' => env('SMS_SOURCE_ADDRESS'),
        'timeout' => (int) env('SMS_API_TIMEOUT', 15),
    ],

];
