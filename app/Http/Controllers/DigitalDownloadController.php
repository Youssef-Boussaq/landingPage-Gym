<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DigitalDownloadController extends Controller
{
    public function __invoke(Request $request, Order $order, OrderItem $item): StreamedResponse
    {
        if ($request->hasAny(['signature', 'expires'])) {
            abort_unless($request->hasValidRelativeSignature(), 403);
        }
        Gate::authorize('download', $order);
        abort_unless($order->allowsDigitalDownloads(), 403);
        abort_unless($item->isDigital() && $item->digitalDeliverable, 404);

        $file = $item->digitalDeliverable;
        $disk = Storage::disk('digital');
        abort_unless($disk->exists($file->path), 404);

        $response = $disk->download($file->path, $file->original_name, [
            'Content-Type' => 'application/octet-stream',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);

        return $response;
    }
}
