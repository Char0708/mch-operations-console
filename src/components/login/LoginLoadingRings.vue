<template>
  <svg class="pl" viewBox="0 0 240 240" role="img" aria-label="正在登录">
    <circle class="pl__ring pl__ring--a" cx="120" cy="120" r="105" />
    <circle class="pl__ring pl__ring--b" cx="120" cy="120" r="35" />
    <circle class="pl__ring pl__ring--c" cx="85" cy="120" r="70" />
    <circle class="pl__ring pl__ring--d" cx="155" cy="120" r="70" />
  </svg>
</template>

<style scoped>
.pl {
  width: 3.25rem;
  height: 3.25rem;
}

.pl__ring {
  fill: none;
  stroke-linecap: round;
  stroke-width: 20;
  animation: ring-a 2s linear infinite;
}

.pl__ring--a { stroke: #f42f25; stroke-dasharray: 0 660; stroke-dashoffset: -330; }
.pl__ring--b { stroke: #ffdd00; stroke-dasharray: 0 220; stroke-dashoffset: -110; animation-name: ring-b; }
.pl__ring--c { stroke: #255ff4; stroke-dasharray: 0 440; animation-name: ring-c; }
.pl__ring--d { stroke: #2cf425; stroke-dasharray: 0 440; animation-name: ring-d; }

@keyframes ring-a {
  from, 4% { stroke-dasharray: 0 660; stroke-width: 20; stroke-dashoffset: -330; }
  12% { stroke-dasharray: 60 600; stroke-width: 30; stroke-dashoffset: -335; }
  32% { stroke-dasharray: 60 600; stroke-width: 30; stroke-dashoffset: -595; }
  40%, 54% { stroke-dasharray: 0 660; stroke-width: 20; stroke-dashoffset: -660; }
  62% { stroke-dasharray: 60 600; stroke-width: 30; stroke-dashoffset: -665; }
  82% { stroke-dasharray: 60 600; stroke-width: 30; stroke-dashoffset: -925; }
  90%, to { stroke-dasharray: 0 660; stroke-width: 20; stroke-dashoffset: -990; }
}

@keyframes ring-b {
  from, 12% { stroke-dasharray: 0 220; stroke-width: 20; stroke-dashoffset: -110; }
  20% { stroke-dasharray: 20 200; stroke-width: 30; stroke-dashoffset: -115; }
  40% { stroke-dasharray: 20 200; stroke-width: 30; stroke-dashoffset: -195; }
  48%, 62% { stroke-dasharray: 0 220; stroke-width: 20; stroke-dashoffset: -220; }
  70% { stroke-dasharray: 20 200; stroke-width: 30; stroke-dashoffset: -225; }
  90% { stroke-dasharray: 20 200; stroke-width: 30; stroke-dashoffset: -305; }
  98%, to { stroke-dasharray: 0 220; stroke-width: 20; stroke-dashoffset: -330; }
}

@keyframes ring-c {
  from { stroke-dasharray: 0 440; stroke-width: 20; stroke-dashoffset: 0; }
  8% { stroke-dasharray: 40 400; stroke-width: 30; stroke-dashoffset: -5; }
  28% { stroke-dasharray: 40 400; stroke-width: 30; stroke-dashoffset: -175; }
  36%, 58% { stroke-dasharray: 0 440; stroke-width: 20; stroke-dashoffset: -220; }
  66% { stroke-dasharray: 40 400; stroke-width: 30; stroke-dashoffset: -225; }
  86% { stroke-dasharray: 40 400; stroke-width: 30; stroke-dashoffset: -395; }
  94%, to { stroke-dasharray: 0 440; stroke-width: 20; stroke-dashoffset: -440; }
}

@keyframes ring-d {
  from, 8% { stroke-dasharray: 0 440; stroke-width: 20; stroke-dashoffset: 0; }
  16% { stroke-dasharray: 40 400; stroke-width: 30; stroke-dashoffset: -5; }
  36% { stroke-dasharray: 40 400; stroke-width: 30; stroke-dashoffset: -175; }
  44%, 50% { stroke-dasharray: 0 440; stroke-width: 20; stroke-dashoffset: -220; }
  58% { stroke-dasharray: 40 400; stroke-width: 30; stroke-dashoffset: -225; }
  78% { stroke-dasharray: 40 400; stroke-width: 30; stroke-dashoffset: -395; }
  86%, to { stroke-dasharray: 0 440; stroke-width: 20; stroke-dashoffset: -440; }
}

@media (prefers-reduced-motion: reduce) {
  .pl__ring { animation: none; stroke-dasharray: 32 24; stroke-width: 22; }
}
</style>
