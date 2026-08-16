<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Mesh, Program, Renderer, Triangle } from 'ogl'

const props = withDefaults(defineProps<{
  colors?: string[]
  backgroundColor?: string
  speed?: number
  streakCount?: number
  streakWidth?: number
  streakLength?: number
  glow?: number
  density?: number
  twinkle?: number
  zoom?: number
  backgroundGlow?: number
  opacity?: number
  mouseInteraction?: boolean
  mouseStrength?: number
  mouseRadius?: number
}>(), {
  colors: () => ['#A6C8FF', '#5227FF', '#FF9FFC'],
  backgroundColor: '#0A29FF', speed: 0.5, streakCount: 2, streakWidth: 1,
  streakLength: 1, glow: 1, density: 0.6, twinkle: 1, zoom: 3,
  backgroundGlow: 0.5, opacity: 1, mouseInteraction: true,
  mouseStrength: 0.5, mouseRadius: 1,
})

const container = ref<HTMLElement | null>(null)
let cleanup = () => {}

const vertex = `attribute vec2 position; attribute vec2 uv; varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position,0.0,1.0);}`

const fragment = `
precision highp float;
uniform vec3 iResolution; uniform vec2 iMouse; uniform float iTime;
uniform vec3 uColor0; uniform vec3 uColor1; uniform vec3 uColor2; uniform vec3 uColor3;
uniform vec3 uColor4; uniform vec3 uColor5; uniform vec3 uColor6; uniform vec3 uColor7;
uniform int uColorCount; uniform vec3 uBgColor; uniform vec3 uMouseColor; uniform float uSpeed;
uniform int uStreakCount; uniform float uStreakWidth; uniform float uStreakLength; uniform float uGlow;
uniform float uDensity; uniform float uTwinkle; uniform float uZoom; uniform float uBgGlow;
uniform float uOpacity; uniform float uMouseEnabled; uniform float uMouseStrength; uniform float uMouseRadius;
varying vec2 vUv;
vec3 palette(float h){int count=uColorCount;if(count<1)count=1;int idx=int(floor(clamp(h,0.0,.999999)*float(count)));if(idx<=0)return uColor0;if(idx==1)return uColor1;if(idx==2)return uColor2;if(idx==3)return uColor3;if(idx==4)return uColor4;if(idx==5)return uColor5;if(idx==6)return uColor6;return uColor7;}
vec3 tanhv(vec3 x){vec3 e=exp(-2.0*x);return(1.0-e)/(1.0+e);}
vec2 sceneC(vec2 frag,vec2 r){vec2 P=(frag+frag-r)/r.x;float z=0.0;float d=1e3;vec4 O=vec4(0.0);for(int k=0;k<39;k++){if(d<=1e-4)break;O=z*normalize(vec4(P,uZoom,0.0))-vec4(0.0,4.0,1.0,0.0)/4.5;d=1.0-sqrt(length(O*O));z+=d;}return vec2(O.x,atan(O.z,O.y));}
void mainImage(out vec4 o,vec2 C){vec2 r=iResolution.xy;vec2 uv0=(C+C-r)/r.x;float T=.1*iTime*uSpeed+9.0;float angRings=max(1.0,floor(6.28318530718*max(uDensity,.05)+.5));vec2 Y=vec2(5e-3,6.28318530718/angRings);vec2 c0=sceneC(C,r);vec2 cdx=sceneC(C+vec2(1.0,0.0),r);vec2 cdy=sceneC(C+vec2(0.0,1.0),r);vec2 dCx=cdx-c0;vec2 dCy=cdy-c0;dCx.y-=6.28318530718*floor(dCx.y/6.28318530718+.5);dCy.y-=6.28318530718*floor(dCy.y/6.28318530718+.5);vec2 fw=abs(dCx)+abs(dCy);C=c0;vec2 P=vec2(2.0,1.0)*uv0-(r/r.x)*vec2(0.0,1.0);vec4 O=vec4(uBgColor*90.0*uBgGlow/(1e3*dot(P,P)+6.0),0.0);float mGlow=0.0;if(uMouseEnabled>.5){vec2 mN=(iMouse+iMouse-r)/r.x;float md=length(uv0-mN);mGlow=exp(-md*md/max(uMouseRadius*uMouseRadius,1e-4))*uMouseStrength;O.rgb+=uMouseColor*mGlow*.25;}float zr=5e-4*uStreakWidth;vec2 rr=vec2(max(length(fw),1e-5));float tail=19.0/max(uStreakLength,.05);for(int m=0;m<16;m++){if(m>=uStreakCount)break;float jf=float(m)+1.0;float ic=fract(sin(dot(vec2(jf,floor(C.x/Y.x+.5)),vec2(7.0,11.0))*73.0));vec2 Pp=C-(T+T*ic)*vec2(0.0,1.0);Pp-=floor(Pp/Y+.5)*Y;float h=fract(8663.0*ic);vec3 col=palette(h);float weight=mix(1.5,1.0+sin(T+7.0*h+4.0),uTwinkle);weight*=1.0+mGlow*2.0;vec2 inner=vec2(length(max(Pp,vec2(-1.0,0.0))),length(Pp)-zr)-zr;vec2 sm=vec2(1.0)-smoothstep(-rr,rr,inner);O.rgb+=dot(sm,vec2(exp(tail*Pp.y),3.0))*col*weight;C.x+=Y.x/8.0;}vec3 colr=sqrt(tanhv(max(O.rgb*uGlow-vec3(.04,.08,.02),0.0)));o=vec4(colr,uOpacity);}
void main(){vec4 color;mainImage(color,vUv*iResolution.xy);gl_FragColor=color;}`

