<script setup lang="ts">
import { Select as TSelect } from 'tdesign-vue-next'

defineOptions({ inheritAttrs: false })

defineProps<{
  modelValue: string
  label: string
  options: Array<{ label: string; value: string }>
  disabled?: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <div
    class="ops-glass-select ops-glass-select--single-frame"
    data-popup-class="ops-glass-select-popup"
    :data-control-label="label"
    v-bind="$attrs"
  >
    <t-select
      :model-value="modelValue"
      :options="options"
      :disabled="disabled"
      :popup-props="{ overlayClassName: 'ops-glass-select-popup' }"
      @change="emit('update:modelValue', String($event))"
    />
  </div>
</template>

<style scoped>
.ops-glass-select { width: 100%; min-width: 0; }
.ops-glass-select :deep(.t-select__wrap),
.ops-glass-select :deep(.t-input__wrap) { width: 100%; }
.ops-glass-select :deep(.t-input) { min-height: 42px; border: 1px solid rgba(218,194,202,.82); border-radius: 10px; background: rgba(255,255,255,.72); box-shadow: inset 0 1px 0 rgba(255,255,255,.94), 0 7px 18px rgba(81,59,74,.07); backdrop-filter: blur(18px) saturate(135%); transition: border-color .2s ease, background .2s ease, box-shadow .2s ease, transform .2s ease; }
.ops-glass-select :deep(.t-input:hover) { border-color: rgba(147,32,58,.45); background: rgba(255,255,255,.86); box-shadow: inset 0 1px 0 #fff, 0 10px 22px rgba(147,32,58,.11); transform: translateY(-1px); }
.ops-glass-select :deep(.t-input--focused) { border-color: #93203a; background: rgba(255,255,255,.88); box-shadow: inset 0 1px 0 #fff, 0 8px 22px rgba(147,32,58,.1), 0 0 0 3px rgba(147,32,58,.12); }
.ops-glass-select :deep(.t-input__inner) { min-height: 0; height: auto; min-width: 0; padding: 0; border: 0; border-radius: 0; outline: 0; background: transparent; box-shadow: none; color: #34272a; font-size: 15px; font-weight: 650; }
.ops-glass-select :deep(.t-fake-arrow) { color: #7c626c; }
</style>

<style>
.ops-glass-select-popup .t-popup__content,
.ops-glass-select-popup.t-popup__content { overflow: hidden; border: 1px solid rgba(255,255,255,.78); border-radius: 12px; background: rgba(255,250,252,.78); box-shadow: inset 0 1px 0 rgba(255,255,255,.96), 0 18px 42px rgba(72,45,60,.2); backdrop-filter: blur(24px) saturate(150%); }
.ops-glass-select-popup .t-select-option { min-height: 40px; color: #49353d; font-size: 14px; transition: color .18s ease, background .18s ease; }
.ops-glass-select-popup .t-select-option:hover { background: rgba(147,32,58,.1); color: #93203a; }
.ops-glass-select-popup .t-is-selected { background: rgba(147,32,58,.14); color: #93203a; font-weight: 700; }
</style>
