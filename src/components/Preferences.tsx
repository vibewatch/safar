"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  Currency,
  Language,
  localized,
} from "@/lib/i18n";

interface Preferences {
  language: Language;
  currency: Currency;
  setLanguage: (language: Language) => void;
  setCurrency: (currency: Currency) => void;
  t: (english: string, chinese: string) => string;
}

const PreferencesContext = createContext<Preferences | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [currency, setCurrencyState] = useState<Currency>("USD");

  useEffect(() => {
    try {
      const savedLanguage = localStorage.getItem("safar-language");
      const savedCurrency = localStorage.getItem("safar-currency");
      queueMicrotask(() => {
        if (savedLanguage === "zh-CN") setLanguageState("zh-CN");
        if (savedCurrency === "CNY") setCurrencyState("CNY");
      });
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.language = language;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const ogDescription = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
    const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    const ogLocale = document.querySelector<HTMLMetaElement>('meta[property="og:locale"]');
    if (language === "zh-CN") {
      document.documentElement.dataset.englishTitle ||= document.title;
      if (description) {
        document.documentElement.dataset.englishDescription ||= description.content;
      }
      if (ogDescription) document.documentElement.dataset.englishOgDescription ||= ogDescription.content;
      if (ogTitle) document.documentElement.dataset.englishOgTitle ||= ogTitle.content;
      if (description) description.content = "Safar 智能旅行规划器：按预算比较交通、住宿、餐饮与多日行程，并支持美元和人民币显示。";
      if (ogDescription) ogDescription.content = "按预算规划印度及海外旅程，比较美元或人民币成本、交通、住宿、逐日行程与旅行攻略。";
      if (ogTitle) ogTitle.content = "Safar · 智能旅行规划器";
      if (ogLocale) ogLocale.content = "zh_CN";
      document.title = "Safar · 智能旅行规划器";
    } else {
      if (document.documentElement.dataset.englishTitle) {
        document.title = document.documentElement.dataset.englishTitle;
      }
      if (description && document.documentElement.dataset.englishDescription) {
        description.content = document.documentElement.dataset.englishDescription;
      }
      if (ogDescription && document.documentElement.dataset.englishOgDescription) {
        ogDescription.content = document.documentElement.dataset.englishOgDescription;
      }
      if (ogTitle && document.documentElement.dataset.englishOgTitle) ogTitle.content = document.documentElement.dataset.englishOgTitle;
      if (ogLocale) ogLocale.content = "en";
    }
    try {
      localStorage.setItem("safar-language", language);
    } catch {}
  }, [language]);

  useEffect(() => {
    document.documentElement.dataset.currency = currency;
    try {
      localStorage.setItem("safar-currency", currency);
    } catch {}
  }, [currency]);

  const value = useMemo<Preferences>(
    () => ({
      language,
      currency,
      setLanguage: setLanguageState,
      setCurrency: setCurrencyState,
      t: (english, chinese) => localized(language, english, chinese),
    }),
    [language, currency]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
      <div className="safar-preferences" aria-label={value.t("Language and currency", "语言与货币")}>
        <label>
          <span className="sr-only">{value.t("Language", "语言")}</span>
          <select
            value={language}
            onChange={(event) => setLanguageState(event.target.value as Language)}
            aria-label={value.t("Language", "语言")}
          >
            <option value="en">EN</option>
            <option value="zh-CN">中文</option>
          </select>
        </label>
        <span aria-hidden="true" />
        <label>
          <span className="sr-only">{value.t("Currency", "货币")}</span>
          <select
            value={currency}
            onChange={(event) => setCurrencyState(event.target.value as Currency)}
            aria-label={value.t("Currency", "货币")}
          >
            <option value="USD">USD $</option>
            <option value="CNY">CNY ¥</option>
          </select>
        </label>
      </div>
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): Preferences {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("usePreferences must be used inside PreferencesProvider");
  return value;
}
