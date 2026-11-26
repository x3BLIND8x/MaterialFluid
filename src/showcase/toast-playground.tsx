import { useRef, useState } from "react";
import { Toast, type ToastHandle } from "../kit/toast";
import { NotificationCenter } from "../kit/notifications";
import { Button, Switch } from "../kit/controls";
import { TextField } from "../kit/forms";
import { Choice } from "./foundations/frame";
import {
  applyToastPreset,
  localizeToast,
  toastPresets,
  type ToastExample,
} from "./toast-playground-model";
export default function ToastPlayground({
  value: input,
  onChange,
  fa,
}: {
  value: ToastExample;
  onChange: (value: ToastExample) => void;
  fa: boolean;
}) {
  const value = localizeToast(input, fa),
    api = useRef<ToastHandle>(null),
    [result, setResult] = useState(""),
    draft = useRef(input);
  draft.current = input;
  const t = (en: string, per: string) => (fa ? per : en),
    update = (patch: Partial<ToastExample>) => {
      draft.current = { ...draft.current, ...patch, preset: "custom" };
      onChange(draft.current);
    };
  const labels: Record<string, string> = {
    message: t("Message", "پیام"),
    action: t("With action", "همراه کنش"),
    image: t("With image", "همراه تصویر"),
    reply: t("With reply", "همراه پاسخ"),
    "long-message": t("Long message", "پیام بلند"),
  };
  return (
    <section id="examples">
      <h2 className="mf-sr-only">{t("Live preview", "پیش‌نمایش زنده")}</h2>
      <div className="live-stage">
        <div className="showcase-canvas">
          <div className="demo-primary">
            <Button onClick={() => api.current?.show()}>
              {t("Show toast", "نمایش اعلان")}
            </Button>
            <Button variant="ghost" onClick={() => api.current?.hide()}>
              {t("Hide", "پنهان کردن")}
            </Button>
            <NotificationCenter
              trigger={
                <Button variant="ghost">
                  {t("Notification history", "سابقه اعلان‌ها")}
                </Button>
              }
            />
          </div>
          {result && <output role="status">{result}</output>}
        </div>
      </div>
      <Toast
        apiRef={api}
        defaultOpen={false}
        title={value.title}
        description={value.description}
        size={value.size}
        duration={value.duration}
        dismissible={value.dismissible}
        closeLabel={value.closeLabel}
        image={
          value.image
            ? {
                src: "./notification-preview.svg",
                alt: t("Project preview", "پیش‌نمایش پروژه"),
              }
            : undefined
        }
        actions={
          value.action
            ? [
                {
                  label: value.action,
                  onClick: () =>
                    setResult(t("Action completed", "کنش انجام شد")),
                },
              ]
            : undefined
        }
        onReply={
          value.reply
            ? (message) =>
                setResult(`${t("Reply sent", "پاسخ ارسال شد")}: ${message}`)
            : undefined
        }
      />
      <div className="button-configuration">
        <section id="example-presets">
          <h2>{t("Example Presets", "نمونه‌های آماده")}</h2>
          <Choice
            label={t("Example Presets", "نمونه‌های آماده")}
            value={value.preset}
            options={toastPresets.map((value) => ({
              value,
              label: labels[value],
            }))}
            onValueChange={(preset) => onChange(applyToastPreset(preset))}
          />
        </section>
        <section id="toast-appearance">
          <h2>{t("Appearance", "ظاهر")}</h2>
          <Choice
            label={t("Size", "اندازه")}
            value={value.size}
            options={(["sm", "md", "lg"] as const).map((value) => ({
              value,
              label: value.toUpperCase(),
            }))}
            onValueChange={(size) =>
              update({ size: size as ToastExample["size"] })
            }
          />
        </section>
        <section id="toast-content">
          <h2>{t("Content", "محتوا")}</h2>
          <TextField
            label={t("Title", "عنوان")}
            value={value.title}
            onChange={(event) => update({ title: event.currentTarget.value })}
          />
          <TextField
            label={t("Description", "توضیح")}
            value={value.description}
            onChange={(event) =>
              update({ description: event.currentTarget.value })
            }
          />
          <TextField
            label={t("Action label", "متن کنش")}
            value={value.action}
            onChange={(event) => update({ action: event.currentTarget.value })}
          />
          <TextField
            label={t("Dismiss label", "نام کنش بستن")}
            value={value.closeLabel}
            disabled={!value.dismissible}
            onChange={(event) =>
              update({ closeLabel: event.currentTarget.value })
            }
          />
          <Switch
            label={t("Preview image", "تصویر پیش‌نمایش")}
            checked={value.image}
            onCheckedChange={(image) => update({ image })}
          />
          <Switch
            label={t("Allow reply", "امکان پاسخ")}
            checked={value.reply}
            onCheckedChange={(reply) => update({ reply })}
          />
        </section>
        <section id="toast-behavior">
          <h2>{t("Behavior", "رفتار")}</h2>
          <TextField
            type="number"
            min={0}
            label={t(
              "Duration (ms; 0 = indefinite)",
              "مدت (میلی‌ثانیه؛ صفر = نامحدود)",
            )}
            value={String(value.duration)}
            onChange={(event) => {
              const duration = Number(event.currentTarget.value);
              if (Number.isFinite(duration))
                update({ duration: Math.max(0, duration) });
            }}
          />
          <Switch
            label={t("Dismissible", "قابل بستن")}
            checked={value.dismissible}
            onCheckedChange={(dismissible) => update({ dismissible })}
          />
        </section>
      </div>
    </section>
  );
}
