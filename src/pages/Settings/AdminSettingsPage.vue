<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition overflow-hidden">
    <BreadcrumbMenu pageTitle="Admin Settings" />
    <div class="p-4" style="overflow-y: auto">
      <AdminSettingsView />
    </div>
    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import BreadcrumbMenu from '../../components/Common/BreadcrumbMenu.vue'
import AdminSettingsView from '../../views/AdminSettingsView.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'

export default defineComponent({
  name: 'AdminSettingsPage',
  components: {
    MainHeader,
    MainSidebar,
    BreadcrumbMenu,
    AdminSettingsView,
    MainFooter
  }
})
</script>

