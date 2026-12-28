<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { init, use, type EChartsCoreOption, type ECharts } from 'echarts/core'
import { LineChart, PieChart } from 'echarts/charts'
import { TooltipComponent, GridComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
use([LineChart, PieChart, TooltipComponent, GridComponent, SVGRenderer])
const props = defineProps<{ option: EChartsCoreOption }>()
const box = ref<HTMLDivElement>()
let chart: ECharts | undefined
function draw() {
  chart?.setOption(props.option, true)
}
onMounted(() => {
  chart = init(box.value, undefined, { renderer: 'svg' })
  draw()
})
useResizeObserver(box, () => chart?.resize())
watch(() => props.option, draw)
onBeforeUnmount(() => chart?.dispose())
</script>
<template><div ref="box" class="chart" /></template>
