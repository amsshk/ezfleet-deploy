<script setup>
import AppLayout from '../Layouts/AppLayout.vue'

const vehicles = [
  { id: 1, plate: 'ABC-123', model: 'Toyota Hilux', status: 'Active', mileage: 128000 },
  { id: 2, plate: 'XYZ-987', model: 'Nissan Patrol', status: 'In Service', mileage: 94000 },
  { id: 3, plate: 'GHI-456', model: 'Ford Transit', status: 'Active', mileage: 201000 },
]
</script>

<template>
  <AppLayout>
    <template #header>
      <h1 class="text-xl font-semibold">Vehicles</h1>
    </template>

    <div class="bg-white shadow rounded p-6">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b">
            <th class="py-3">Plate</th>
            <th class="py-3">Model</th>
            <th class="py-3">Status</th>
            <th class="py-3">Mileage</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="v in vehicles" :key="v.id" class="border-b hover:bg-gray-50">
            <td class="py-3">{{ v.plate }}</td>
            <td class="py-3">{{ v.model }}</td>
            <td class="py-3">{{ v.status }}</td>
            <td class="py-3">{{ v.mileage.toLocaleString() }} km</td>
          </tr>
        </tbody>
      </table>
    </div>
  </AppLayout>
</template>