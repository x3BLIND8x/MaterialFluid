import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  useImperativeHandle,
  type ReactNode,
  type Ref,
} from "react";
import { useAppearanceProps, type AppearanceProps } from "./appearance";
import { useNotifications, type NotificationInput } from "./notifications";
import { useControllable, setRef } from "./utils";
import type {NotificationPosition} from './notification-layout';

export interface ToastHandle {
  readonly element: HTMLLIElement | null;
  show(): void;
  hide(): void;
  isOpen(): boolean;
  setTitle(value: string): void;
  setDescription(value: string): void;
  setDuration(value: number): void;
}
export interface ToastProps extends AppearanceProps, NotificationInput {
  /** Positions the shared floating notification stack. */
  position?: NotificationPosition;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  action?: ReactNode;
  className?: string;
  /** Controller remains available while hidden; ref retains its native LI contract. */
  apiRef?: Ref<ToastHandle>;
  dismissible?: boolean;
  closeLabel?: string;
}
export const Toast = forwardRef<HTMLLIElement, ToastProps>(
  function Toast(rawProps, ref) {
    const {
      open,
      apiRef,
      size,
      dismissible = true,
      closeLabel,
      defaultOpen = true,
      onOpenChange,
      className,
      title,
      description,
      duration = 5000,
      action,
      image,
      actions,
      onReply,
      position,
    } = useAppearanceProps({ ...rawProps, variant: "outline" }, {preserveSize:true});
    const [patch, setPatch] = useState<
      Partial<Pick<NotificationInput, "title" | "description" | "duration">>
    >({});
    const node = useRef<HTMLLIElement | null>(null);
    const rootRef = useRef<Ref<HTMLLIElement>>(null);
    rootRef.current = ref;
    const attach = useRef((element: HTMLLIElement | null) => {
      node.current = element;
      setRef(rootRef.current, element);
    }).current;
    const previous = useRef({ title, description, duration });
    useEffect(() => {
      const before = previous.current;
      previous.current = { title, description, duration };
      setPatch((current) => {
        const next = { ...current };
        if (before.title !== title) delete next.title;
        if (before.description !== description) delete next.description;
        if (before.duration !== duration) delete next.duration;
        return Object.keys(next).length === Object.keys(current).length
          ? current
          : next;
      });
    }, [title, description, duration]);
    const [visible, setVisible] = useControllable(
      open,
      defaultOpen,
      onOpenChange,
    );
    const requested = useRef(visible);
    requested.current = visible;
    useImperativeHandle(
      apiRef,
      () => ({
        get element() {
          return node.current;
        },
        show() {
          setVisible(true);
        },
        hide() {
          setVisible(false);
        },
        isOpen() {
          return requested.current;
        },
        setTitle(title) {
          setPatch((current) => ({ ...current, title }));
        },
        setDescription(description) {
          setPatch((current) => ({ ...current, description }));
        },
        setDuration(duration) {
          if (Number.isFinite(duration) && duration >= 0)
            setPatch((current) => ({ ...current, duration }));
        },
      }),
      [setVisible],
    );
    const id = useId();
    const { publish, close, update, configureViewport } = useNotifications();
    useEffect(() => {if(position)configureViewport({position});}, [configureViewport,position]);
    const latest = useRef({
      title: patch.title ?? title,
      description: patch.description ?? description,
      duration: patch.duration ?? duration,
      size,
      dismissible,
      closeLabel,
      action,
      image,
      actions,
      onReply,
      className,
      setVisible,
      ref: attach,
    });
    latest.current = {
      title: patch.title ?? title,
      description: patch.description ?? description,
      duration: patch.duration ?? duration,
      size,
      dismissible,
      closeLabel,
      action,
      image,
      actions,
      onReply,
      className,
      setVisible,
      ref: attach,
    };
    useLayoutEffect(() => {
      if (visible) {
        const current = latest.current;
        publish({
          id,
          ...current,
          rootRef: current.ref,
          onDismiss: () => latest.current.setVisible(false),
        });
      } else close(id);
      return () => close(id);
    }, [visible, id, publish, close]);
    useEffect(() => {
      update(id, {
        title: patch.title ?? title,
        description: patch.description ?? description,
        duration: patch.duration ?? duration,
        size,
        dismissible,
        closeLabel,
        action,
        image,
        actions,
        onReply,
        className,
      });
    }, [
      id,
      title,
      description,
      duration,
      size,
      dismissible,
      closeLabel,
      action,
      image,
      actions,
      onReply,
      className,
      update,
      patch,
    ]);
    return null;
  },
);
