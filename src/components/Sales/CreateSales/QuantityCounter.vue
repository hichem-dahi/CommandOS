<template>
  <div class="v-counter style-two">
    <button type="button" class="plusBtn" @click="decrement"></button>
    <input
      type="text"
      size="25"
      :value="modelValue"
      class="count"
      @input="onInput"
    />
    <button type="button" class="minusBtn" @click="increment"></button>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "QuantityCounter",
  props: {
    modelValue: {
      type: Number,
      default: 1,
    },
  },
  emits: ["update:modelValue"],
  methods: {
    increment() {
      this.$emit("update:modelValue", this.modelValue + 1);
    },
    decrement() {
      if (this.modelValue > 1) {
        this.$emit("update:modelValue", this.modelValue - 1);
      }
    },
    onInput(event: Event) {
      const value = parseInt((event.target as HTMLInputElement).value) || 1;
      this.$emit("update:modelValue", Math.max(1, value));
    },
  },
});
</script>