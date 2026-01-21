<script setup>
import { Link } from '@inertiajs/vue3'
</script>

<template>
  <div class="flex h-screen bg-gray-100">

    <!-- Sidebar -->
    <aside class="w-64 bg-white shadow-md">
      <div class="p-6 text-xl font-bold border-b">EzFleet</div>

      <nav class="mt-4 space-y-1">
        <Link href="/dashboard" class="block px-6 py-3 hover:bg-gray-100">Dashboard</Link>
        <Link href="/vehicles" class="block px-6 py-3 hover:bg-gray-100">Vehicles</Link>
        <Link href="/drivers" class="block px-6 py-3 hover:bg-gray-100">Drivers</Link>
        <Link href="/trips" class="block px-6 py-3 hover:bg-gray-100">Trips</Link>
        <Link href="/alerts" class="block px-6 py-3 hover:bg-gray-100">Alerts</Link>
      </nav>
    </aside>

    <!-- Main content -->
    <div class="flex-1 flex flex-col">

      <!-- Top bar -->
      <header class="h-16 bg-white shadow flex items-center px-6">
        <slot name="header" />
      </header>

      <!-- Page content -->
      <main class="p-6">
        <slot />
      </main>

    </div>

  </div>
</template>