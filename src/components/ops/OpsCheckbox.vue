<script setup lang="ts">
defineOptions({ inheritAttrs: false })

defineProps<{
  modelValue: boolean
  label: string
  inputDataTestid?: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<template>
  <label class="ops-checkbox" v-bind="$attrs">
    <input
      :checked="modelValue"
      :data-testid="inputDataTestid"
      type="checkbox"
      @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
    />
    <span class="ops-checkbox-mark" aria-hidden="true"></span>
    <span class="ops-checkbox-label">{{ label }}</span>
  </label>
</template>

<style scoped>
.ops-checkbox { display: inline-flex; align-items: center; gap: 9px; color: #59464c; font-size: 14px; font-weight: 650; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
.ops-checkbox input { position: absolute; width: 1px; height: 1px; overflow: hidden; opacity: 0; pointer-events: none; }
.ops-checkbox-mark { position: relative; width: 21px; height: 21px; flex: 0 0 auto; border: 1px solid rgba(147,32,58,.28); border-radius: 7px; background: rgba(255,255,255,.58); box-shadow: 0 8px 18px rgba(63,42,53,.1), 0 2px 5px rgba(0,0,0,.06), inset 0 1px 2px rgba(255,255,255,.75), inset 0 -1px 2px rgba(147,32,58,.08); backdrop-filter: blur(16px) saturate(160%); transition: transform .28s cubic-bezier(.16,1,.3,1), border-color .28s ease, background .28s ease, box-shadow .28s ease; }
.ops-checkbox:hover input:not(:checked) + .ops-checkbox-mark { border-color: rgba(147,32,58,.55); background: rgba(255,255,255,.82); box-shadow: 0 12px 24px rgba(147,32,58,.13), inset 0 1px 3px #fff; transform: translateY(-1px); }
.ops-checkbox input:checked + .ops-checkbox-mark { border-color: rgba(255,255,255,.64); background: linear-gradient(145deg, #b22c4d 0%, #93203a 52%, #76172d 100%); box-shadow: 0 10px 23px rgba(147,32,58,.34), inset 0 2px 4px rgba(255,255,255,.5), inset 0 -2px 5px rgba(82,12,31,.26); transform: scale(1.08); }
.ops-checkbox-mark::after { content: ''; position: absolute; left: 7px; top: 3px; width: 5px; height: 10px; border: solid #fff; border-width: 0 2px 2px 0; border-radius: 1px; opacity: 0; filter: drop-shadow(0 1px 1px rgba(0,0,0,.25)); transform: rotate(45deg) scale(.3); transition: opacity .24s ease, transform .28s cubic-bezier(.34,1.56,.64,1); }
.ops-checkbox input:checked + .ops-checkbox-mark::after { opacity: 1; transform: rotate(45deg) scale(1); }
.ops-checkbox input:focus-visible + .ops-checkbox-mark { outline: 3px solid rgba(147,32,58,.2); outline-offset: 2px; }
.ops-checkbox:active .ops-checkbox-mark { transform: scale(.94); }

@media (prefers-reduced-motion: reduce) {
  .ops-checkbox-mark,
  .ops-checkbox-mark::after { transition: none; }
}
</style>
