<script setup lang="ts">
import { Eye, EyeOff } from "lucide-vue-next";
import { storeToRefs } from "pinia";
import { reactive, ref } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import { useNotificationStore } from "@/stores/notification.store";

const authStore = useAuthStore();
const notificationStore = useNotificationStore();

const showPassword = ref(false);
const showConfirmPassword = ref(false);

const { isLoading: isAuthLoading } = storeToRefs(authStore);

const { toggleSignUpMode } = authStore;

const formData = reactive({
  username: "",
  password: "",
  confirmPassword: "",
});

const handleSignUp = async () => {
  if (!formData.password || !formData.username) {
    notificationStore.addNotification("error", "Please fill in all required fields for sign up.");
    return;
  }
  if (formData.password !== formData.confirmPassword) {
    notificationStore.addNotification("error", "Passwords do not match.");
    return;
  }
  console.log(formData);
  const success = await authStore.signUpNewUser({
    username: formData.username,
    password: formData.password,
    operatorId: "hg54fir8m8a0fxvbppkjfom4",
  });

  if (success) {
    toggleSignUpMode();
  }
};
</script>

<template>
  <div class="register-form-content">
    <form class="flip-card__form flex flex-col gap-2 mt-4" @submit.prevent="handleSignUp">
      <input
        v-model="formData.username"
        type="text"
        placeholder="Username"
        required
        class="flip-card__input"
        :disabled="isAuthLoading"
      />

      <div class="password-input-wrapper">
        <input
          v-model="formData.password"
          :type="showPassword ? 'text' : 'password'"
          placeholder="Password"
          required
          autocomplete="new-password"
          class="flip-card__input"
          :disabled="isAuthLoading"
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
      <div class="password-input-wrapper">
        <input
          v-model="formData.confirmPassword"
          :type="showConfirmPassword ? 'text' : 'password'"
          placeholder="Confirm Password"
          required
          autocomplete="new-password"
          class="flip-card__input"
          :disabled="isAuthLoading"
        />
        <button
          type="button"
          class="password-toggle-btn"
          tabindex="-1"
          @click="showConfirmPassword = !showConfirmPassword"
        >
          <Eye v-if="!showConfirmPassword" :size="20" />
          <EyeOff v-else :size="20" />
        </button>
      </div>
      <div style="min-height: 20px" />
      <GlassButton
        type="submit"
        class="w-50 pt-12"
        :disabled="isAuthLoading"
        :loading="isAuthLoading"
        @click="handleSignUp"
      >
        Confirm!
      </GlassButton>
    </form>
  </div>
</template>
<style scoped>
.password-input-wrapper {
  position: relative;
  width: 100%;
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
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}

.flip-card__input {
  width: 100%;
  height: 48px;
  border-radius: 8px;
  border: 1px solid rgba(231, 188, 252, 0.3);
  background: rgba(8, 1, 8, 0.6);
  font-family: "Onacona", sans-serif !important;
  font-size: 26px !important;
  font-weight: 900 !important;
  color: #fff;
  padding: 0 16px;
  outline: none;
  transition: all 0.3s;
}

.flip-card__input:focus {
  border-color: #c74dff;
}

.flip-card__input::placeholder {
  color: rgba(255, 255, 255, 0.884);
}
</style>
