<?php

use Inertia\Inertia;
use Illuminate\Support\Facades\Route;

Route::get('/vehicles', fn() => Inertia::render('Vehicles'));
Route::get('/drivers', fn() => Inertia::render('Drivers'));
Route::get('/trips', fn() => Inertia::render('Trips'));
Route::get('/alerts', fn() => Inertia::render('Alerts'));
Route::get('/dashboard', function () {
    return Inertia::render('Dashboard', [
        'stats' => [
            'vehicles' => 12,
            'drivers' => 7,
            'active_trips' => 3,
            'alerts' => 1,
        ]
    ]);
});      