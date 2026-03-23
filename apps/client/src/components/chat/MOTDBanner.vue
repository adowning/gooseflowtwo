<script setup lang="ts">
import { gsap } from "gsap";
import { Ban, Check, Megaphone, X } from "lucide-vue-next";
import { computed, onMounted, ref, watch } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import { useChatStore } from "@/stores/chat.store";

const chatStore = useChatStore();
const authStore = useAuthStore();

const bannerRef = ref<HTMLDivElement | null>(null);
const textareaRef = ref<HTMLTextAreaElement | null>(null);
const isDismissed = ref(false);
const isExpanded = ref(false);
const isEditing = ref(false);
const editContent = ref("");
const isSaving = ref(false);

const motd = computed(() => chatStore.motd);

const isAdmin = computed(() => {
  const roles = authStore.userWithRelations?.roles as string[] | string | undefined;
  if (!roles) return false;

  // Handle both array and JSON-stringified array (Better Auth may serialize as string)
  let parsedRoles: string[];
  if (Array.isArray(roles)) {
    parsedRoles = roles;
  } else if (typeof roles === "string") {
    try {
      parsedRoles = JSON.parse(roles) as string[];
    } catch {
      // Comma-separated fallback
      parsedRoles = roles.split(",").map((r: string) => r.trim());
    }
  } else {
    return false;
  }
  console.log(parsedRoles);
  return parsedRoles.some((r) => r === "admin" || r === "super_admin");
});

const isLongContent = computed(() => {
  return (motd.value?.content.length ?? 0) > 120;
});

const displayContent = computed(() => {
  if (!motd.value) return "";
  if (isExpanded.value || !isLongContent.value) {
    return motd.value.content;
  }
  return motd.value.content.slice(0, 120) + "...";
});

// Dismiss persistence via localStorage
const dismissKey = computed(() => {
  if (!motd.value) return null;
  return `motd-dismissed-${motd.value.content.slice(0, 50)}-${motd.value.updatedAt}`;
});

function checkDismissed() {
  if (!dismissKey.value) return;
  isDismissed.value = localStorage.getItem(dismissKey.value) === "true";
}

function dismiss() {
  if (!dismissKey.value) return;
  localStorage.setItem(dismissKey.value, "true");

  if (bannerRef.value) {
    gsap.to(bannerRef.value, {
      height: 0,
      opacity: 0,
      paddingTop: 0,
      paddingBottom: 0,
      marginTop: 0,
      duration: 0.3,
      ease: "power2.inOut",
      onComplete: () => {
        isDismissed.value = true;
      },
    });
  } else {
    isDismissed.value = true;
  }
}

function toggleExpand() {
  isExpanded.value = !isExpanded.value;
}

function startEdit() {
  editContent.value = motd.value?.content ?? "";
  isEditing.value = true;
  // Focus textarea on next tick
  requestAnimationFrame(() => {
    textareaRef.value?.focus();
    textareaRef.value?.setSelectionRange(editContent.value.length, editContent.value.length);
  });
}

function cancelEdit() {
  isEditing.value = false;
  editContent.value = "";
}

async function saveEdit() {
  const content = editContent.value.trim();
  if (!content || isSaving.value) return;

  isSaving.value = true;
  const success = await chatStore.setMOTD(content);
  isSaving.value = false;

  if (success) {
    isEditing.value = false;
    editContent.value = "";
    // Un-dismiss so the banner shows with new content
    isDismissed.value = false;
  }
}

// Animate in on mount
onMounted(() => {
  checkDismissed();

  if (bannerRef.value && !isDismissed.value) {
    gsap.from(bannerRef.value, {
      height: 0,
      opacity: 0,
      duration: 0.4,
      ease: "power2.out",
      delay: 0.2,
    });
  }
});

// Re-check dismissal when MOTD content changes
watch(
  () => motd.value?.content,
  () => {
    isExpanded.value = false;
    checkDismissed();
  },
);
</script>

