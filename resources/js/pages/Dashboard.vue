<script setup>
import AppLayout from '../Layouts/AppLayout.vue'

defineProps({
    stats: Object
})
</script>

<template>
  <AppLayout>
    <template #header>
      <h1 class="text-xl font-semibold">Dashboard</h1>
    </template>

    <div class="grid grid-cols-4 gap-6">
      <div class="p-6 bg-white shadow rounded">
        <h2 class="text-gray-500 text-sm">Vehicles</h2>
        <p class="text-3xl font-bold">{{ stats.vehicles }}</p>
      </div>

      <div class="p-6 bg-white shadow rounded">
        <h2 class="text-gray-500 text-sm">Drivers</h2>
        <p class="text-3xl font-bold">{{ stats.drivers }}</p>
      </div>

      <div class="p-6 bg-white shadow rounded">
        <h2 class="text-gray-500 text-sm">Active Trips</h2>
        <p class="text-3xl font-bold">{{ stats.active_trips }}</p>
      </div>

      <div class="p-6 bg-white shadow rounded">
        <h2 class="text-gray-500 text-sm">Alerts</h2>
        <p class="text-3xl font-bold">{{ stats.alerts }}</p>
      </div>
    </div>
  </AppLayout>
</template>