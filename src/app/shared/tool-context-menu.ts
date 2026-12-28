import { Router } from '@angular/router';
import { copyToClipboard } from './clipboard';
import { ContextMenuItem, ContextMenuService } from './context-menu.service';
import type { ToolNavEntry } from './tool-catalog-nav';
import { HandoffTarget, ToolHandoffService } from './tool-handoff';

export interface ToolNavContextMenuParams {
  event: MouseEvent;
  ctxMenu: ContextMenuService;
  router: Router;
  tool: Pick<ToolNavEntry, 'label' | 'path' | 'icon'>;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
  onHideTool?: () => void;
  onOpenGuide?: () => void;
  onNavigate?: () => void;
}

/** Builds a standardized single-level "Send to..." submenu matching tool SendTo targets. */
export function buildSendToSubmenu(
  handoff: ToolHandoffService | null | undefined,
  targets: HandoffTarget[],
  getPayload: () => string,
  disabledReason = 'Generate or enter content first'
): ContextMenuItem {
  const payload = getPayload();
  const hasPayload = Boolean(payload && payload.trim().length > 0);
  const canSend = Boolean(handoff) && targets.length > 0 && hasPayload;

  return {
    label: 'Send to…',
    icon: 'shortcut',
    disabled: !canSend,
    disabledReason: !hasPayload ? disabledReason : undefined,
    children: targets.map(t => ({
      label: t.label,
      icon: t.icon,
      action: () => handoff?.send(t.path, getPayload()),
    })),
  };
}

/** Opens a navigation and bookmarking context menu for a sidebar link or hub tool card. */
export function openToolNavContextMenu(params: ToolNavContextMenuParams): void {
  const {
    event,
    ctxMenu,
    router,
    tool,
    isFavorite,
    onToggleFavorite,
    isPinned,
    onTogglePin,
    onHideTool,
    onOpenGuide,
    onNavigate,
  } = params;

  const cleanPath = tool.path.replace(/^\/+/, '');
  const fullUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}#/${cleanPath}`
      : `#/${cleanPath}`;

  const items: ContextMenuItem[] = [
    {
      label: 'Open Tool',
      icon: tool.icon || 'open_in_new',
      shortcut: 'Click',
      action: () => {
        onNavigate?.();
        void router.navigateByUrl('/' + cleanPath);
      },
    },
    {
      label: 'Open in New Tab',
      icon: 'open_in_new',
      action: () => {
        if (typeof window !== 'undefined') {
          window.open(fullUrl, '_blank', 'noopener');
        }
      },
    },
    { kind: 'separator' },
  ];

  if (onTogglePin) {
    items.push({
      label: isPinned ? 'Unpin from Top' : 'Pin to Top',
      icon: 'push_pin',
      checked: !!isPinned,
      action: onTogglePin,
    });
  }

  items.push({
    label: isFavorite ? 'Remove from Favorites' : 'Add to Favorites',
    icon: 'star',
    checked: isFavorite,
    action: onToggleFavorite,
  });

  if (onOpenGuide) {
    items.push({
      label: 'Open Tool Guide',
      icon: 'help_outline',
      action: () => {
        onNavigate?.();
        void router.navigateByUrl('/' + cleanPath).then(() => onOpenGuide());
      },
    });
  }

  items.push(
    { kind: 'separator' },
    {
      label: 'Copy Tool URL',
      icon: 'link',
      action: () => void copyToClipboard(fullUrl),
    },
    {
      label: 'Copy Markdown Link',
      icon: 'markdown',
      action: () => void copyToClipboard(`[${tool.label}](${fullUrl})`),
    },
    {
      label: 'Copy Route Path',
      icon: 'route',
      action: () => void copyToClipboard(`/${cleanPath}`),
    }
  );

  if (onHideTool) {
    items.push(
      { kind: 'separator' },
      {
        label: 'Hide from Sidebar & Hub',
        icon: 'visibility_off',
        danger: true,
        action: onHideTool,
      }
    );
  }

  ctxMenu.open(event, {
    title: tool.label,
    items,
  });
}
