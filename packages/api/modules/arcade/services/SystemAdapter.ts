import type { User } from "@cashflow/core";
import type { EventEmitter } from "events";

export class SystemAdapter {
  public events: EventEmitter;
  public sessionStorage: unknown[];
  public serverStorage: unknown[];
  public utils: unknown;
  public dbQueue: EventEmitter;
  public timezone: string;

  // State populated by WebSocketServer
  public userId: string | null = null;
  public gameName: string | null = null;
  public user: User | null = null;
  public sessionToken: string | null = null;

  constructor(
    events: EventEmitter,
    sessionStorage: unknown[],
    serverStorage: unknown[],
    utils: unknown,
    dbQueue: EventEmitter,
    timezone: string,
  ) {
    this.events = events;
    this.sessionStorage = sessionStorage;
    this.serverStorage = serverStorage;
    this.utils = utils;
    this.dbQueue = dbQueue;
    this.timezone = timezone;
  }

  public async EndConnection() {
    this.userId = null;
    this.user = null;
  }

  public ClearTicker() {
    // Implementation if needed
  }
}