<template>
  <!-- Admin empty state: no MOTD but admin can create one -->
  <div v-if="!motd && isAdmin && !isEditing" class="motd-banner motd-empty">
    <div class="motd-icon">
      <Megaphone :size="16" />
    </div>
    <div class="motd-body">
      <div class="motd-label">Message of the Day</div>
      <div class="motd-empty-text">No message set</div>
    </div>
    <button class="motd-action-btn" title="Create MOTD" @click="startEdit">
      <img src="/images/profile/pencil.png" alt="Create MOTD" />
    </button>
  </div>

  <!-- Edit mode -->
  <div v-if="isEditing" ref="bannerRef" class="motd-banner motd-editing">
    <div class="motd-icon">
      <Megaphone :size="16" />
    </div>
    <div class="motd-edit-body">
      <div class="motd-label">Edit Message of the Day</div>
      <textarea
        ref="textareaRef"
        v-model="editContent"
        class="motd-textarea"
        placeholder="Enter message of the day..."
        rows="2"
        maxlength="500"
        @keydown.enter.ctrl="saveEdit"
        @keydown.escape="cancelEdit"
      />
      <div class="motd-edit-footer">
        <span class="motd-edit-hint">Ctrl+Enter to save &middot; Esc to cancel</span>
        <div class="motd-edit-actions">
          <button class="motd-edit-btn motd-edit-cancel" @click="cancelEdit" :disabled="isSaving">
            <Ban :size="12" />
            Cancel
          </button>
          <button
            class="motd-edit-btn motd-edit-save"
            @click="saveEdit"
            :disabled="!editContent.trim() || isSaving"
          >
            <Check :size="12" />
            {{ isSaving ? "Saving..." : "Save" }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Normal display mode -->
  <div v-else-if="motd && !isDismissed" ref="bannerRef" class="motd-banner">
    <div class="motd-icon">
      <Megaphone :size="16" />
    </div>

    <div class="motd-body">
      <div class="motd-label">Message of the Day</div>
      <div
        class="motd-content"
        :class="{ 'cursor-pointer': isLongContent }"
        @click="isLongContent && toggleExpand()"
      >
        {{ displayContent }}
      </div>
      <div v-if="motd.updatedBy" class="motd-meta">
        <span>by {{ motd.updatedBy.username }}</span>
      </div>
    </div>

    <div class="motd-actions">
      <button v-if="isAdmin" class="motd-action-btn" title="Edit MOTD" @click.stop="startEdit">
        <img src="/images/profile/pencil.png" alt="Edit MOTD" />
      </button>
      <button class="motd-action-btn motd-dismiss" title="Dismiss" @click.stop="dismiss">
        <X :size="14" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.motd-banner {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  padding: 0.625rem 0.875rem;
  margin: 0.5rem 0.75rem 0;
  background: linear-gradient(135deg, rgba(114, 6, 181, 0.18), rgba(59, 130, 246, 0.12));
  border: 1px solid rgba(114, 6, 181, 0.25);
  border-radius: 0.75rem;
  overflow: hidden;
}

.motd-empty {
  opacity: 0.6;
  transition: opacity 0.2s ease;
}

.motd-empty:hover {
  opacity: 1;
}

.motd-editing {
  flex-direction: row;
  align-items: flex-start;
}

.motd-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.5rem;
  background: linear-gradient(135deg, rgba(114, 6, 181, 0.35), rgba(59, 130, 246, 0.25));
  color: rgba(255, 255, 255, 0.85);
  margin-top: 0.125rem;
}

.motd-body {
  flex: 1;
  min-width: 0;
}

.motd-label {
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgba(114, 6, 181, 0.8);
  margin-bottom: 0.125rem;
}

.motd-content {
  font-size: 0.8125rem;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.88);
  word-break: break-word;
}

.motd-empty-text {
  font-size: 0.8125rem;
  color: rgba(255, 255, 255, 0.4);
  font-style: italic;
}

.motd-meta {
  margin-top: 0.25rem;
  font-size: 0.6875rem;
  color: rgba(255, 255, 255, 0.4);
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.motd-meta-sep {
  opacity: 0.5;
}

/* Action buttons (edit + dismiss) */
.motd-actions {
  display: flex;
  gap: 0.25rem;
  flex-shrink: 0;
}

.motd-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 0.375rem;
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.35);
  cursor: pointer;
  transition: all 0.15s ease;
  margin-top: 0.125rem;
}

.motd-action-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.7);
}

.motd-dismiss:hover {
  color: rgba(239, 68, 68, 0.8);
}

/* Edit mode styles */
.motd-edit-body {
  flex: 1;
  min-width: 0;
}

.motd-textarea {
  width: 100%;
  margin-top: 0.375rem;
  padding: 0.5rem 0.625rem;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(114, 6, 181, 0.35);
  border-radius: 0.5rem;
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.8125rem;
  line-height: 1.4;
  resize: vertical;
  outline: none;
  transition: border-color 0.2s ease;
  font-family: inherit;
}

.motd-textarea:focus {
  border-color: rgba(114, 6, 181, 0.6);
  box-shadow: 0 0 0 2px rgba(114, 6, 181, 0.15);
}

.motd-textarea::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.motd-edit-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 0.375rem;
  gap: 0.5rem;
}

.motd-edit-hint {
  font-size: 0.625rem;
  color: rgba(255, 255, 255, 0.3);
}

.motd-edit-actions {
  display: flex;
  gap: 0.375rem;
}

.motd-edit-btn {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.625rem;
  border-radius: 0.375rem;
  font-size: 0.6875rem;
  font-weight: 500;
  border: none;
  cursor: pointer;
  transition: all 0.15s ease;
}

.motd-edit-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.motd-edit-cancel {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.6);
}

.motd-edit-cancel:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.8);
}

.motd-edit-save {
  background: linear-gradient(135deg, rgba(114, 6, 181, 0.6), rgba(59, 130, 246, 0.5));
  color: rgba(255, 255, 255, 0.9);
}

.motd-edit-save:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(114, 6, 181, 0.8), rgba(59, 130, 246, 0.7));
}

.cursor-pointer {
  cursor: pointer;
}
</style>
