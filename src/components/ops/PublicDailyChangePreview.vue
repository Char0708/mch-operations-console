<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRightIcon } from 'tdesign-icons-vue-next'
import heroAtmosphereUrl from '../../assets/public-preview/home-hero-uterus-bg-v1.png'
import fetusUrl from '../../assets/public-preview/home-fetus-20w-v1.png'
import pregnancyUrl from '../../assets/public-preview/mode-pregnancy.png'
import profileUrl from '../../assets/public-preview/profile-woman.png'
import attentionUrl from '../../assets/public-preview/icon-home-attention.webp'
import weightUrl from '../../assets/public-preview/icon-weight-record.webp'
import contentUrl from '../../assets/public-preview/icon-health-content.webp'

const props = defineProps<{
  slotCode: string
  dailyCopy: string
}>()

const isMom = computed(() => props.slotCode.includes('MOM'))
const babyCopy = computed(() => isMom.value
  ? '宝宝的感官和动作正在继续发展。'
  : props.dailyCopy.trim() || '宝宝的感官和动作正在继续发展。')
const momCopy = computed(() => isMom.value
  ? props.dailyCopy.trim() || '身体正在适应孕期变化，留意日常感受。'
  : '身体正在适应孕期变化，留意日常感受。')
</script>

<template>
  <div
    class="public-home-preview"
    data-testid="public-home-preview"
    aria-hidden="true"
  >
    <div class="public-home-canvas">
      <div class="public-preview-muted public-identity-row">
        <div class="public-identity-person">
          <span class="public-avatar-frame"><img :src="profileUrl" alt="" /></span>
          <b>小羽</b>
        </div>
        <span>孕中期</span>
      </div>

      <div class="public-preview-muted public-hero-card">
        <img class="public-hero-atmosphere" :src="heroAtmosphereUrl" alt="" />
        <img class="public-hero-fetus" :src="fetusUrl" alt="" />
        <div class="public-hero-copy">
          <b>孕<span>20</span>周<em>+3</em>天</b>
          <small>距离预产期 137 天</small>
        </div>
      </div>

      <section class="public-changes-card" aria-label="本周变化预览">
        <div
          class="public-change-row public-change-row--baby"
          :class="{ 'is-active': !isMom }"
        >
          <span class="public-change-visual public-baby-visual">
            <img :src="fetusUrl" alt="" />
          </span>
          <span class="public-row-copy">
            <b>宝宝变化</b>
            <small>{{ babyCopy }}</small>
          </span>
          <chevron-right-icon class="public-row-arrow" />
        </div>

        <div
          class="public-change-row public-change-row--mom"
          :class="{ 'is-active': isMom }"
        >
          <span class="public-change-visual public-mom-visual">
            <img :src="pregnancyUrl" alt="" />
          </span>
          <span class="public-row-copy">
            <b>妈妈变化</b>
            <small>{{ momCopy }}</small>
          </span>
          <chevron-right-icon class="public-row-arrow" />
        </div>
      </section>

      <div class="public-preview-muted public-recent-card">
        <div class="public-recent-title"><img :src="attentionUrl" alt="" /><b>近期关注重点</b></div>
        <div class="public-recent-row"><img :src="weightUrl" alt="" /><span>记录本周体重</span><chevron-right-icon /></div>
        <div class="public-recent-row"><img :src="contentUrl" alt="" /><span>查看好孕周刊</span><chevron-right-icon /></div>
      </div>
      <div class="public-preview-fade" />
    </div>
  </div>
</template>

<style scoped>
.public-home-preview {
  container-type: inline-size;
  position: relative;
  width: min(100%, 300px);
  aspect-ratio: 430 / 932;
  overflow: hidden;
  border: 6px solid #4a4145;
  border-radius: 28px;
  background: #fff6f4;
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, .8),
    0 22px 42px rgba(91, 58, 72, .2),
    0 5px 14px rgba(91, 58, 72, .12);
}

.public-home-preview::before {
  content: '';
  position: absolute;
  z-index: 6;
  top: 7px;
  left: 50%;
  width: 17%;
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, .38);
  transform: translateX(-50%);
}

