"use client";

import { destinationDescription, destinationItems, destinationName, originName, stateName } from "@/lib/i18n";
import { MONTH_NAMES_ZH } from "@/lib/i18n";
import { usePreferences } from "./Preferences";

export function LocalizedGuideValue({
  destinationId,
  english,
  description = false,
}: {
  destinationId: string;
  english: string;
  description?: boolean;
}) {
  const { language } = usePreferences();
  return (
    <>
      {description
        ? destinationDescription(destinationId, english, language)
        : destinationName(destinationId, english, language)}
    </>
  );
}

export function LocalizedGuideList({
  destinationId,
  values,
  kind,
}: {
  destinationId: string;
  values: string[];
  kind: "highlights" | "food" | "tips" | "skip";
}) {
  const { language } = usePreferences();
  return (
    <>
      {destinationItems(destinationId, values, kind, language).map((value, index) => (
        <li key={`${kind}-${index}`}>{language === "zh-CN" ? value : values[index] || value}</li>
      ))}
    </>
  );
}

export function LocalizedState({ english }: { english: string }) {
  const { language } = usePreferences();
  return <>{stateName(english, language)}</>;
}

export function LocalizedOrigin({ id, english }: { id: string; english: string }) {
  const { language } = usePreferences();
  return <>{originName(id, english, language)}</>;
}

export function LocalizedGuideItinerary({
  destinationId,
  values,
  dayIndex,
}: {
  destinationId: string;
  values: string[];
  dayIndex: number;
}) {
  const { language } = usePreferences();
  const highlights = destinationItems(destinationId, values, "highlights", language);
  if (language !== "zh-CN") return <>{values.map((item) => <li key={item}>{item}</li>)}</>;
  const intros = ["抵达后办理入住并稍作休息", "上午出发，游览当地代表景点", "继续深度体验自然、人文与美食", "最后一早轻松漫步，之后退房返程"];
  const selected = highlights.slice(Math.min(dayIndex * 2, highlights.length - 1), Math.min(dayIndex * 2 + 2, highlights.length));
  return (
    <>
      <li>{intros[dayIndex]}</li>
      {selected.map((item) => <li key={item}>{item}</li>)}
    </>
  );
}

export function LocalizedMonths({ months }: { months: number[] }) {
  const { language } = usePreferences();
  if (language !== "zh-CN") return <>{[...months].sort((a, b) => a - b).map((month) => ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month - 1]).join(", ")}</>;
  return <>{[...months].sort((a, b) => a - b).map((month) => MONTH_NAMES_ZH[month - 1]).join("、")}</>;
}
