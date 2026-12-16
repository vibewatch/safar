"use client";

import React from "react";
import Link from "next/link";
import { withBasePath } from "@/lib/config";
import { PreferenceControls, usePreferences } from "./Preferences";

interface ContentShellProps {
  children: React.ReactNode;
  showAppBand?: boolean;
  footerNote?: string;
}

const DEFAULT_FOOTER_NOTE =
  "Costs are planning estimates (2 people sharing, budget stays) based on typical 2026 prices. Check live fares and hotel prices before booking. Updated 2026-11-22.";

export function ContentShell({
  children,
  showAppBand = true,
  footerNote = DEFAULT_FOOTER_NOTE,
}: ContentShellProps) {
  const { t } = usePreferences();
  return (
    <div className="safar-content">
      <header className="top">
        <Link className="brand" href="/">
          <span className="logo">✈︎</span>
          <b>Safar</b>
        </Link>
        <nav>
          <Link href="/guides/">{t("Travel guides", "旅行攻略")}</Link>
          <Link href="/app/">📱 {t("Get the app", "获取应用")}</Link>
          <Link className="cta" href="/">
            {t("Plan my trip", "规划我的旅行")}
          </Link>
          <PreferenceControls />
        </nav>
      </header>

      <main className="wrap">{children}</main>

      {showAppBand && (
        <section className="appband">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBasePath("/icons/icon-192.png")}
            alt="Safar app"
            width={56}
            height={56}
          />
          <div>
            <b>{t("Get the Safar app", "获取 Safar 应用")}</b>
            <small>{t("Plan trips in your budget, right from your home screen.", "随时从主屏幕规划符合预算的旅程。")}</small>
          </div>
          <Link className="btn" href="/app/">
            🤖 {t("Download APK", "下载 APK")}
          </Link>
        </section>
      )}

      <footer className="foot">
        <p>
          <Link href="/">{t("Safar · Smart trip planner", "Safar · 智能旅行规划器")}</Link> ·{" "}
          <Link href="/guides/">{t("All travel guides", "全部旅行攻略")}</Link> ·{" "}
          <Link href="/app/">{t("Android app", "安卓应用")}</Link>
        </p>
        <p className="small">
          {t(
            footerNote,
            "费用为基于 2026 年典型价格的规划估算。预订前请核实实时机票和酒店价格。人民币与美元按固定近似汇率换算：1美元=83印度卢比，1人民币=11.5印度卢比。"
          )}
        </p>
      </footer>
    </div>
  );
}
