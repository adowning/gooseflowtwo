<script setup lang="ts">
import { Eye, EyeOff } from "lucide-vue-next";
import { storeToRefs } from "pinia";
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { useTime } from "@/composables/useTime";
import { useAuthStore } from "@/stores/auth.store";
import { useNotificationStore } from "@/stores/notification.store";

const showPassword = ref(false);
const router = useRouter();
const authStore = useAuthStore();
const notificationStore = useNotificationStore();
const { delay } = useTime();
const { isLoading: isAuthLoading } = storeToRefs(authStore);

const formData = reactive({
  username: "",
  password: "",
});

const showError = ref<boolean>(false);
const { signInWithPassword } = authStore;

const handleSignIn = async () => {
  if (!formData.username || !formData.password) {
    notificationStore.addNotification("error", "Please enter both username and password.");
    return;
  }

  const success = await signInWithPassword({
    username: formData.username,
    password: formData.password,
    operatorId: "hg54fir8m8a0fxvbppkjfom4",
  });

  if (success) {
    delay(500);
    router.push("/");
  } else {
    showError.value = true;
    setTimeout(() => {
      showError.value = false;
    }, 2000);
  }
};
</script>
<template>
  <ShowToasts />
  <div class="login-form-content animate__animated animate__bounceIn">
    <form class="flip-card__form flex flex-col gap-4 mt-4 onacona" @submit.prevent="handleSignIn">
      <input
        v-model="formData.username"
        type="text"
        placeholder="Username"
        required
        class="flip-card__input"
        :disabled="isAuthLoading || showError"
      />
      <div class="password-input-wrapper onacona">
        <input
          v-model="formData.password"
          :type="showPassword ? 'text' : 'password'"
          placeholder="Password"
          required
          autocomplete="current-password"
          class="flip-card__input"
          :disabled="isAuthLoading || showError"
        />
        <button
          type="button"
          class="password-toggle-btn"
          tabindex="-1"
          @click="showPassword = !showPassword"
        >
          <Eye v-if="!showPassword" :size="20" />
          <EyeOff v-else :size="20" />
        </button>
      </div>
      <GlassButton
        type="submit"
        class="flip-card__btn w-50 mt-8 pt-4 pb-4 mb-4"
        :disabled="isAuthLoading || showError"
        @click="handleSignIn"
      >
        Let's Go!
      </GlassButton>
    </form>

    <div class="flex flex-col items-center mt-6">
      <div id="googleSignInButtonContainer" class="google-signin-container"></div>
    </div>
  </div>
</template>
<style scoped>
.password-input-wrapper {
  position: relative;
  width: 100%;
  margin-bottom: 20px;
  border: white;
}

.password-input-wrapper .flip-card__input {
  padding-right: 45px;
}

.password-toggle-btn {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: transparent;
  border: none;
  cursor: pointer;
  color: #fff;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
}

.password-toggle-btn:hover {
  color: #fff;
}

.flip-card__form {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}

.flip-card__input {
  width: 100%;
  height: 48px;
  border-radius: 8px;
  border: 1px solid rgba(254, 252, 255, 0.3);
  background-color: rgba(0, 0, 0, 0.2);
  font-size: 22px;
  font-weight: 500;
  color: #fff;
  padding: 0 16px;
  outline: none;
  transition: all 0.3s;
}

.flip-card__input:focus {
  border-color: #c74dff;
  box-shadow: 0 0 10px rgba(199, 77, 255, 0.2);
}

.flip-card__input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.google-signin-container {
  width: 100%;
  display: flex;
  justify-content: center;
}
</style>
