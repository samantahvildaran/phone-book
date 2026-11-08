<?php

namespace App\Models;

final class CustomerPhone
{
    public static function forStorage(mixed $value): mixed
    {
        if (!is_string($value)) {
            return $value;
        }

        $digits = strtr($value, [
            '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4',
            '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
            '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
            '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
        ]);
        $digits = preg_replace('/[\s\-()]+/u', '', $digits) ?? $digits;
        $digits = ltrim($digits, '+');

        return $digits === '' || str_starts_with($digits, '9') ? $digits : '9' . $digits;
    }

    public static function variants(string $number): array
    {
        if ($number === '') {
            return [];
        }

        $variants = [$number, self::forStorage($number)];
        $local = str_starts_with($number, '90') ? substr($number, 1) : $number;

        if (preg_match('/^9{1,2}[0-9]{9}$/D', $local)) {
            $local = '0' . substr($local, -10);
        }

        if (preg_match('/^0[0-9]{10}$/D', $local)) {
            array_push($variants, $local, '9' . $local, '98' . substr($local, 1), '+98' . substr($local, 1), '0098' . substr($local, 1));
            if (str_starts_with($local, '09')) {
                $variants[] = substr($local, 1);
            }
        }

        return array_values(array_unique($variants));
    }
}
