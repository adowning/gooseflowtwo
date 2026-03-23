<script setup lang="ts">
import type { EChartsOption } from "echarts";
import { LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { computed } from "vue";
import VChart from "vue-echarts";

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent]);

const props = defineProps<{
  data: number[];
  color?: string;
  height?: string;
}>();

const chartOption = computed<EChartsOption>(() => ({
  grid: {
    top: 5,
    right: 5,
    bottom: 5,
    left: 5,
    containLabel: false,
  },
  xAxis: {
    type: "category",
    show: false,
    boundaryGap: false,
  },
  yAxis: {
    type: "value",
    show: false,
    min: (value) => value.min * 0.9, // Dynamic min to make the line look more active
  },
  tooltip: {
    trigger: "axis",
    formatter: "{c}",
    backgroundColor: "rgba(0,0,0,0.8)",
    textStyle: { color: "#fff" },
    borderWidth: 0,
    padding: [4, 8],
  },
  series: [
    {
      type: "line",
      data: props.data,
      smooth: true,
      showSymbol: false,
      lineStyle: {
        width: 2,
        color: props.color || "#eab308",
      },
      areaStyle: {
        color: {
          type: "linear",
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: props.color || "#eab308" },
            { offset: 1, color: "transparent" },
          ],
        },
        opacity: 0.3,
      },
    },
  ],
}));
</script>

<template>
  <div class="sparkline-container" :style="{ height: height || '40px' }">
    <VChart :option="chartOption" autoresize />
  </div>
</template>

<style scoped>
.sparkline-container {
  width: 100%;
  min-width: 80px;
}
</style>