.public-home-canvas {
  position: absolute;
  inset: 0;
  overflow: hidden;
  padding: 3.49% 3.26% 0;
  background:
    radial-gradient(circle at 84% 4%, rgba(255, 220, 225, .76), transparent 25%),
    linear-gradient(165deg, #fff8f5 0%, #fff0ed 54%, #fbedf1 100%);
  color: #30242a;
}

.public-preview-muted {
  filter: blur(3.2px);
  opacity: .54;
}

.public-identity-row {
  height: 6.44%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.2%;
  color: #a16f7e;
  font-size: 2.8cqw;
  font-weight: 700;
}

.public-identity-person { display: flex; align-items: center; gap: 2.3cqw; }
.public-avatar-frame {
  width: 10.7cqw;
  aspect-ratio: 1;
  display: grid;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, .98);
  border-radius: 3.7cqw;
  background: rgba(255, 239, 244, .8);
  box-shadow: 0 2.1cqw 4.7cqw rgba(190, 100, 125, .15);
  place-items: center;
}
.public-avatar-frame img { width: 100%; height: 100%; object-fit: contain; }
.public-identity-person b { color: #30242a; font-size: 4.65cqw; font-weight: 720; }

.public-hero-card {
  position: relative;
  height: 25.11%;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, .98);
  border-radius: 5.58cqw;
  background: #fff0eb;
  box-shadow: 0 4.2cqw 8.8cqw rgba(174, 104, 124, .16);
}
.public-hero-atmosphere { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.public-hero-fetus { position: absolute; right: 2%; bottom: 0; width: 47%; height: 91%; object-fit: contain; }
.public-hero-copy { position: absolute; z-index: 1; top: 27%; left: 6%; display: grid; gap: 1.8cqw; }
.public-hero-copy b { font-size: 5cqw; font-weight: 650; }
.public-hero-copy b span { font-size: 9cqw; color: #b56b7d; }
.public-hero-copy b em { color: #b56b7d; font-size: 3.3cqw; font-style: normal; }
.public-hero-copy small { color: #8e6e78; font-size: 2.7cqw; }

.public-changes-card {
  position: relative;
  z-index: 3;
  height: 15.67%;
  margin-top: 1.29%;
  padding: .32% 3.26%;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, .94);
  border-radius: 5.12cqw;
  background: rgba(255, 255, 255, .82);
  box-shadow:
    0 3.72cqw 8.84cqw rgba(174, 104, 124, .16),
    0 .7cqw 2.3cqw rgba(133, 91, 104, .08),
    inset 0 1px 0 rgba(255, 255, 255, .96);
  backdrop-filter: blur(18px) saturate(1.08);
}

.public-change-row {
  position: relative;
  height: 50%;
  display: grid;
  grid-template-columns: 10.23cqw minmax(0, 1fr) 4.65cqw;
  align-items: center;
  gap: 2.32cqw;
  border-bottom: 1px solid rgba(226, 205, 213, .54);
  color: #30282d;
  transition: background .18s ease, box-shadow .18s ease;
}
.public-change-row:last-child { border-bottom: 0; }
.public-change-row.is-active::before {
  content: '';
  position: absolute;
  inset: 4% -2.1%;
  z-index: -1;
  border: 1px solid rgba(147, 32, 58, .2);
  border-radius: 3.2cqw;
  background: linear-gradient(90deg, rgba(255, 240, 244, .72), rgba(255, 255, 255, .34));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .94), 0 1.4cqw 3.7cqw rgba(147, 32, 58, .09);
}

.public-change-visual {
  display: grid;
  width: 10.23cqw;
  aspect-ratio: 1;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, .9);
  border-radius: 50%;
  place-items: center;
}
.public-change-visual img { width: 100%; height: 100%; object-fit: contain; }
.public-baby-visual { background: rgba(255, 228, 223, .82); }
.public-mom-visual { background: rgba(241, 226, 246, .82); }
.public-row-copy { min-width: 0; display: block; }
.public-row-copy b { display: block; color: #342a2f; font-size: 3.72cqw; font-weight: 680; line-height: 1.3; }
.public-row-copy small {
  margin-top: .7cqw;
  display: -webkit-box;
  overflow: hidden;
  color: #846f78;
  font-size: 2.79cqw;
  line-height: 1.4;
  white-space: normal;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.public-row-arrow { width: 4.65cqw; height: 4.65cqw; color: #b497a2; }

.public-recent-card {
  height: 25.86%;
  margin-top: 1.29%;
  padding: 3.2% 3.26%;
  border: 1px solid rgba(255, 255, 255, .94);
  border-radius: 5.12cqw;
  background: rgba(255, 255, 255, .72);
  box-shadow: 0 3.72cqw 8.84cqw rgba(174, 104, 124, .13);
}
.public-recent-title { height: 20%; display: flex; align-items: center; gap: 1.6cqw; }
.public-recent-title img { width: 5.1cqw; height: 5.1cqw; object-fit: contain; }
.public-recent-title b { font-size: 3.45cqw; font-weight: 680; }
.public-recent-row { height: 36%; display: grid; grid-template-columns: 8.4cqw minmax(0, 1fr) 4.2cqw; align-items: center; gap: 2.1cqw; border-top: 1px solid rgba(226, 205, 213, .54); }
.public-recent-row img { width: 7.4cqw; height: 7.4cqw; object-fit: contain; }
.public-recent-row span { font-size: 3.05cqw; font-weight: 650; }
.public-recent-row :deep(svg) { width: 4.2cqw; height: 4.2cqw; color: #b497a2; }
.public-preview-fade { position: absolute; right: 0; bottom: 0; left: 0; height: 17%; background: linear-gradient(transparent, rgba(255, 246, 244, .97)); pointer-events: none; }

@media (prefers-reduced-motion: reduce) {
  .public-change-row { transition: none; }
}
</style>
