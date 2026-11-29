<?php

use App\Support\Weight;

it('converts kilograms to exact hundredths', function (string|int|float $kilograms, int $hundredths) {
    expect(Weight::toHundredths($kilograms))->toBe($hundredths);
})->with([
    'decimal string' => ['60.00', 6000],
    'half kilo' => ['63.50', 6350],
    'integer' => [91, 9100],
    'float that is not exact in binary' => [0.1 + 0.2, 30],
    'smallest step' => ['55.01', 5501],
]);

it('formats weights the French way without useless decimals', function (string|int|float $kilograms, string $formatted) {
    expect(Weight::format($kilograms))->toBe($formatted);
})->with([
    'round weight' => ['60.00', '60'],
    'one decimal' => ['63.50', '63,5'],
    'two decimals' => ['55.25', '55,25'],
    'integer' => [91, '91'],
]);
