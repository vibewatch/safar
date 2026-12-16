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

export function PreferenceControls() {
  const { language, currency, setLanguage, setCurrency, t } = usePreferences();

  return (
    <div
      className="safar-preferences"
      aria-label={t("Language and currency", "语言与货币")}
    >
      <div className="preference-segment" role="group" aria-label={t("Language", "语言")}>
        <button
          type="button"
          className={language === "en" ? "active" : ""}
          aria-pressed={language === "en"}
          onClick={() => setLanguage("en")}
        >
          EN
        </button>
        <button
          type="button"
          className={language === "zh-CN" ? "active" : ""}
          aria-pressed={language === "zh-CN"}
          onClick={() => setLanguage("zh-CN")}
        >
          CN
        </button>
      </div>
      <span className="preference-divider" aria-hidden="true" />
      <button
        type="button"
        className="currency-toggle"
        onClick={() => setCurrency(currency === "USD" ? "CNY" : "USD")}
        aria-label={t(
          `Currency: ${currency}. Switch to ${currency === "USD" ? "CNY" : "USD"}`,
          `货币：${currency}。切换至${currency === "USD" ? "人民币" : "美元"}`
        )}
      >
        {currency === "USD" ? "$ USD" : "¥ CNY"}
      </button>
    </div>
  );
}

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
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): Preferences {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("usePreferences must be used inside PreferencesProvider");
  return value;
}
