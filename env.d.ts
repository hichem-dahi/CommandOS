/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_COUCHDB_URL?: string
  readonly VITE_COUCHDB_USER?: string
  readonly VITE_COUCHDB_PASS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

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
