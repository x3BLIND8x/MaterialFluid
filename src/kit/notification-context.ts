import type { NotificationViewportOptions } from "./notification-layout";
import { createContext, useContext, type ReactNode, type Ref } from "react";
import type { IconName } from "./icon-names";
import type { ComponentSize } from "./appearance";
export interface NotificationAction {
  label: string;
  icon?: IconName;
  onClick: () => void | Promise<void>;
}
export interface NotificationInput {
  size?: ComponentSize;
  title: string;
  description?: string;
  image?: { src: string; alt: string };
  actions?: NotificationAction[];
  onReply?: (message: string) => void | Promise<void>;
  duration?: number;
  dismissible?: boolean;
  closeLabel?: string;
}
export interface NotificationRecord extends NotificationInput {
  id: string;
  createdAt: number;
  read: boolean;
  open: boolean;
  action?: ReactNode;
  className?: string;
  rootRef?: Ref<HTMLLIElement>;
  onDismiss?: () => void;
}
export type Store = {
  viewportOptions: NotificationViewportOptions;
  configureViewport: (options: NotificationViewportOptions) => void;
  centerCount: number;
  notifications: NotificationRecord[];
  notify: (notification: NotificationInput) => string;
  publish: (
    notification: Omit<NotificationRecord, "createdAt" | "read" | "open">,
  ) => void;
  update: (
    id: string,
    patch: Partial<NotificationInput> & {
      action?: ReactNode;
      className?: string;
    },
  ) => void;
  dismiss: (id: string) => void;
  close: (id: string) => void;
  clear: () => void;
  markRead: (id: string) => void;
  activateCenter: (id: string) => void;
  deactivateCenter: (id: string) => void;
};
export const NotificationContext = createContext<Store | null>(null);
export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("Notifications require MaterialFluidProvider.");
  return context;
}
