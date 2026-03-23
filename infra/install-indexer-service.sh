#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICE_FILE="$SCRIPT_DIR/cashflow-indexer.service"
SYSTEMD_DIR="$HOME/.config/systemd/user"
SERVICE_NAME="cashflow-indexer.service"

# Ensure user systemd is running
export XDG_RUNTIME_DIR="/run/user/$(id -u)"
if [ ! -d "$XDG_RUNTIME_DIR" ]; then
    echo "Error: user runtime dir not found. Is systemd --user running?"
    exit 1
fi

case "${1:-install}" in
    install)
        echo "Installing $SERVICE_NAME..."
        mkdir -p "$SYSTEMD_DIR"
        cp "$SERVICE_FILE" "$SYSTEMD_DIR/$SERVICE_NAME"
        
        # Reload systemd user daemon
        systemctl --user daemon-reload
        systemctl --user enable "$SERVICE_NAME"
        systemctl --user start "$SERVICE_NAME"
        
        echo "Service installed and started."
        echo "  Status: systemctl --user status $SERVICE_NAME"
        echo "  Logs:   journalctl --user -u $SERVICE_NAME -f"
        echo "  Stop:   systemctl --user stop $SERVICE_NAME"
        ;;
    
    uninstall)
        echo "Uninstalling $SERVICE_NAME..."
        systemctl --user stop "$SERVICE_NAME" 2>/dev/null || true
        systemctl --user disable "$SERVICE_NAME" 2>/dev/null || true
        rm -f "$SYSTEMD_DIR/$SERVICE_NAME"
        systemctl --user daemon-reload
        echo "Service uninstalled."
        ;;
    
    status)
        systemctl --user status "$SERVICE_NAME" || true
        ;;
    
    logs)
        journalctl --user -u "$SERVICE_NAME" -f --no-pager
        ;;
    
    restart)
        systemctl --user restart "$SERVICE_NAME"
        echo "Service restarted."
        ;;
    
    *)
        echo "Usage: $0 {install|uninstall|status|logs|restart}"
        exit 1
        ;;
esac
