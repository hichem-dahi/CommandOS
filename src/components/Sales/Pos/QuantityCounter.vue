<template>
  <div class="v-counter style-two">
    <button type="button" class="plusBtn" @click="decrement"></button>
    <input type="number" size="25" class="count" :min="min" :value="modelValue" @input="onInput" />
    <button type="button" class="minusBtn" @click="increment"></button>
  </div>
</template>

<script setup lang="ts">
const modelValue = defineModel<number>({ required: true })

const props = withDefaults(
  defineProps<{
    min?: number
  }>(),
  {
    min: 1
  }
)

function increment() {
  modelValue.value = Math.max(props.min, Number(modelValue.value || 0) + 1)
}

function decrement() {
  modelValue.value = Math.max(props.min, Number(modelValue.value || 0) - 1)
}

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  const next = Number(raw)
  modelValue.value = Number.isFinite(next) ? Math.max(props.min, next) : props.min
}

const min = props.min
</script>
