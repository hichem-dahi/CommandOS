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
