<?php

use App\Models\Order;
use App\Models\User;

test('order export streams the selected calendar period with UTF-8 headers and safe cells', function (string $period, array $expected) {
    $this->travelTo(now()->setDate(2026, 11, 29)->setTime(12, 0));
    foreach ([0, 6, 7, 14, 15, 29, 30] as $days) {
        Order::factory()->create([
            'order_number' => "CSV-$days",
            'customer_name' => '=Client',
            'created_at' => now()->startOfDay()->subDays($days),
        ]);
    }

    $response = $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.orders.export', ['period' => $period]))
        ->assertOk()
        ->assertDownload($period === 'all' ? 'fit-youness-export-complet.csv' : "fit-youness-export-$period-jours.csv");

    $csv = $response->streamedContent();
    expect($csv)->toStartWith("\xEF\xBB\xBF")->toContain('Référence', "'=Client");
    preg_match_all('/\bCSV-(\d+)\b/', $csv, $references);
    expect(array_map('intval', $references[1]))->toEqualCanonicalizing($expected);
})->with([
    ['7', [0, 6]],
    ['15', [0, 6, 7, 14]],
    ['30', [0, 6, 7, 14, 15, 29]],
    ['all', [0, 6, 7, 14, 15, 29, 30]],
]);

test('order export rejects invalid periods and protects the dataset', function () {
    $url = route('admin.orders.export', ['period' => 'invalid']);

    $this->get($url)->assertRedirect(route('login'));
    $this->actingAs(User::factory()->create(['role' => 'customer']))->get($url)->assertForbidden();
    $this->actingAs(User::factory()->admin()->create())->getJson($url)->assertUnprocessable()
        ->assertJsonValidationErrors('period');
});
