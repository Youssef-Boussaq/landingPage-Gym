<?php

test('AMEEX is unavailable when webhook authentication is unconfigured', function () {
    config(['services.ameex.webhook_secret' => null]);

    $this->postJson(route('webhooks.ameex'))->assertServiceUnavailable();
    $this->assertDatabaseCount('ameex_events', 0);
});

test('AMEEX requires authentication before handling an event', function () {
    config(['services.ameex.webhook_secret' => 'fixture-secret']);

    $this->postJson(route('webhooks.ameex'))->assertForbidden();
    $this->assertDatabaseCount('ameex_events', 0);
});
