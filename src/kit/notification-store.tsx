import type { NotificationViewportOptions } from "./notification-layout";
import { useState, useRef, useCallback, useMemo, type ReactNode } from "react";
import {
  NotificationContext,
  type NotificationInput,
  type NotificationRecord,
} from "./notification-context";
import { NotificationViewport } from "./notification-viewport";
export function NotificationProvider({
  children,
  options,
}: {
  children: ReactNode;
  options?: NotificationViewportOptions;
}) {
  const [viewportOverrides, setViewportOverrides] =
    useState<NotificationViewportOptions>({});
  const viewportOptions = useMemo(
    () => ({ ...options, ...viewportOverrides }),
    [options, viewportOverrides],
  );
  const configureViewport = useCallback(
    (patch: NotificationViewportOptions) =>
      setViewportOverrides((current) => ({ ...current, ...patch })),
    [],
  );
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const latest = useRef(notifications);
  latest.current = notifications;
  const serial = useRef(0);
  const centers = useRef(new Set<string>());
  const [centerCount, setCenterCount] = useState(0);
  const publish = useCallback(
    (input: Omit<NotificationRecord, "createdAt" | "read" | "open">) => {
      if (centers.current.size) input.onDismiss?.();
      setNotifications((current) => [
        ...current.filter((item) => item.id !== input.id),
        {
          ...input,
          createdAt: Date.now(),
          read: false,
          open: centers.current.size === 0,
        },
      ]);
    },
    [],
  );
  const notify = useCallback(
    (input: NotificationInput) => {
      const id = `notification-${++serial.current}`;
      publish({ ...input, id });
      return id;
    },
    [publish],
  );
  const update = useCallback(
    (
      id: string,
      patch: Partial<NotificationInput> & {
        action?: ReactNode;
        className?: string;
      },
    ) => {
      setNotifications((current) =>
        current.some((item) => item.id === id)
          ? current.map((item) =>
              item.id === id ? { ...item, ...patch } : item,
            )
          : current,
      );
    },
    [],
  );
  const close = useCallback((id: string) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === id && item.open ? { ...item, open: false } : item,
      ),
    );
  }, []);
  const dismiss = useCallback(
    (id: string) => {
      latest.current.find((item) => item.id === id)?.onDismiss?.();
      close(id);
    },
    [close],
  );
  const clear = useCallback(() => {
    latest.current
      .filter((item) => item.open)
      .forEach((item) => item.onDismiss?.());
    setNotifications([]);
  }, []);
  const markRead = useCallback(
    (id: string) =>
      setNotifications((current) =>
        current.map((item) =>
          item.id === id && !item.read ? { ...item, read: true } : item,
        ),
      ),
    [],
  );
  const activateCenter = useCallback((id: string) => {
    centers.current.add(id);
    setCenterCount(centers.current.size);
    latest.current
      .filter((item) => item.open)
      .forEach((item) => item.onDismiss?.());
    setNotifications((current) =>
      current.map((item) => (item.open ? { ...item, open: false } : item)),
    );
  }, []);
  const deactivateCenter = useCallback((id: string) => {
    centers.current.delete(id);
    setCenterCount(centers.current.size);
  }, []);
  const store = useMemo(
    () => ({
      viewportOptions,
      configureViewport,
      centerCount,
      notifications,
      notify,
      publish,
      update,
      dismiss,
      close,
      clear,
      markRead,
      activateCenter,
      deactivateCenter,
    }),
    [
      viewportOptions,
      configureViewport,
      centerCount,
      notifications,
      notify,
      publish,
      update,
      dismiss,
      close,
      clear,
      markRead,
      activateCenter,
      deactivateCenter,
    ],
  );
  return (
    <NotificationContext.Provider value={store}>
      {children}
      <NotificationViewport {...viewportOptions} />
    </NotificationContext.Provider>
  );
}
