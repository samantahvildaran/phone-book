<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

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
        'host' => env('ASTERISK_HOST', '46.100.250.193'),
        'ami_port' => (int) env('ASTERISK_AMI_PORT', 5038),
        'ami_username' => env('ASTERISK_AMI_USERNAME'),
        'ami_secret' => env('ASTERISK_AMI_SECRET'),
        'incoming_extension' => env('ASTERISK_INCOMING_EXTENSION', '300'),
        'incoming_channel_prefix' => env('ASTERISK_INCOMING_CHANNEL_PREFIX', 'SIP/gs2'),
        'outbound_mode' => env('ASTERISK_OUTBOUND_MODE', 'ami'),
        'context' => env('ASTERISK_CONTEXT', 'from-internal'),
        'channel_template' => env('ASTERISK_CHANNEL_TEMPLATE', 'Local/{ext}@from-internal'),
        'originate_timeout' => (int) env('ASTERISK_ORIGINATE_TIMEOUT', 30),
        'call_url' => env('ASTERISK_CALL_URL', ''),
        'verify_tls' => (bool) env('ASTERISK_VERIFY_TLS', false),
        'timeout' => (int) env('ASTERISK_TIMEOUT', 4),
    ],

    'sms' => [
        'enabled' => (bool) env('SMS_ENABLED', false),
    ],

];
