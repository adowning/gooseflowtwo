<template>
  <div>
    <!-- Display an error bar if the update check fails -->
    <Transition name="slide-up">
      <div v-if="error" class="error-bar">
        <div class="error-content">
          <span class="error-icon">⚠️</span>
          <span>Update Error: {{ error }}</span>
        </div>
        <button class="close-btn" aria-label="Close" @click="clearError">&times;</button>
      </div>
    </Transition>

    <!-- Display the update notification bar when an update is available -->
    <Transition name="slide-up">
      <div v-if="isUpdateAvailable" class="update-bar">
        <div class="update-info">
          <span class="update-title">Update available: v{{ updateInfo.version }}</span>
          <span class="update-type">({{ updateInfo.updateType }})</span>
          <p v-if="updateInfo.mandatory" class="mandatory">This update is mandatory.</p>
        </div>
        <div class="update-actions">
          <!-- Show different actions based on the current status -->
          <button v-if="status === 'available'" class="action-btn" @click="downloadUpdate">
            Download
          </button>
          <div v-if="status === 'downloading'" class="download-status">
            <div class="progress-bar">
              <div class="progress-fill" :style="{ width: downloadProgress + '%' }"></div>
            </div>
            <span>Downloading... {{ downloadProgress }}%</span>
          </div>
          <button v-if="status === 'ready'" class="action-btn primary" @click="applyUpdate">
            Install & Reload
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
// Adjust the path to your useUpdater composable as needed

import { computed } from "vue";
import { useUpdater } from "@/composables/useUpdater";

// Define the props that this component accepts
const props = defineProps({
  appId: {
    type: String,
    required: true,
  },
  platform: {
    type: String,
    required: true,
  },
  currentVersion: {
    type: String,
    required: true,
  },
  serverUrl: {
    type: String,
    required: true,
  },
});

// Initialize the updater with the props
const { status, updateInfo, downloadProgress, error, downloadUpdate, applyUpdate, clearError } =
  useUpdater(props);

// Computed property to determine if the update bar should be visible
const isUpdateAvailable = computed(
  () =>
    (status.value === "available" || status.value === "downloading" || status.value === "ready") &&
    updateInfo.value,
);

// You can use this computed property to show a full-screen overlay for mandatory updates
const isUpdateMandatory = computed(() => updateInfo.value?.mandatory);
</script>

<style scoped>
/* Scoped styles for the update notification bar */
.update-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
  color: white;
  padding: 12px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family:
    "Inter",
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    Roboto,
    sans-serif;
  z-index: 1000;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(8px);
}

.update-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.update-title {
  font-weight: 600;
  font-size: 0.95rem;
}

.update-type {
  font-size: 0.8rem;
  opacity: 0.9;
}

.update-info .mandatory {
  color: #ffc107;
  font-weight: 700;
  font-size: 0.75rem;
  margin: 2px 0 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.update-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.action-btn {
  background-color: white;
  color: #007bff;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.9rem;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.action-btn:hover {
  background-color: #f8f9fa;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.action-btn.primary {
  background-color: #28a745;
  color: white;
}

.action-btn.primary:hover {
  background-color: #218838;
}

.download-status {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  min-width: 150px;
}

.progress-bar {
  width: 100%;
  height: 6px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #28a745;
  transition: width 0.3s ease;
}

.download-status span {
  font-size: 0.8rem;
  font-weight: 600;
}

.error-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 24px;
  z-index: 1001;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.2);
}

.error-content {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 500;
}

.error-icon {
  font-size: 1.1rem;
}

.close-btn {
  background: none;
  border: none;
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
  padding: 0 8px;
  line-height: 1;
  opacity: 0.8;
  transition: opacity 0.2s;
}

.close-btn:hover {
  opacity: 1;
}

/* Transitions */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(100%);
  opacity: 0;
}
</style>
