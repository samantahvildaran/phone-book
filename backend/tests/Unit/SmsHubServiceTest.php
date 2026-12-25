<?php

namespace Tests\Unit;

use App\Models\SmsSetting;
use App\Services\SmsHubException;
use App\Services\SmsHubService;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SmsHubServiceTest extends TestCase
{
    private function settings(): SmsSetting
    {
        $setting = new SmsSetting();
        $setting->forceFill([
            'sms_enabled' => true, 'api_base_url' => SmsHubService::DEFAULT_BASE_URL,
            'api_username' => 'test-account', 'api_password' => 'test-password',
            'source_address' => '9810006145617244', 'api_timeout' => 15,
        ]);
        return $setting;
    }

    public function test_sends_1b1_json_payload_and_tracks_message_id(): void
    {
        Http::fake(['smsapi.1b1.ir/*' => Http::response(['messageId' => '624ed1bbcd0efb1ef148e0a1'], 200)]);
        $id = app(SmsHubService::class)->send($this->settings(), 'manual', '09123456789', 'تست');
        $this->assertSame('624ed1bbcd0efb1ef148e0a1', $id);
        Http::assertSent(function ($request) {
            return $request->url() === 'https://smsapi.1b1.ir/api/message/send'
                && $request->header('Authorization')[0] === 'Basic ' . base64_encode('test-account:test-password')
                && $request->data()[0]['sourceAddress'] === '9810006145617244'
                && $request->data()[0]['destinationAddress'] === '989123456789'
                && $request->data()[0]['messageText'] === "تست\nلغو11";
        });
    }

    public function test_direct_send_prefers_public_source_address(): void
    {
        Http::fake(['smsapi.1b1.ir/*' => Http::response(['messageId' => '624ed1bbcd0efb1ef148e0a2'], 200)]);
        $settings = $this->settings();
        $settings->source_address = '9810000000';
        $settings->public_source_address = '9810003115';

        app(SmsHubService::class)->send($settings, 'manual', '09123456789', 'تست');

        Http::assertSent(function ($request) {
            return $request->url() === 'https://smsapi.1b1.ir/api/message/send'
                && $request->data()[0]['sourceAddress'] === '9810003115';
        });
    }

    public function test_sends_pattern_parameters_in_configured_order(): void
    {
        Http::fake([
            'smsapi.1b1.ir/connect/token' => Http::response(['access_token' => 'test-token', 'token_type' => 'Bearer'], 200),
            'smsapi.1b1.ir/api/patternMessage/send*' => Http::response(['data' => '624ed1bbcd0efb1ef148e0a3', 'succeeded' => true], 200),
        ]);
        $settings = $this->settings();
        $settings->sms_mode = 'pattern';
        $settings->after_call_pattern_code = '12345';
        $settings->after_call_pattern_variables = 'services,name,case_number';

        $id = app(SmsHubService::class)->send($settings, 'after_call', '09123456789', 'preview', [
            'name' => 'علی', 'services' => 'ویزیت', 'case_number' => '1000025',
        ]);

        $this->assertSame('624ed1bbcd0efb1ef148e0a3', $id);
        Http::assertSent(function ($request) {
            return $request->url() === 'https://smsapi.1b1.ir/api/patternMessage/send?returnLongId=true'
                && $request->header('Authorization')[0] === 'Bearer test-token'
                && $request->header('scope')[0] === 'ApiPatternAccess'
                && $request->data()['patternId'] === '12345'
                && $request->data()['destinations'] === ['989123456789']
                && $request->data()['parameters'] === ['ویزیت', 'علی', '1000025'];
        });
        Http::assertSent(function ($request) {
            return $request->url() === 'https://smsapi.1b1.ir/connect/token'
                && $request['scope'] === 'ApiPatternAccess';
        });
    }

    public function test_manual_pattern_sends_message_as_the_single_zero_parameter(): void
    {
        Http::fake([
            'smsapi.1b1.ir/connect/token' => Http::response(['access_token' => 'test-token'], 200),
            'smsapi.1b1.ir/api/patternMessage/send*' => Http::response(['data' => '624ed1bbcd0efb1ef148e0a4', 'succeeded' => true], 200),
        ]);
        $settings = $this->settings();
        $settings->sms_mode = 'pattern';
        $settings->manual_pattern_code = '77777';
        $settings->manual_pattern_variables = 'message';

        $id = app(SmsHubService::class)->send($settings, 'manual', '09123456789', "سلام\nلغو11", [
            'message' => "سلام\nلغو11",
        ]);

        $this->assertSame('624ed1bbcd0efb1ef148e0a4', $id);
        Http::assertSent(function ($request) {
            return str_contains($request->url(), '/api/patternMessage/send')
                && $request->data()['patternId'] === '77777'
                && $request->data()['parameters'] === ["سلام\nلغو11"];
        });
    }

    public function test_connection_reads_balance_from_user_info(): void
    {
        Http::fake(['smsapi.1b1.ir/*' => Http::response(['balance' => 42], 200)]);
        $this->assertSame('42', app(SmsHubService::class)->checkConnection($this->settings()));
    }

    public function test_reads_documented_data_array_response(): void
    {
        Http::fake(['smsapi.1b1.ir/*' => Http::response([
            'message' => 'Successfully done.', 'succeeded' => true, 'data' => ['624ed1bbcd0efb1ef148e0a5'], 'resultCode' => 100,
        ], 200)]);
        $this->assertSame('624ed1bbcd0efb1ef148e0a5', app(SmsHubService::class)->send($this->settings(), 'manual', '09123456789', 'تست'));
    }

    public function test_provider_http_error_throws(): void
    {
        Http::fake(['smsapi.1b1.ir/*' => Http::response(['error' => 'bad'], 401)]);
        $this->expectException(SmsHubException::class);
        app(SmsHubService::class)->send($this->settings(), 'manual', '09123456789', 'تست');
    }

    public function test_does_not_send_when_sms_disabled(): void
    {
        Http::fake();
        $setting = $this->settings();
        $setting->sms_enabled = false;
        $this->expectException(SmsHubException::class);
        try {
            app(SmsHubService::class)->send($setting, 'manual', '09123456789', 'سلام');
        } finally {
            Http::assertNothingSent();
        }
    }

    public function test_removes_legacy_outbound_prefix_before_sending(): void
    {
        $this->assertSame('09123456789', SmsHubService::normalizeMobile('909123456789'));
    }

    public function test_required_footer_is_added_once(): void
    {
        $this->assertSame("سلام\nلغو11", SmsHubService::withRequiredFooter('سلام'));
        $this->assertSame("سلام\nلغو11", SmsHubService::withRequiredFooter("سلام\nلغو11"));
    }
    public function test_normalizes_repeated_prefix_and_arabic_digits(): void
    {
        foreach (['9909123456789', '۹۹۰۹۱۲۳۴۵۶۷۸۹', '٩٠٩١٢٣٤٥٦٧٨٩', '+989123456789', '9989123456789'] as $number) {
            $this->assertSame('09123456789', SmsHubService::normalizeMobile($number));
        }
        $this->assertSame('02112345678', SmsHubService::normalizeMobile('902112345678'));
    }

    public function test_response_without_message_id_is_not_marked_as_sent(): void
    {
        Http::fake(['smsapi.1b1.ir/*' => Http::response(['succeeded' => true], 200)]);
        $this->expectException(SmsHubException::class);
        app(SmsHubService::class)->send($this->settings(), 'manual', '09123456789', 'تست');
    }
    public function test_negative_ids_are_rejected_even_when_api_succeeds(): void
    {
        foreach ([-12, '-1', 0, ['key' => '-12', 'value' => '3']] as $value) {
            Http::fake(['smsapi.1b1.ir/*' => Http::response(['succeeded' => true, 'resultCode' => 100, 'data' => [$value]], 200)]);
            try {
                app(SmsHubService::class)->sendDirect($this->settings(), '09123456789', 'test');
                $this->fail('Error accepted as ID');
            } catch (SmsHubException $e) {
                $this->assertSame((string) (is_array($value) ? $value['key'] : $value), $e->providerCode);
            }
        }
    }

    public function test_bulk_preserves_each_result_and_reads_key_not_value(): void
    {
        Http::fake(['smsapi.1b1.ir/*' => Http::response(['succeeded' => true, 'resultCode' => 100, 'data' => [['key' => '624ed1bbcd0efb1ef148e0a1', 'value' => '43211'], '-12']], 200)]);
        $this->assertSame(['624ed1bbcd0efb1ef148e0a1', '-12'], app(SmsHubService::class)->sendBulk($this->settings(), ['09123456789', '09123456788'], 'test'));
    }
}