function hexToRgb(hex: string) {
  const color = hex.replace('#', '').padEnd(6, '0')
  return [0, 2, 4].map((start) => Number.parseInt(color.slice(start, start + 2), 16) / 255)
}

onMounted(() => {
  const host = container.value
  if (!host) return
  if (!('WebGLRenderingContext' in window)) return
  try {
    const renderer = new Renderer({ dpr: window.devicePixelRatio || 1, alpha: true, antialias: true })
    const gl = renderer.gl
    const canvas = gl.canvas as HTMLCanvasElement
    Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' })
    host.appendChild(canvas)
    const base = props.colors.slice(0, 8)
    const colors = Array.from({ length: 8 }, (_, index) => hexToRgb(base[Math.min(index, base.length - 1)] ?? '#A6C8FF'))
    const average = colors.slice(0, base.length).reduce((sum, color) => sum.map((value, index) => value + (color[index] ?? 0)), [0, 0, 0]).map((value) => value / base.length)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const uniforms: Record<string, { value: unknown }> = {
      iResolution: { value: [1, 1, 1] }, iMouse: { value: [0, 0] }, iTime: { value: 0 },
      uColor0: { value: colors[0] }, uColor1: { value: colors[1] }, uColor2: { value: colors[2] }, uColor3: { value: colors[3] },
      uColor4: { value: colors[4] }, uColor5: { value: colors[5] }, uColor6: { value: colors[6] }, uColor7: { value: colors[7] },
      uColorCount: { value: base.length }, uBgColor: { value: hexToRgb(props.backgroundColor) }, uMouseColor: { value: average },
      uSpeed: { value: props.speed }, uStreakCount: { value: Math.max(1, Math.min(16, Math.round(props.streakCount))) },
      uStreakWidth: { value: props.streakWidth }, uStreakLength: { value: props.streakLength }, uGlow: { value: props.glow },
      uDensity: { value: props.density }, uTwinkle: { value: props.twinkle }, uZoom: { value: props.zoom },
      uBgGlow: { value: props.backgroundGlow }, uOpacity: { value: props.opacity },
      uMouseEnabled: { value: props.mouseInteraction && !reducedMotion ? 1 : 0 }, uMouseStrength: { value: props.mouseStrength },
      uMouseRadius: { value: props.mouseRadius },
    }
    const program = new Program(gl, { vertex, fragment, uniforms })
    const geometry = new Triangle(gl)
    const mesh = new Mesh(gl, { geometry, program })
    const resize = () => {
      const rect = host.getBoundingClientRect()
      renderer.setSize(rect.width, rect.height)
      uniforms.iResolution!.value = [gl.drawingBufferWidth, gl.drawingBufferHeight, 1]
    }
    const observer = new ResizeObserver(resize)
    resize(); observer.observe(host)
    const pointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const scale = renderer.dpr || 1
      uniforms.iMouse!.value = [(event.clientX - rect.left) * scale, (rect.height - event.clientY + rect.top) * scale]
    }
    if (props.mouseInteraction && !reducedMotion) canvas.addEventListener('pointermove', pointer)
    let frame = 0
    const loop = (time: number) => {
      uniforms.iTime!.value = reducedMotion ? 0 : time * 0.001
      renderer.render({ scene: mesh })
      if (!reducedMotion) frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    cleanup = () => {
      cancelAnimationFrame(frame); observer.disconnect(); canvas.removeEventListener('pointermove', pointer)
      if (canvas.parentElement === host) host.removeChild(canvas)
      program.remove(); geometry.remove()
    }
  } catch (error) {
    console.warn('Lightfall background unavailable; keeping the login form usable.', error)
  }
})

onBeforeUnmount(() => cleanup())
</script>

<template><div ref="container" class="lightfall-container" /></template>

<style scoped>
.lightfall-container { position: relative; width: 100%; height: 100%; overflow: hidden; background: #0a29ff; }
</style>
