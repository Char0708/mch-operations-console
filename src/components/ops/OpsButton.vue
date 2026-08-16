<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{
  variant?: 'solid' | 'outline'
  tone?: 'brand' | 'baby' | 'mom'
  type?: 'button' | 'submit' | 'reset'
}>(), {
  variant: 'outline',
  tone: 'brand',
  type: 'button',
})
</script>

<template>
  <button
    class="ops-button"
    :class="[`ops-button--${variant}`, `ops-button--${tone}`]"
    :type="type"
    v-bind="$attrs"
  >
    <span v-if="$slots.icon" class="ops-button-icon"><slot name="icon" /></span>
    <span class="ops-button-label"><slot /></span>
  </button>
</template>

<style scoped>
.ops-button { --button-tone: #93203a; --button-tone-deep: #76172d; position: relative; min-height: 38px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; overflow: hidden; border: 1px solid var(--button-tone); border-radius: 9px; font: inherit; font-size: 14px; font-weight: 700; letter-spacing: .01em; cursor: pointer; isolation: isolate; transition: color .35s ease, border-color .35s ease, box-shadow .25s ease, transform .18s ease; }
.ops-button--baby { --button-tone: #3578a8; --button-tone-deep: #245a82; }
.ops-button--mom { --button-tone: #b24967; --button-tone-deep: #8f2f4d; }
.ops-button-icon,
.ops-button-label { position: relative; z-index: 2; display: inline-flex; align-items: center; }
.ops-button-icon :deep(svg) { width: 1.05em; height: 1.05em; }
.ops-button:focus-visible { outline: 3px solid color-mix(in srgb, var(--button-tone) 24%, transparent); outline-offset: 2px; }
.ops-button:active { transform: scale(.96); }

.ops-button--outline { padding: 0 12px; background: rgba(255,255,255,.76); color: var(--button-tone); box-shadow: inset 0 1px 0 #fff, 0 5px 13px color-mix(in srgb, var(--button-tone) 10%, transparent); }
.ops-button--outline::before { content: ''; position: absolute; z-index: 1; width: 180%; aspect-ratio: 1; top: 100%; left: 100%; border-radius: 50%; background: var(--button-tone); transition: top .55s cubic-bezier(.2,.8,.2,1), left .55s cubic-bezier(.2,.8,.2,1); }
.ops-button--outline:hover { color: #fff; border-color: var(--button-tone-deep); box-shadow: 0 10px 22px color-mix(in srgb, var(--button-tone) 24%, transparent); transform: translateY(-2px); }
.ops-button--outline:hover::before { top: -55%; left: -40%; }

.ops-button--solid { min-height: 42px; padding: 0 17px; border-color: #93203a; background: #3a875f; color: #fff; box-shadow: 0 9px 21px rgba(147,32,58,.24); }
.ops-button--solid::before { content: ''; position: absolute; inset: 0; z-index: 1; width: 120%; left: -10%; background: #93203a; transform: skew(30deg); transition: transform .4s cubic-bezier(.3,1,.8,1); }
.ops-button--solid:hover { border-color: #3a875f; box-shadow: 0 13px 28px rgba(58,135,95,.26); transform: translateY(-2px); }
.ops-button--solid:hover::before { transform: translate3d(100%,0,0) skew(30deg); }

@media (prefers-reduced-motion: reduce) {
  .ops-button,
  .ops-button::before { transition: none; }
  .ops-button:hover,
  .ops-button:active { transform: none; }
}
</style>
