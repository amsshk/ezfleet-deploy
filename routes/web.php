<?php

use Illuminate\Support\Facades\Route;

// Block the welcome page and any web routes
Route::get('/', function () {
    return response()->json(['message' => 'API is running']);
});

// If you want the API to catch-all
Route::fallback(function () {
    return response()->json(['message' => 'Not Found'], 404);
});
