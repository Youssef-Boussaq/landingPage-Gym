<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StorePromotionRequest;
use App\Http\Requests\Admin\UpdateStorePromotionRequest;
use App\Models\StorePromotion;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class StorePromotionController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', 'in:active,inactive'],
        ]);

        $promotions = StorePromotion::query()
            ->when($filters['search'] ?? null, fn ($query, $search) => $query->where('title', 'like', "%{$search}%"))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('is_active', $status === 'active'))
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/StorePromotions/Index', [
            'promotions' => $promotions,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/StorePromotions/Create');
    }


    public function store(StorePromotionRequest $request): RedirectResponse
    {
        $data = $request->validated();

        if ($request->hasFile('image')) {
            $data['image'] = $request
                ->file('image')
                ->store('store-promotions', 'public');
        }

        StorePromotion::create($data);

        return redirect()
            ->route('admin.store-promotions.index')
            ->with('success', 'Promotion créée avec succès.');
    }

    public function edit(StorePromotion $storePromotion): Response
    {
        return Inertia::render('Admin/StorePromotions/Edit', [
            'promotion' => $storePromotion,
        ]);
    }

    public function update(
        UpdateStorePromotionRequest $request,
        StorePromotion $storePromotion
    ): RedirectResponse {
        $data = $request->validated();

        if ($request->hasFile('image')) {
            if ($storePromotion->image) {
                Storage::disk('public')->delete($storePromotion->image);
            }

            $data['image'] = $request
                ->file('image')
                ->store('store-promotions', 'public');
        }

        $storePromotion->update($data);

        return redirect()
            ->route('admin.store-promotions.index')
            ->with('success', 'Promotion mise à jour avec succès.');
    }

    public function destroy(StorePromotion $storePromotion): RedirectResponse
    {
        if ($storePromotion->image) {
            Storage::disk('public')->delete($storePromotion->image);
        }

        $storePromotion->delete();

        return redirect()
            ->route('admin.store-promotions.index')
            ->with('success', 'Promotion supprimée avec succès.');
    }
}
