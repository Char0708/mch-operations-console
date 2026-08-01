<script setup lang="ts">
import { Button as TButton, Card as TCard, Space as TSpace, Tag as TTag } from 'tdesign-vue-next'
</script>

<template>
  <main class="sample-shell">
    <t-card title="运营后台工程样板" :bordered="true">
      <t-space direction="vertical" size="large">
        <t-tag theme="primary" variant="light">ENV-2 兼容性验证</t-tag>
        <p>
          当前只验证 Vue 3、TypeScript、Vite、Pinia 与 TDesign Vue Next 的构建兼容性。
        </p>
        <t-button disabled block>未准入任何业务能力</t-button>
      </t-space>
    </t-card>
  </main>
</template>
