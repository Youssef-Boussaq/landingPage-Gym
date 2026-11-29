<?php

namespace App\Http\Controllers;

use App\Models\HeroSetting;
use App\Models\LandingSectionSetting;
use App\Models\LandingService;
use App\Models\LandingProgram;
use App\Models\LandingReview;
use App\Models\LandingTransformation;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public const CACHE_KEY = 'landing.home_payload';

    public function index(): Response
    {
        $payload = Cache::remember(self::CACHE_KEY, now()->addHours(6), function () {
            $heroSetting    = HeroSetting::query()->firstOrCreate(['id' => 1]);
            $publishedHero  = $heroSetting->getEffectivePublishedConfig();
            $heroConfig     = HeroSetting::formatForFrontend($publishedHero);

            $aboutSetting = LandingSectionSetting::forSection('about');
            $aboutConfig  = $aboutSetting->getEffectivePublishedConfig();
            $aboutConfig['coach_image_url'] = LandingSectionSetting::resolveImageUrl(
                $aboutConfig['coach_image'] ?? null, 'images/3.webp'
            );
            $aboutConfig['cert_image_url'] = LandingSectionSetting::resolveImageUrl(
                $aboutConfig['cert_image'] ?? null, 'images/4.webp'
            );

            $servicesSetting = LandingSectionSetting::forSection('services');
            $servicesConfig  = $servicesSetting->getEffectivePublishedConfig();
            $services        = LandingService::enabled()->ordered()->get()->map->toFrontend()->values()->all();

            $programsSetting = LandingSectionSetting::forSection('programs');
            $programsConfig  = $programsSetting->getEffectivePublishedConfig();
            $programs        = LandingProgram::enabled()->ordered()->get()->map->toFrontend()->values()->all();

            $reviewsSetting = LandingSectionSetting::forSection('reviews');
            $reviewsConfig  = $reviewsSetting->getEffectivePublishedConfig();
            $reviews        = LandingReview::enabled()->ordered()->get()->map->toFrontend()->values()->all();

            $transformationsSetting = LandingSectionSetting::forSection('transformations');
            $transformationsConfig  = $transformationsSetting->getEffectivePublishedConfig();
            $transformations        = LandingTransformation::enabled()->ordered()->get()->map->toFrontend()->values()->all();

            return [
                'heroConfig'             => $heroConfig,
                'aboutConfig'            => $aboutConfig,
                'services'               => $services,
                'servicesConfig'         => $servicesConfig,
                'programs'               => $programs,
                'programsConfig'         => $programsConfig,
                'reviews'                => $reviews,
                'reviewsConfig'          => $reviewsConfig,
                'transformations'        => $transformations,
                'transformationsConfig'  => $transformationsConfig,
            ];
        });

        return Inertia::render('Welcome', [
            'canLogin'       => Route::has('login'),
            'canRegister'    => Route::has('register'),
            'laravelVersion' => app()->version(),
            'phpVersion'     => PHP_VERSION,
            ...$payload,
        ]);
    }
}
