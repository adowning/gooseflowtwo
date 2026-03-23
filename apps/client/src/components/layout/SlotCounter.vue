<script setup lang="ts">
import { computed, ref, watch } from "vue";
import SlotDigit from "./SlotDigit.vue";

const props = defineProps<{
  value: string | number;
  isWin?: boolean;
}>();

// Internal trigger to force all slots to spin even if their specific char didn't change
const trigger = ref(0);

const chars = computed(() => {
  const str = props.value.toString();
  return str.split("");
});

// Watch the entire value string; if it changes, trigger a full re-spin
watch(
  () => props.value,
  () => {
    trigger.value++;
    console.log(props.isWin);
  },
);
</script>

<template>
  <div class="flex flex-row items-center justify-center pl-1 pt-1 w-auto">
    <!-- 
          We pass the 'trigger' prop down. 
          Using index as key ensures we reuse the physical slot positions.
          We also pass the 'isWin' prop down to the digits.
        -->
    <SlotDigit
      v-for="(char, index) in chars"
      :key="index"
      :char="char"
      :trigger="trigger"
      :is-win="isWin"
    />
  </div>
</template>
