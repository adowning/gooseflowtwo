import type { EventPayloads } from "@cashflow/core/events";
import { defineStore } from "pinia";
import { computed, readonly, ref, shallowRef } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { apiClient } from "@/libs/orpc";
import { useAuthStore } from "./auth.store";
import { useNotificationStore } from "./notification.store";

// =============================================================================
// TYPES
// =============================================================================

export interface ChatTab {
  id: string;
  type: "channel" | "dm";
  name: string;
  icon?: string;
}

export interface TabItem {
  id: string;
  type: "channel" | "dm";
  name: string;
}

export interface ChatSender {
  id: string;
  username: string;
  avatar: string | null;
}

export interface ChatMessage {
  id: string;
  channelId: string | null;
  channelType: "channel" | "dm";
  dmKey: string | null;
  senderId: string;
  sender: ChatSender | null;
  content: string;
  createdAt: Date;
  isDeleted: boolean;
}

export interface ChatChannel {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface DMListItem {
  dmKey: string;
  targetUserId: string;
  targetUser: ChatSender | null;
  lastMessage: string;
  lastMessageAt: Date;
  unreadCount: number;
}

export interface BlockedUser {
  id: string;
  username: string;
  avatar: string | null;
}

export interface Ban {
  id: string;
  userId: string;
  user: { id: string; username: string; avatar: string | null } | null;
  bannedBy: string;
  bannedByUser: { id: string; username: string; avatar: string | null } | null;
  reason: string | null;
  expiresAt: Date | null;
  isActive: boolean;
  createdAt: Date;
}

export interface MOTD {
  content: string;
  updatedAt: Date;
  updatedBy: { id: string; username: string } | null;
}

export interface PaginationState {
  cursor: string | undefined;
  hasMore: boolean;
  isLoading: boolean;
}

// =============================================================================
// STORE
// =============================================================================

export const useChatStore = defineStore(
  "chat",
  () => {
    const eventManager = useEventManager();
    const notificationStore = useNotificationStore();
    const authStore = useAuthStore();

    // ==========================================================================
    // STATE
    // ==========================================================================

    // Tabs (channels + DMs)
    const channels = shallowRef<ChatChannel[]>([]);
    const dmList = shallowRef<DMListItem[]>([]);
    const activeTabId = ref<string>("en"); // Default to English channel

    // Messages for the active tab
    const currentMessages = ref<ChatMessage[]>([]);
    const messageMap = shallowRef<Map<string, ChatMessage>>(new Map());

    // Pagination state
    const pagination = ref<Record<string, PaginationState>>({});

    // Loading states
    const isLoading = ref(false);
    const isSending = ref(false);
    const isInitializing = ref(false);

    // MOTD
    const motd = shallowRef<MOTD | null>(null);

    // Blocking
    const blockedUsers = shallowRef<BlockedUser[]>([]);
    const bans = shallowRef<Ban[]>([]);
    const blockedUserIds = computed(() => new Set(blockedUsers.value.map((u) => u.id)));

    // UI state
    const isChatOpen = ref(false);
    const unreadCounts = ref<Record<string, number>>({});

    // ==========================================================================
    // GETTERS
    // ==========================================================================

    const activeTab = computed<ChatTab | undefined>(() => {
      const channel = channels.value.find((c) => c.id === activeTabId.value);
      if (channel) {
        return {
          id: channel.id,
          type: "channel" as const,
          name: channel.name,
        };
      }

      const dm = dmList.value.find((d) => d.dmKey === activeTabId.value);
      if (dm) {
        return {
          id: dm.dmKey,
          type: "dm" as const,
          name: dm.targetUser?.username || "Unknown",
        };
      }

      return undefined;
    });

    const activePagination = computed<PaginationState>(() => {
      return (
        pagination.value[activeTabId.value] || {
          cursor: undefined,
          hasMore: false,
          isLoading: false,
        }
      );
    });

    const canLoadMore = computed(() => {
      const pag = pagination.value[activeTabId.value];
      return pag ? pag.hasMore && !pag.isLoading : false;
    });

    const isBlocked = computed(() => (userId: string) => blockedUserIds.value.has(userId));

    const getUnreadCount = computed(() => (tabId: string) => unreadCounts.value[tabId] || 0);

    const totalUnread = computed(() => {
      return Object.values(unreadCounts.value).reduce((sum, count) => sum + count, 0);
    });

    // Combined tabs for component consumption
    const tabs = computed<TabItem[]>(() => {
      const channelTabs: TabItem[] = channels.value.map((c) => ({
        id: c.id,
        type: "channel" as const,
        name: c.name,
      }));
      const dmTabs: TabItem[] = dmList.value.map((dm) => ({
        id: dm.dmKey,
        type: "dm" as const,
        name: dm.targetUser?.username || "Unknown",
      }));
      return [...channelTabs, ...dmTabs];
    });

    // Component-expected aliases
    const currentHasMore = computed(() => canLoadMore.value);
    const isLoadingMore = computed(() => {
      const pag = pagination.value[activeTabId.value];
      return pag ? pag.isLoading : false;
    });

    // ==========================================================================
    // ACTIONS - Initialization
    // ==========================================================================

    async function initializeChat(): Promise<void> {
      if (isInitializing.value) return;
      if (!authStore.isAuthenticated) return;

      isInitializing.value = true;

      try {
        // Load channels, DMs, blocked users, and MOTD in parallel
        const [channelsResult, dmsResult, blockedResult, motdResult] = await Promise.all([
          fetchChannels(),
          fetchDMList(),
          fetchBlockedUsers(),
          fetchMOTD().catch(() => null), // MOTD is non-critical
        ]);

        channels.value = channelsResult;
        dmList.value = dmsResult;
        blockedUsers.value = blockedResult;
        if (motdResult) {
          motd.value = motdResult;
        }

        // Auto-select Testing/Beta channel if current active tab doesn't exist
        const currentTabExists = channelsResult.some((c) => c.id === activeTabId.value);
        if (!currentTabExists) {
          const testingBetaChannel = channelsResult.find(
            (c) =>
              c.name.toLowerCase().includes("testing") || c.name.toLowerCase().includes("beta"),
          );
          if (testingBetaChannel) {
            activeTabId.value = testingBetaChannel.id;
          } else if (channelsResult.length > 0) {
            // Fall back to first available channel
            activeTabId.value = channelsResult[0]!.id;
          }
        }

        // Set up event listener for real-time messages
        eventManager.on("chat.message", handleChatMessage);

        // Load initial messages for active tab
        await fetchHistory();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to initialize chat";
        notificationStore.addNotification("error", message);
      } finally {
        isInitializing.value = false;
      }
    }

    // ==========================================================================
    // ACTIONS - Tab Management
    // ==========================================================================

    async function setActiveTab(tabId: string): Promise<void> {
      if (activeTabId.value === tabId) return;

      activeTabId.value = tabId;

      // Clear messages for the new tab
      currentMessages.value = [];
      messageMap.value = new Map();

      // Clear unread count for this tab
      if (unreadCounts.value[tabId]) {
        delete unreadCounts.value[tabId];
      }

      // Load messages for the new tab
      await fetchHistory();
    }

    function setChatOpen(isOpen: boolean): void {
      isChatOpen.value = isOpen;
    }

    // ==========================================================================
    // ACTIONS - API Calls
    // ==========================================================================

    async function fetchChannels(): Promise<ChatChannel[]> {
      try {
        const result = (await apiClient.chat.channels()) as Array<{
          id: string;
          name: string;
          description: string | null;
          isActive: boolean;
        }>;
        return result.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          isActive: c.isActive,
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch channels";
        notificationStore.addNotification("error", message);
        return [];
      }
    }

    async function fetchDMList(): Promise<DMListItem[]> {
      try {
        const result = (await apiClient.chat["dm.list"]()) as Array<{
          dmKey: string;
          targetUserId: string;
          targetUser: {
            id: string;
            username: string;
            avatar: string | null;
          } | null;
          lastMessage: string;
          lastMessageAt: string | Date;
          unreadCount: number;
        }>;
        return result.map((dm) => ({
          dmKey: dm.dmKey,
          targetUserId: dm.targetUserId,
          targetUser: dm.targetUser,
          lastMessage: dm.lastMessage,
          lastMessageAt: new Date(dm.lastMessageAt),
          unreadCount: dm.unreadCount,
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch DMs";
        notificationStore.addNotification("error", message);
        return [];
      }
    }

    async function fetchHistory(targetTabId?: string): Promise<void> {
      // If targetTabId provided, use it directly; otherwise use active tab
      let effectiveTabId: string;
      let tabType: "channel" | "dm";

      if (targetTabId) {
        effectiveTabId = targetTabId;
        // Determine type from the ID format (DMs start with "dm:")
        tabType = effectiveTabId.startsWith("dm:") ? "dm" : "channel";
      } else {
        const tab = activeTab.value;
        if (!tab) return;
        effectiveTabId = tab.id;
        tabType = tab.type;
      }

      pagination.value[effectiveTabId] = {
        cursor: undefined,
        hasMore: true,
        isLoading: true,
      };
      isLoading.value = true;

      try {
        type HistoryResult = {
          messages: Array<{
            id: string;
            channelId: string | null;
            channelType: "channel" | "dm";
            dmKey: string | null;
            senderId: string;
            sender: {
              id: string;
              username: string;
              avatar: string | null;
            } | null;
            content: string;
            createdAt: string | Date;
            isDeleted: boolean;
          }>;
          nextCursor: string | undefined;
          hasMore: boolean;
        };
        const result = (
          tabType === "dm"
            ? await apiClient.chat["dm.history"]({
                dmKey: effectiveTabId,
                limit: 50,
              })
            : await apiClient.chat.history({
                channelId: effectiveTabId,
                limit: 50,
              })
        ) as HistoryResult;

        const messages = result.messages.map((m) => ({
          id: m.id,
          channelId: m.channelId,
          channelType: m.channelType,
          dmKey: m.dmKey,
          senderId: m.senderId,
          sender: m.sender,
          content: m.content,
          createdAt: new Date(m.createdAt),
          isDeleted: m.isDeleted,
        }));

        // Messages come in descending order (newest first), but we want oldest first for display
        // Reverse to get chronological order for initial load
        currentMessages.value = messages.reverse();

        // Update message map for deduplication
        const newMap = new Map<string, ChatMessage>();
        for (const msg of currentMessages.value) {
          newMap.set(msg.id, msg);
        }
        messageMap.value = newMap;

        pagination.value[effectiveTabId] = {
          cursor: result.nextCursor,
          hasMore: result.hasMore,
          isLoading: false,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch messages";
        notificationStore.addNotification("error", message);
      } finally {
        isLoading.value = false;
        const pag = pagination.value[effectiveTabId];
        if (pag) pag.isLoading = false;
      }
    }

    async function fetchDmHistory(dmKey: string): Promise<void> {
      if (activeTabId.value !== dmKey) {
        activeTabId.value = dmKey;
      }

      await fetchHistory();
    }

    async function loadMore(): Promise<void> {
      const tab = activeTab.value;
      if (!tab || !canLoadMore.value || isLoading.value) return;

      const tabId = tab.id;
      const pag = pagination.value[tabId];
      if (!pag || !pag.cursor) return;

      // Store reference for later use
      const currentPag = pag;
      currentPag.isLoading = true;
      isLoading.value = true;

      try {
        const isDM = tab.type === "dm";
        type HistoryResult = {
          messages: Array<{
            id: string;
            channelId: string | null;
            channelType: "channel" | "dm";
            dmKey: string | null;
            senderId: string;
            sender: {
              id: string;
              username: string;
              avatar: string | null;
            } | null;
            content: string;
            createdAt: string | Date;
            isDeleted: boolean;
          }>;
          nextCursor: string | undefined;
          hasMore: boolean;
        };
        const result = (
          isDM
            ? await apiClient.chat["dm.history"]({
                dmKey: tabId,
                cursor: currentPag.cursor,
                limit: 50,
              })
            : await apiClient.chat.history({
                channelId: tabId,
                cursor: currentPag.cursor,
                limit: 50,
              })
        ) as HistoryResult;

        const newMessages = result.messages.map((m) => ({
          id: m.id,
          channelId: m.channelId,
          channelType: m.channelType,
          dmKey: m.dmKey,
          senderId: m.senderId,
          sender: m.sender,
          content: m.content,
          createdAt: new Date(m.createdAt),
          isDeleted: m.isDeleted,
        }));

        // Prepend older messages to the beginning of the array
        // newMessages is in descending order (newest first), so reverse it
        currentMessages.value = [...newMessages.reverse(), ...currentMessages.value];

        // Update message map
        for (const msg of newMessages) {
          messageMap.value.set(msg.id, msg);
        }

        pagination.value[tabId] = {
          cursor: result.nextCursor,
          hasMore: result.hasMore,
          isLoading: false,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to load more messages";
        notificationStore.addNotification("error", message);
      } finally {
        isLoading.value = false;
        const finalPag = pagination.value[tabId];
        if (finalPag) {
          finalPag.isLoading = false;
        }
      }
    }

    async function sendMessage(content: string): Promise<boolean> {
      const tab = activeTab.value;
      if (!tab || !content.trim() || isSending.value) return false;

      const tabId = tab.id;
      isSending.value = true;

      // Optimistic update - create a temporary message
      const currentUser = authStore.userWithRelations;
      const optimisticMessage: ChatMessage = {
        id: `temp-${Date.now()}`,
        channelId: tab.type === "channel" ? tabId : null,
        channelType: tab.type,
        dmKey: tab.type === "dm" ? tabId : null,
        senderId: currentUser?.id || "",
        sender: currentUser
          ? {
              id: currentUser.id,
              username: currentUser.username,
              avatar: currentUser.avatar || null,
            }
          : null,
        content: content.trim(),
        createdAt: new Date(),
        isDeleted: false,
      };

      // Add to messages immediately for UI feedback
      currentMessages.value.push(optimisticMessage);
      messageMap.value.set(optimisticMessage.id, optimisticMessage);

      try {
        const result =
          tab.type === "dm"
            ? await apiClient.chat["dm.send"]({
                targetUserId: extractUserIdFromDmKey(tabId, currentUser?.id || ""),
                content: content.trim(),
              })
            : await apiClient.chat.send({
                channelId: tabId,
                channelType: "channel",
                content: content.trim(),
              });

        const realMessageResult = result as ChatMessage;

        // If the real message hasn't been added yet (by SSE), replace the optimistic one
        const index = currentMessages.value.findIndex((m) => m.id === optimisticMessage.id);
        if (index !== -1) {
          if (messageMap.value.has(realMessageResult.id)) {
            // SSE already added it, just remove the optimistic one
            currentMessages.value.splice(index, 1);
          } else {
            // Replace optimistic with real
            const realMessage: ChatMessage = {
              ...realMessageResult,
              createdAt: new Date(realMessageResult.createdAt),
            };
            currentMessages.value[index] = realMessage;
            messageMap.value.set(realMessage.id, realMessage);
          }
          // Cleanup old temp ID from map
          messageMap.value.delete(optimisticMessage.id);
        }

        return true;
      } catch (error) {
        // Remove optimistic message on error
        const index = currentMessages.value.findIndex((m) => m.id === optimisticMessage.id);
        if (index !== -1) {
          currentMessages.value.splice(index, 1);
          messageMap.value.delete(optimisticMessage.id);
        }

        const message = error instanceof Error ? error.message : "Failed to send message";
        notificationStore.addNotification("error", message);
        return false;
      } finally {
        isSending.value = false;
      }
    }

    async function startDM(targetUserId: string): Promise<string | null> {
      try {
        const result = await apiClient.chat["dm.start"]({ targetUserId });
        const dmKey = result.dmKey;

        // Refresh DM list to include the new DM
        dmList.value = await fetchDMList();

        // Set as active tab
        await setActiveTab(dmKey);

        return dmKey;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to start DM";
        notificationStore.addNotification("error", message);
        return null;
      }
    }

    async function sendDM(targetUserId: string, content: string): Promise<boolean> {
      if (!content.trim() || isSending.value) return false;

      isSending.value = true;

      try {
        await apiClient.chat["dm.send"]({
          targetUserId,
          content: content.trim(),
        });

        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to send DM";
        notificationStore.addNotification("error", message);
        return false;
      } finally {
        isSending.value = false;
      }
    }

    // ==========================================================================
    // ACTIONS - Blocking
    // ==========================================================================

    async function fetchBlockedUsers(): Promise<BlockedUser[]> {
      try {
        const result = await apiClient.chat.blocked();
        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch blocked users";
        notificationStore.addNotification("error", message);
        return [];
      }
    }

    async function blockUser(targetUserId: string): Promise<boolean> {
      try {
        await apiClient.chat.block({ targetUserId });

        // Refresh blocked list
        blockedUsers.value = await fetchBlockedUsers();

        notificationStore.addNotification("success", "User blocked");
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to block user";
        notificationStore.addNotification("error", message);
        return false;
      }
    }

    async function unblockUser(targetUserId: string): Promise<boolean> {
      try {
        await apiClient.chat.unblock({ targetUserId });

        // Refresh blocked list
        blockedUsers.value = await fetchBlockedUsers();

        notificationStore.addNotification("success", "User unblocked");
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to unblock user";
        notificationStore.addNotification("error", message);
        return false;
      }
    }
    // ==========================================================================
    // ACTIONS - Ban (Admin only)
    // ==========================================================================

    async function listBans(): Promise<Ban[]> {
      try {
        const result = (await apiClient.chat.bans()) as Array<{
          id: string;
          userId: string;
          user: { id: string; username: string; avatar: string | null } | null;
          bannedBy: string;
          bannedByUser: {
            id: string;
            username: string;
            avatar: string | null;
          } | null;
          reason: string | null;
          expiresAt: string | Date | null;
          isActive: boolean;
          createdAt: string | Date;
        }>;
        const bansList = result.map((b) => ({
          id: b.id,
          userId: b.userId,
          user: b.user,
          bannedBy: b.bannedBy,
          bannedByUser: b.bannedByUser,
          reason: b.reason,
          expiresAt: b.expiresAt ? new Date(b.expiresAt) : null,
          isActive: b.isActive,
          createdAt: new Date(b.createdAt),
        }));
        bans.value = bansList;
        return bansList;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch bans";
        notificationStore.addNotification("error", message);
        return [];
      }
    }

    async function banUser(userId: string, reason?: string, duration?: number): Promise<boolean> {
      try {
        await apiClient.chat.ban({ userId, reason, duration });

        // Refresh bans list
        await listBans();

        notificationStore.addNotification("success", "User banned");
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to ban user";
        notificationStore.addNotification("error", message);
        return false;
      }
    }

    async function unbanUser(userId: string): Promise<boolean> {
      try {
        await apiClient.chat.unban({ userId });

        // Refresh bans list
        await listBans();

        notificationStore.addNotification("success", "User unbanned");
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to unban user";
        notificationStore.addNotification("error", message);
        return false;
      }
    }

    // ==========================================================================
    // ACTIONS - MOTD
    // ==========================================================================

    async function fetchMOTD(): Promise<MOTD | null> {
      try {
        const result = await apiClient.chat["motd.get"]();
        if (!result) return null;

        return {
          content: result.content,
          updatedAt: new Date(result.updatedAt),
          updatedBy: result.updatedBy ?? null,
        };
      } catch {
        return null;
      }
    }

    async function setMOTD(content: string): Promise<boolean> {
      try {
        await apiClient.chat["motd.set"]({ content });

        // Refresh MOTD
        const updated = await fetchMOTD();
        if (updated) {
          motd.value = updated;
        }

        notificationStore.addNotification("success", "MOTD updated");
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update MOTD";
        notificationStore.addNotification("error", message);
        return false;
      }
    }

    // ==========================================================================
    // EVENT HANDLERS
    // ==========================================================================

    function handleChatMessage(payload: EventPayloads["chat.message"]): void {
      const newMessage: ChatMessage = {
        id: payload.messageId,
        channelId: payload.channelId,
        channelType: payload.channelType,
        dmKey: payload.dmKey,
        senderId: payload.senderId,
        sender: {
          id: payload.senderId,
          username: payload.senderUsername,
          avatar: payload.senderAvatar,
        },
        content: payload.content,
        createdAt: new Date(payload.createdAt),
        isDeleted: false,
      };

      // Check if this message belongs to the active tab
      const tab = activeTab.value;
      if (!tab) return;

      const belongsToTab =
        (tab.type === "channel" &&
          payload.channelType === "channel" &&
          payload.channelId === tab.id) ||
        (tab.type === "dm" && payload.channelType === "dm" && payload.dmKey === tab.id);

      if (belongsToTab) {
        // Check for duplicate
        if (messageMap.value.has(newMessage.id)) {
          // Replace optimistic message with real one
          const index = currentMessages.value.findIndex((m) => m.id === newMessage.id);
          if (index !== -1) {
            currentMessages.value[index] = newMessage;
          }
          return;
        }

        // If it's from me, check for an optimistic message to replace
        if (newMessage.senderId === authStore.userWithRelations?.id) {
          const optimisticIndex = currentMessages.value.findIndex(
            (m) => m.id.startsWith("temp-") && m.content === newMessage.content,
          );
          if (optimisticIndex !== -1) {
            // Remove temp from map
            messageMap.value.delete(currentMessages.value[optimisticIndex]!.id);
            // Replace with real
            currentMessages.value[optimisticIndex] = newMessage;
            messageMap.value.set(newMessage.id, newMessage);
            return;
          }
        }

        // Add to message map
        messageMap.value.set(newMessage.id, newMessage);

        // Check if sender is blocked
        if (blockedUserIds.value.has(newMessage.senderId)) {
          return;
        }

        // Append to current messages
        currentMessages.value.push(newMessage);

        // Keep message limit in check (remove oldest if over 500)
        if (currentMessages.value.length > 500) {
          const removed = currentMessages.value.shift();
          if (removed) {
            messageMap.value.delete(removed.id);
          }
        }
      } else {
        // Message for a different tab - increment unread count
        const tabId = payload.channelType === "dm" ? payload.dmKey : payload.channelId;
        if (tabId) {
          unreadCounts.value[tabId] = (unreadCounts.value[tabId] || 0) + 1;
        }
      }

      // Update DM list if this is a DM message
      if (payload.channelType === "dm") {
        const dm = dmList.value.find((d) => d.dmKey === payload.dmKey);
        if (dm) {
          dm.lastMessage = payload.content;
          dm.lastMessageAt = new Date(payload.createdAt);
        } else if (payload.dmKey) {
          // New DM - refresh the list
          fetchDMList();
        }
      }
    }

    // ==========================================================================
    // HELPERS
    // ==========================================================================

    function extractUserIdFromDmKey(dmKey: string, currentUserId: string): string {
      const parts = dmKey.replace("dm:", "").split(":");
      return parts.find((p) => p !== currentUserId) || "";
    }

    // ==========================================================================
    // LEGACY COMPATIBILITY (for smooth migration)
    // ==========================================================================

    // Keep some legacy getters for backward compatibility during migration
    const room = computed(() => activeTabId.value);
    const messages = computed(() => ({
      data: currentMessages.value,
      loading: isLoading.value,
    }));

    function setRoom(newRoom: string): void {
      setActiveTab(newRoom);
    }

    function setLoading(value: boolean): void {
      isLoading.value = value;
    }

    function clearMessages(): void {
      currentMessages.value = [];
      messageMap.value = new Map();
    }

    // ==========================================================================
    // RETURN
    // ==========================================================================

    return {
      // State (readonly)
      channels: readonly(channels),
      dmList: readonly(dmList),
      activeTabId: readonly(activeTabId),
      currentMessages: readonly(currentMessages),
      isLoading: readonly(isLoading),
      isSending: readonly(isSending),
      isInitializing: readonly(isInitializing),
      motd: readonly(motd),
      blockedUsers: readonly(blockedUsers),
      bans: readonly(bans),
      isChatOpen: readonly(isChatOpen),
      unreadCounts: readonly(unreadCounts),
      pagination: readonly(pagination),

      // Getters (computed)
      activeTab: readonly(activeTab),
      activePagination: readonly(activePagination),
      canLoadMore: readonly(canLoadMore),
      isBlocked: readonly(isBlocked),
      getUnreadCount: readonly(getUnreadCount),
      totalUnread: readonly(totalUnread),
      tabs: readonly(tabs),
      currentHasMore: readonly(currentHasMore),
      isLoadingMore: readonly(isLoadingMore),

      // Actions - Initialization
      initializeChat,

      // Actions - Tab Management
      setActiveTab,
      setChatOpen,

      // Actions - Message Operations
      fetchHistory,
      fetchDmHistory,
      loadMore,
      sendMessage,

      // Actions - DM Operations
      startDM,
      sendDM,
      fetchDMList,

      // Actions - Blocking
      blockUser,
      unblockUser,
      fetchBlockedUsers,
      // Actions - Ban (Admin)
      listBans,
      banUser,
      unbanUser,

      // Actions - MOTD
      fetchMOTD,
      setMOTD,

      // Legacy compatibility (will be removed after migration)
      room,
      messages,
      setRoom,
      setLoading,
      clearMessages,
    };
  },
  {
    persist: {
      storage: localStorage,
      key: "chat-store",
      pick: ["activeTabId", "isChatOpen"],
    },
  },
);
