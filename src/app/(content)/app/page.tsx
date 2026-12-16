import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL, withBasePath } from "@/lib/config";
import { ContentShell } from "@/components/ContentShell";
import { InstallPwaButton } from "@/components/InstallPwaButton";
import { LocalizedText } from "@/components/Money";

export const metadata: Metadata = {
  title: "Download Safar App for Android (Free APK) · Trip Planner",
  description:
    "Download the official Safar Android app (free, 1.5 MB APK). Plan trips in your budget across 40+ places in India & abroad with live flight prices and day-by-day itineraries.",
  alternates: {
    canonical: `${SITE_URL}${withBasePath("/app/")}`,
  },
  openGraph: {
    type: "website",
    title: "Download Safar for Android (Free APK)",
    description:
      "Plan a trip in your budget: 40+ destinations, real flight prices, cost breakdown and day-by-day itineraries.",
    url: `${SITE_URL}${withBasePath("/app/")}`,
    images: [`${SITE_URL}${withBasePath("/icons/icon-512.png")}`],
  },
};

export default function AndroidAppPage() {
  const apkHref = withBasePath("/downloads/safar-trip-planner.apk");
  const softwareLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Safar · Trip Planner",
    operatingSystem: "ANDROID",
    applicationCategory: "TravelApplication",
    softwareVersion: "1.0.1",
    downloadUrl: `${SITE_URL}${apkHref}`,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description:
      "Budget-first trip planner for Indian travellers: 40+ destinations in India and abroad with real flight prices, cost breakdown and day-by-day itineraries.",
  };

  return (
    <ContentShell
      showAppBand={false}
      footerNote="Safar is free to use. Some booking links are affiliate links, so we may earn a small commission at no extra cost to you."
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareLd) }}
      />

      <p className="crumbs">
        <Link href="/"><LocalizedText en="Home" zh="首页" /></Link> › <span><LocalizedText en="Android app" zh="安卓应用" /></span>
      </p>

      <div className="app-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={withBasePath("/icons/icon-512.png")}
          alt="Safar app icon"
          width={84}
          height={84}
        />
        <div className="txt">
          <h1><LocalizedText en="Safar · Trip Planner for Android" zh="Safar · 安卓旅行规划器" /></h1>
          <div>
            <LocalizedText
              en="Tell Safar your budget, days and starting city, and see every trip you can actually afford."
              zh="告诉 Safar 你的预算、天数与出发城市，查看真正符合预算的旅程。"
            />
          </div>
          <div className="app-meta">
            <span><LocalizedText en="Version 1.0.1" zh="版本 1.0.1" /></span>
            <span>· ~1.5 MB</span>
            <span>· Android 6.0+</span>
            <span>· <LocalizedText en="Free · No ads, no sign-up" zh="免费 · 无广告 · 无需注册" /></span>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            width: "100%",
          }}
        >
          <a className="btn" href={apkHref} download>
            ⬇️ <LocalizedText en="Download APK (1.5 MB)" zh="下载 APK（1.5 MB）" />
          </a>
          <InstallPwaButton />
        </div>
      </div>

      <h2><LocalizedText en="What’s inside" zh="应用功能" /></h2>
      <ul>
        <li>
          <LocalizedText
            en={<><b>41 destinations in India & abroad</b>: Goa, Manali, Ladakh, Kashmir, Kerala, Andaman, Thailand, Vietnam, Bali, Dubai and more.</>}
            zh={<><b>印度及周边 41 个目的地</b>：果阿、马纳利、拉达克、克什米尔、喀拉拉、安达曼、泰国、越南、巴厘岛、迪拜等。</>}
          />
        </li>
        <li>
          <LocalizedText en={<><b>Honest per-person budgets</b>: return flights / trains / buses + stay + food + local transport + activities, adjusted for your group and comfort level.</>} zh={<><b>清晰的每人预算</b>：往返机票、火车或巴士，加住宿、餐饮、当地交通与活动，并按人数和舒适度自动调整。</>} />
        </li>
        <li>
          <LocalizedText en={<><b>Live flight prices</b> where available, plus one-tap links to book flights, trains, buses, hotels, tours and travel eSIMs.</>} zh={<><b>可用时显示实时机票</b>，并提供机票、火车、巴士、酒店、门票与旅行 SIM 卡的一键预订链接。</>} />
        </li>
        <li>
          <LocalizedText en={<><b>Day-by-day itinerary</b>, must-try local food, best months to visit, and one-tap WhatsApp group sharing.</>} zh={<><b>逐日行程</b>、必尝美食、最佳旅行月份，以及一键 WhatsApp 群组分享。</>} />
        </li>
      </ul>

      <h2><LocalizedText en="How to install the APK (takes 30 seconds)" zh="如何安装 APK（约 30 秒）" /></h2>
      <ol className="steps">
        <li>
          <LocalizedText en={<>Tap <b>Download APK</b> above. Your browser may warn that APKs from outside Play Store need permission; tap <b>Download anyway</b>.</>} zh={<>点击上方<b>下载 APK</b>。浏览器若提示应用商店外安装，请点击<b>仍要下载</b>。</>} />
        </li>
        <li>
          <LocalizedText en={<>Open the downloaded <b>safar-trip-planner.apk</b> from your notifications or <i>Downloads</i> folder.</>} zh={<>从通知栏或<i>下载</i>文件夹打开已下载的 <b>safar-trip-planner.apk</b>。</>} />
        </li>
        <li>
          <LocalizedText en={<>If Android asks, tap <b>Settings → Allow from this source</b>, then go back and tap <b>Install</b>.</>} zh={<>若安卓提示，请点击<b>设置 → 允许此来源</b>，然后返回并点击<b>安装</b>。</>} />
        </li>
        <li>
          <LocalizedText en={<>Tap <b>Open</b>. Safar always loads the latest destinations and live fares automatically; you won’t need to re-download for content updates.</>} zh={<>点击<b>打开</b>。Safar 会自动加载最新目的地与实时票价，内容更新后无需重新下载。</>} />
        </li>
      </ol>
      <p className="shot-note">
        <LocalizedText en="Google Play Store listing is on the way. Until then, this direct APK is signed by Safar and verified against our domain via Digital Asset Links." zh="Google Play 商店版本即将推出；在此之前，此直接下载的 APK 由 Safar 签名，并通过数字资产链接与官网域名验证。" />
      </p>

      <h2><LocalizedText en="Using an iPhone or laptop?" zh="使用 iPhone 或电脑？" /></h2>
      <p>
        <LocalizedText en={<>Safar works right in your browser, with no download needed. On iPhone, open <Link href="/">Safar in Safari</Link>, tap <b>Share ⬆︎ → Add to Home Screen</b> for the same full-screen app icon.</>} zh={<>Safar 可直接在浏览器中使用，无需下载。iPhone 用户请在 Safari 打开 <Link href="/">Safar</Link>，点击<b>分享 ⬆︎ → 添加到主屏幕</b>即可获得全屏应用体验。</>} />
      </p>

      <h2><LocalizedText en="Is the APK safe?" zh="APK 安全吗？" /></h2>
      <p>
        <LocalizedText en={<>Yes. It’s a lightweight Trusted Web Activity wrapper (~1.5 MB) that opens <code>safar.genisisiq.com</code> in full-screen Chrome with zero extra device permissions (no contacts, location, storage or background access).</>} zh={<>安全。它是约 1.5 MB 的轻量可信网页活动封装，仅在全屏 Chrome 中打开 <code>safar.genisisiq.com</code>；不读取通讯录、位置、存储，也不在后台运行。</>} />
      </p>
    </ContentShell>
  );
}
