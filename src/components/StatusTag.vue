<script setup lang="ts">
defineProps<{ status: string | null }>()

const labels: Record<string, string> = {
  DRAFT: '草稿', IN_REVIEW: '待复核', APPROVED: '待发布', REJECTED: '需修改', PUBLISHED: '已发布', MISSING: '缺失',
}
</script>

<template><span class="status-tag" :class="`status-${status ?? 'MISSING'}`">{{ labels[status ?? 'MISSING'] }}</span></template>
