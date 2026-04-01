import { type User } from "@cashflow/core";
import { emitValidated } from "@cashflow/core/events";

export interface OnlineUserSnapshot {
  id: string;
  username: string;
  avatar: string | null;
  operatorId: string;
}

class PresenceService {
  // Maps userId -> Set of unique connection IDs
  private activeConnections = new Map<string, Set<string>>();
  // Caches the snapshot
  private onlineUsers = new Map<string, OnlineUserSnapshot>();

  handleConnect(connectionId: string, user: User) {
    const userId = user.id;

    if (!this.activeConnections.has(userId)) {
      this.activeConnections.set(userId, new Set());
    }

    const userConnections = this.activeConnections.get(userId)!;
    userConnections.add(connectionId);

    // Transition: 0 -> 1 (First tab opened)
    if (userConnections.size === 1) {
      const snapshot: OnlineUserSnapshot = {
        id: user.id,
        username: user.displayUsername || user.username || "Unknown",
        avatar: user.avatar,
        operatorId: user.activeOperatorId,
      };

      this.onlineUsers.set(userId, snapshot);

      // Emitting to eventBus automatically pipes this down the SSE streams
      emitValidated("user.online", {
        userId: snapshot.id,
        operatorId: snapshot.operatorId,
        avatar: snapshot.avatar || "",
        username: snapshot.username,
        activeGameSessionId: "",
      });
    }
  }

  handleDisconnect(connectionId: string, user: User) {
    const userId = user.id;
    const userConnections = this.activeConnections.get(userId);

    if (userConnections) {
      userConnections.delete(connectionId);

      // Transition: 1 -> 0 (All tabs closed)
      if (userConnections.size === 0) {
        this.activeConnections.delete(userId);
        this.onlineUsers.delete(userId);

        emitValidated("user.offline", {
          userId: user.id,
          operatorId: user.activeOperatorId,
        });
      }
    }
  }

  getOnlineUsersSnapshot(): OnlineUserSnapshot[] {
    return Array.from(this.onlineUsers.values());
  }
}

export const presenceService = new PresenceService();
