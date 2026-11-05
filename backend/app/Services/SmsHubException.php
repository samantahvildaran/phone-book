<?php

namespace App\Services;

use RuntimeException;

class SmsHubException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly ?string $providerCode = null,
        public readonly ?int $httpStatus = null,
        public readonly ?string $providerMessage = null,
        public readonly int $clientStatus = 502,
    ) {
        parent::__construct($message);
    }

    public function details(): array
    {
        return [
            'provider' => '1b1',
            'provider_code' => $this->providerCode,
            'provider_message' => $this->providerMessage,
            'http_status' => $this->httpStatus,
        ];
    }
}
