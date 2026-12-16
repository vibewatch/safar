import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL, withBasePath } from "@/lib/config";
import { DESTINATIONS } from "@/lib/data";
import {
  BUDGET_GUIDES,
  GUIDE_CATEGORIES,
} from "@/lib/guides";
import { ContentShell } from "@/components/ContentShell";
import { Money, LocalizedText } from "@/components/Money";
import { LocalizedGuideValue, LocalizedMonths, LocalizedOrigin, LocalizedState } from "@/components/LocalizedGuideValue";

export const metadata: Metadata = {
  title:
    "40+ India & International Travel Guides (2026): Budget, Best Time & Itineraries | Safar",
  description:
    "Free, honest trip guides for 41 destinations in India and abroad: per-person budget from Delhi, Mumbai & Bengaluru, 4-day itinerary, best months to visit, food and local tips.",
  alternates: {
    canonical: `${SITE_URL}${withBasePath("/guides/")}`,
  },
  openGraph: {
    type: "article",
    siteName: "Safar Trip Planner",
    title:
      "40+ India & International Travel Guides (2026): Budget, Best Time & Itineraries | Safar",
    description:
      "Free, honest trip guides for 41 destinations in India and abroad: per-person budget from Delhi, Mumbai & Bengaluru, 4-day itinerary, best months to visit, food and local tips.",
    url: `${SITE_URL}${withBasePath("/guides/")}`,
    images: [`${SITE_URL}${withBasePath("/icons/icon-512.png")}`],
  },
  twitter: {
    card: "summary",
  },
};

export default function GuidesHubPage() {
  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Safar Travel Guides",
    url: `${SITE_URL}${withBasePath("/guides/")}`,
    description:
      "Trip budgets, 4-day itineraries and best-time-to-visit guides for 41 destinations.",
  };

  const destMap = new Map(DESTINATIONS.map((d) => [d.id, d]));

  return (
    <ContentShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }}
      />
      <p className="crumbs">
        <Link href="/"><LocalizedText en="Home" zh="首页" /></Link> › <span><LocalizedText en="Travel guides" zh="旅行攻略" /></span>
      </p>

      <h1><LocalizedText en="Travel Guides: Budgets, Itineraries & Best Time to Visit" zh="旅行攻略：预算、行程与最佳季节" /></h1>
      <p className="lead">
        <LocalizedText
          en={<>Realistic 2026 per-person budgets, 4-day itineraries, food to try and honest tips for 41 destinations across India and nearby countries. Or <Link href="/">enter your exact city, dates and budget</Link> to compare everything on a live map.</>}
          zh={<>查看印度及周边 41 个目的地的 2026 每人预算、4 天行程、必尝美食与实用贴士；也可<Link href="/">输入出发城市、日期与预算</Link>，在实时地图上比较全部行程。</>}
        />
      </p>

      <h2><LocalizedText en="Trips by budget" zh="按预算找行程" /></h2>
      <div className="chips">
        {BUDGET_GUIDES.map((b) => (
          <Link key={b.slug} className="chip" href={`/guides/${b.slug}/`}>
            <LocalizedText en="Trips under " zh="预算低于 " /><Money value={b.limit} />
            {" "}<LocalizedText en={`from ${b.originName}`} zh="，从" /><LocalizedText en="" zh={<><LocalizedOrigin id={b.originId} english={b.originName} />出发</>} />
          </Link>
        ))}
      </div>

      {GUIDE_CATEGORIES.map((cat) => (
        <section key={cat.title}>
          <h2><LocalizedText
            en={cat.title}
            zh={cat.title.includes("Mountains") ? "🏔️ 山川与雪景" : cat.title.includes("Beaches") ? "🏖️ 海滩与岛屿" : cat.title.includes("Heritage") ? "🏰 人文古迹、灵修与沙漠" : cat.title.includes("Wildlife") ? "🐅 野生动物与自然" : "🌏 印度出发的国际旅程"}
          /></h2>
          <div className="rels">
            {cat.ids.map((id) => {
              const d = destMap.get(id);
              if (!d) return null;
              return (
                <Link key={d.id} className="rel" href={`/guides/${d.id}/`}>
                  <span>{d.emoji}</span>
                  <b><LocalizedGuideValue destinationId={d.id} english={d.name} /></b>
                  <small>
                    <LocalizedState english={d.state} /> · <LocalizedText en="Best: " zh="最佳月份： " /><LocalizedMonths months={d.best} />
                  </small>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </ContentShell>
  );
}
