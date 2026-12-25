<?php

namespace App\Models;

final class CustomerPhone
{
    public static function digits(string $value): string
    {
        $value = strtr($value, [
            '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4',
            '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
            '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
            '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
        ]);
        return preg_replace('/[^0-9]/', '', $value) ?? '';
    }

    public static function local(string $value): string
    {
        $digits = self::digits($value);
        if (preg_match('/^9*(?:0098|98)([1-9][0-9]{9})$/D', $digits, $match)) {
            return '0' . $match[1];
        }
        if (preg_match('/^9*(0[1-9][0-9]{9})$/D', $digits, $match)) {
            return $match[1];
        }
        if (preg_match('/^9*(9[0-9]{9})$/D', $digits, $match)) {
            return '0' . $match[1];
        }
        return $digits;
    }

    public static function forStorage(mixed $value): mixed
    {
        if (!is_string($value)) {
            return $value;
        }
        if (preg_match('/[^0-9۰-۹٠-٩+\s()\-]/u', $value)) {
            return $value;
        }
        $digits = self::local($value);
        return $digits === '' || str_starts_with($digits, '9') ? $digits : '9' . $digits;
    }

    public static function variants(string $number): array
    {
        $digits = self::digits($number);
        if ($digits === '') {
            return [];
        }
        $local = self::local($digits);
        $variants = [$number, $digits, $local, self::forStorage($number)];
        if (preg_match('/^0[1-9][0-9]{9}$/D', $local)) {
            $national = substr($local, 1);
            $variants = array_merge($variants, ['+98' . $national, '98' . $national, '0098' . $national]);
            foreach (['9', '99', '999'] as $prefix) {
                foreach ([$local, '98' . $national, '0098' . $national] as $base) {
                    $variants[] = $prefix . $base;
                }
            }
            if (str_starts_with($local, '09')) {
                array_push($variants, $national, '9' . $national, '99' . $national);
            }
        }
        return array_values(array_unique($variants));
    }
}
