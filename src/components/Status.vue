<script setup lang="ts">
defineProps<{ value: string }>()
</script>
<template>
  <span
    class="status"
    :class="{
      green: ['已完成', '已发布', '启用', '低'].includes(value),
      orange: ['待付款', '待处理', '中'].includes(value),
      blue: value === '进行中',
      red: ['高', '停用'].includes(value),
    }"
  >
    {{ value }}
  </span>
</template>
