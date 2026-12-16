"use client";

import { formatMoney, formatCompactMoney, localizeMoneyText } from "@/lib/i18n";
import { usePreferences } from "./Preferences";

export function Money({ value, compact = false }: { value: number; compact?: boolean }) {
  const { currency, language } = usePreferences();
  return (
    <>{compact
      ? formatCompactMoney(value, currency, language)
      : formatMoney(value, currency, language)}</>
  );
}

export function LocalizedText({
  en,
  zh,
}: {
  en: React.ReactNode;
  zh: React.ReactNode;
}) {
  const { language } = usePreferences();
  return <>{language === "zh-CN" ? zh : en}</>;
}

export function MoneyText({ text }: { text: string }) {
  const { currency, language } = usePreferences();
  return <>{localizeMoneyText(text, currency, language)}</>;
}

export function LocalizedDuration({ text }: { text: string }) {
  const { language } = usePreferences();
  return <>{language === "zh-CN" ? text.replace(/min/g, "分钟").replace(/hrs/g, "小时").replace(/d /g, "天 ") : text}</>;
}
