<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

function digitalProductFields(): array
{
    return [
        'title' => 'Guide d’entraînement',
        'type' => 'digital',
        'price' => 120,
        'manage_stock' => true,
        'stock_quantity' => 99,
        'is_active' => true,
        'category_ids' => [Category::factory()->create()->id],
    ];
}

test('a published digital product requires a supported private file', function () {
    Storage::fake('digital');
    Storage::fake('public');
    $this->actingAs(User::factory()->admin()->create());
    $fields = digitalProductFields();

    $this->post(route('admin.products.store'), [...$fields, 'images' => [UploadedFile::fake()->image('cover.jpg')]])
        ->assertSessionHasErrors('digital_file');
    $this->post(route('admin.products.store'), [
        ...$fields,
        'images' => [UploadedFile::fake()->image('cover.jpg')],
        'digital_file' => UploadedFile::fake()->create('guide.txt', 2, 'text/plain'),
    ])->assertSessionHasErrors('digital_file');
});

test('digital files are private, survive ordinary edits, and are versioned on replacement', function () {
    Storage::fake('digital');
    Storage::fake('public');
    $this->actingAs(User::factory()->admin()->create());
    $fields = digitalProductFields();
    $this->post(route('admin.products.store'), [
        ...$fields,
        'images' => [UploadedFile::fake()->image('cover.jpg')],
        'digital_file' => UploadedFile::fake()->create('guide.pdf', 2, 'application/pdf'),
    ])->assertSessionHasNoErrors();

    $product = Product::firstOrFail();
    $original = $product->digitalDeliverable;
    expect($product->manage_stock)->toBeFalse()->and($product->stock_quantity)->toBeNull();
    Storage::disk('digital')->assertExists($original->path);
    Storage::disk('public')->assertMissing($original->path);

    $url = route('admin.products.update', $product);
    $this->put($url, $fields)->assertSessionHasNoErrors();
    expect($product->fresh()->digitalDeliverable->id)->toBe($original->id);
    $this->put($url, [
        ...$fields,
        'digital_file' => UploadedFile::fake()->create('guide-v2.pdf', 2, 'application/pdf'),
    ])->assertSessionHasNoErrors();
    expect($product->fresh()->digitalDeliverable->original_name)->toBe('guide-v2.pdf');
    Storage::disk('digital')->assertExists($original->path);

    $this->get(route('admin.products.edit', $product))->assertInertia(fn (Assert $page) => $page
        ->where('digitalFile.original_name', 'guide-v2.pdf')
        ->missing('digitalFile.path')
    );
});
