<template>
  <div class="form-group">
    <label v-if="$attrs.label" class="d-block fs-14 text-black mb-2">
      {{ $attrs.label }}
    </label>

    <input
      v-bind="$attrs"
      :value="modelValue"
      class="w-100 d-block shadow-none fs-14 bg-white rounded-1 text-title"
      @input="onInput"
      @focus="emits('focus')"
    />

    <span v-if="$attrs.required" class="text-red fs-12 d-none"> This field is required! </span>
  </div>
</template>

<script setup lang="ts">
defineOptions({
  inheritAttrs: false
})

const emits = defineEmits(['update:modelValue', 'focus'])

withDefaults(
  defineProps<{
    modelValue?: string | number | null
  }>(),
  {
    modelValue: ''
  }
)

const onInput = (e: Event) => {
  emits('update:modelValue', (e.target as HTMLInputElement).value)
}
</script>
