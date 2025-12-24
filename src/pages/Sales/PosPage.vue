<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition">
    <div class="pos-content p-4" style="overflow-y: auto">
      <SimplePosContent />
    </div>
    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import SimplePosContent from '../../components/Sales/Pos/SimplePosContent.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'

export default defineComponent({
  name: 'PosPage',
  components: {
    MainHeader,
    MainSidebar,
    SimplePosContent,
    MainFooter
  }
})
</script>

<style scoped>
.pos-content {
  font-size: 18px;
}

.pos-content :deep(*) {
  font-size: inherit;
}

.pos-content :deep(.fs-12) {
  font-size: 14px !important;
}

.pos-content :deep(.fs-13) {
  font-size: 15px !important;
}

.pos-content :deep(.fs-14) {
  font-size: 16px !important;
}

.pos-content :deep(.fs-16) {
  font-size: 18px !important;
}

.pos-content :deep(.fs-18) {
  font-size: 20px !important;
}

.pos-content :deep(.fs-20) {
  font-size: 22px !important;
}

.pos-content :deep(.fs-24) {
  font-size: 26px !important;
}

.pos-content :deep(.fs-30) {
  font-size: 32px !important;
}

.pos-content :deep(input),
.pos-content :deep(button),
.pos-content :deep(select) {
  font-size: 16px !important;
}
</style>