/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

declare module 'bootstrap-vue-next' {
  import { Plugin } from 'vue'
  const BootstrapVueNext: Plugin
  export default BootstrapVueNext
}
