<template>
  <apexchart type="bar" height="350" :options="salesChart" :series="series"></apexchart>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface Series {
  name: string
  data: number[]
}

const props = defineProps<{ series?: Series[]; labels?: string[] }>()

const salesChart = ref({
  chart: {
    type: 'bar',
    height: 350,
    toolbar: {
      show: false
    }
  },
  colors: ['#4F46E5'],
  plotOptions: {
    bar: {
      horizontal: false,
      columnWidth: '60%',
      endingShape: 'rounded'
    }
  },
  dataLabels: {
    enabled: false
  },
  stroke: {
    show: true,
    width: 1,
    colors: ['transparent']
  },
  xaxis: {
    categories: props.labels,
    colors: '#EEF3FA'
  },
  yaxis: {
    title: {
      text: '$ (thousands)'
    }
  },

  grid: {
    show: true,
    borderColor: '#EEF3FA',
    strokeDashArray: 0,
    position: 'back'
  },
  legend: {
    show: true,
    position: 'top',
    horizontalAlign: 'right',
    floating: false,
    fontSize: '16px',
    fontWeight: 500,
    labels: {
      colors: '#838A95'
    },
    markers: {
      width: 16,
      height: 16,
      radius: 2,
      offsetX: 0,
      offsetY: 0
    }
  },
  fill: {
    opacity: 1
  }
})
</script>
