import { reactive } from 'vue'

export interface StateStore {
  open: boolean
  onChange: () => void
}

const stateStore: StateStore = reactive({
  open: false,
  onChange() {
    stateStore.open = !stateStore.open
  }
})

export default stateStore
