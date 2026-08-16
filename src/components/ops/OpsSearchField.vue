<script setup lang="ts">
import { SearchIcon } from 'tdesign-icons-vue-next'

defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{
  modelValue?: string
  label: string
  placeholder: string
  inputDataTestid?: string
}>(), {
  modelValue: '',
  inputDataTestid: undefined,
})

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <label class="ops-search-field" v-bind="$attrs">
    <span class="ops-search-glow" aria-hidden="true"></span>
    <span class="ops-search-border" aria-hidden="true"></span>
    <span class="ops-search-control">
      <search-icon />
      <input
        :aria-label="label"
        :data-testid="inputDataTestid"
        :placeholder="placeholder"
        :value="modelValue"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
    </span>
  </label>
</template>

<style scoped>
.ops-search-field {
  position: relative;
  width: 100%;
  height: var(--ops-search-height, 40px);
  display: block;
  border-radius: 12px;
  isolation: isolate;
}

.ops-search-glow,
.ops-search-border,
.ops-search-control {
  position: absolute;
  inset: 0;
  border-radius: inherit;
}

.ops-search-glow,
.ops-search-border { pointer-events: none; }

.ops-search-glow {
  inset: -5px;
  z-index: -2;
  opacity: .42;
  background: linear-gradient(112deg, rgba(224,231,255,.48), rgba(179,57,81,.2), rgba(253,242,243,.68));
  filter: blur(9px);
  transition: opacity .2s ease, filter .2s ease;
}

.ops-search-border {
  inset: -1px;
  z-index: -1;
  border: 1px solid rgba(255,255,255,.5);
  background: linear-gradient(115deg, rgba(255,255,255,.9), rgba(147,32,58,.2), rgba(224,231,255,.72));
}

.ops-search-control {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 14px;
  border: 1px solid rgba(255,255,255,.54);
  background: rgba(255,255,255,.72);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.9), 0 10px 30px rgba(0,0,0,.05);
  backdrop-filter: blur(20px) saturate(130%);
  transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
}

.ops-search-control :deep(svg) { width: 18px; height: 18px; flex: 0 0 auto; color: #95818a; }
.ops-search-control input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: #3c2d34; font: inherit; font-size: 14px; }
.ops-search-control input::placeholder { color: #8b757c; }
.ops-search-field:hover .ops-search-glow,
.ops-search-field:focus-within .ops-search-glow { opacity: .72; filter: blur(10px); }
.ops-search-field:focus-within .ops-search-control { border-color: rgba(147,32,58,.48); background: rgba(255,255,255,.82); box-shadow: inset 0 1px 0 #fff, 0 10px 30px rgba(0,0,0,.06), 0 0 0 3px rgba(147,32,58,.18); }

@media (prefers-reduced-motion: reduce) {
  .ops-search-glow,
  .ops-search-control { transition: none; }
}
</style>
