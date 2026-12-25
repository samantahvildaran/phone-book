<?php

namespace App\Support;

final class CatalogSearch
{
    private const MAP = [
        'ي' => 'ی', 'ى' => 'ی', 'ك' => 'ک',
        '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4',
        '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
        '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
        '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
    ];

    public static function normalize(string $value): string
    {
        return trim(strtr($value, self::MAP));
    }

    // Only call with trusted, hard-coded column names, never request input.
    public static function column(string $column): string
    {
        foreach (self::MAP as $from => $to) {
            $column = "REPLACE($column, '$from', '$to')";
        }
        return $column;
    }

    public static function pattern(string $value): string
    {
        return '%' . strtr($value, ['!' => '!!', '%' => '!%', '_' => '!_']) . '%';
    }
}
