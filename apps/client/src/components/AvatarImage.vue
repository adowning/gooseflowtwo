<template>
  <div class="avatar-image">
    <img :src="serverUrl + avatarImage" alt="avatar" @error="avatarImageError" />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

const props = defineProps<{
  image?: string;
}>();

const avatarImage = ref<string>("");
const serverUrl = import.meta.env.VITE_PUBLIC_PATH || "/";

const avatarImageError = () => {
  avatarImage.value = "/public/img/avatar/1.webp";
};

avatarImage.value =
  props.image === undefined || props.image === null ? "/public/img/avatar/1.webp" : props.image;
</script>

<style scoped>
.avatar-image {
  overflow: hidden;
  width: 100%;
  height: 100%;
  border-radius: 100%;
}

.avatar-image img {
  width: 100% !important;
  height: 100% !important;
}
</style>
