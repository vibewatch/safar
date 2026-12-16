import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_URL, withBasePath } from "@/lib/config";
import {
  BudgetGuideData,
  buildBudgetGuideData,
  buildDestinationGuideData,
  DestinationGuideData,
  formatSortedMonths,
  getAllGuideSlugs,
} from "@/lib/guides";
import { ContentShell } from "@/components/ContentShell";
import { LocalizedDuration, Money, LocalizedText, MoneyText } from "@/components/Money";
import {
  LocalizedGuideList,
  LocalizedGuideItinerary,
  LocalizedGuideValue,
  LocalizedMonths,
  LocalizedOrigin,
  LocalizedState,
} from "@/components/LocalizedGuideValue";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getAllGuideSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const canonicalUrl = `${SITE_URL}${withBasePath(`/guides/${slug}/`)}`;

  const destGuide = buildDestinationGuideData(slug);
  if (destGuide) {
    return {
      title: destGuide.title,
      description: destGuide.metaDescription,
      alternates: { canonical: canonicalUrl },
      openGraph: {
        type: "article",
        siteName: "Safar Trip Planner",
        title: destGuide.title,
        description: destGuide.metaDescription,
        url: canonicalUrl,
        images: [`${SITE_URL}${withBasePath("/icons/icon-512.png")}`],
      },
      twitter: { card: "summary" },
    };
  }

  const budgetGuide = buildBudgetGuideData(slug);
  if (budgetGuide) {
    return {
      title: budgetGuide.title,
      description: budgetGuide.description,
      alternates: { canonical: canonicalUrl },
      openGraph: {
        type: "article",
        siteName: "Safar Trip Planner",
        title: budgetGuide.title,
        description: budgetGuide.description,
        url: canonicalUrl,
        images: [`${SITE_URL}${withBasePath("/icons/icon-512.png")}`],
      },
      twitter: { card: "summary" },
    };
  }

  return {};
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const destGuide = buildDestinationGuideData(slug);
  if (destGuide) {
    return <DestinationGuideArticle guide={destGuide} />;
  }

  const budgetGuide = buildBudgetGuideData(slug);
  if (budgetGuide) {
    return <BudgetGuideArticle guide={budgetGuide} />;
  }

  notFound();
}

function DestinationGuideArticle({ guide }: { guide: DestinationGuideData }) {
  const { d } = guide;
  const pageUrl = `${SITE_URL}${withBasePath(`/guides/${d.id}/`)}`;

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.fullDescription,
    datePublished: "2026-11-22",
    dateModified: "2026-11-22",
    author: {
      "@type": "Organization",
      name: "Safar Trip Planner",
      url: `${SITE_URL}${withBasePath("/")}`,
    },
    publisher: {
      "@type": "Organization",
      name: "Safar Trip Planner",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}${withBasePath("/icons/icon-512.png")}`,
      },
    },
    mainEntityOfPage: pageUrl,
  };

  const destinationLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: d.name,
    description: d.desc,
    geo: {
      "@type": "GeoCoordinates",
      latitude: d.lat,
      longitude: d.lng,
    },
    touristType: guide.touristTypes,
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE_URL}${withBasePath("/")}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Travel guides",
        item: `${SITE_URL}${withBasePath("/guides/")}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: d.name,
        item: pageUrl,
      },
    ],
  };

  return (
    <ContentShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(destinationLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <p className="crumbs">
        <Link href="/"><LocalizedText en="Home" zh="首页" /></Link> › <Link href="/guides/"><LocalizedText en="Travel guides" zh="旅行攻略" /></Link> ›{" "}
        <span><LocalizedGuideValue destinationId={d.id} english={d.name} /></span>
      </p>

      <article>
        <h1>
          {d.emoji} <LocalizedGuideValue destinationId={d.id} english={d.name} />{" "}
          <LocalizedText en="Trip Plan: Budget, Itinerary & Best Time" zh="旅行计划：预算、行程与最佳季节" />
        </h1>
        <p className="lead"><LocalizedGuideValue destinationId={d.id} english={d.desc} description /></p>
        <Link className="btn" href={`/#trip=${d.id}`}>
          ✨ <LocalizedText en={`Plan my exact ${guide.shortName} trip with live prices`} zh="用实时价格规划这段专属行程" />
        </Link>

        <div className="facts">
          <div>
            <small><LocalizedText en="Best time" zh="最佳季节" /></small>
            <b><LocalizedMonths months={d.best} /></b>
          </div>
          <div>
            <small><LocalizedText en="Budget per day" zh="每日预算" /></small>
            <b><Money value={guide.dailyBudget} /> / <LocalizedText en="person" zh="人" /></b>
          </div>
          <div>
            <small><LocalizedText en="Ideal trip" zh="理想时长" /></small>
            <b><LocalizedText en="4–5 days" zh="4至5天" /></b>
          </div>
          <div>
            <small><LocalizedText en="Good for" zh="适合人群" /></small>
            <b><LocalizedText en={guide.goodForText} zh="独自、情侣、朋友或家庭旅行" /></b>
          </div>
          <div>
            <small><LocalizedText en="Vibe" zh="旅行风格" /></small>
            <b><LocalizedText en={guide.vibeText} zh="自然、文化、美食与休闲体验" /></b>
          </div>
          <div>
            <small><LocalizedText en="Rating" zh="评分" /></small>
            <b>⭐ {d.rating}</b>
          </div>
        </div>

        <h2><LocalizedText en={`How much does a ${d.name} trip cost?`} zh="这段旅程大约需要多少费用？" /></h2>
        <p>
          <LocalizedText
            en={<>Per-person budget for a <b>4-day / 3-night</b> trip (2 people sharing a clean budget hotel, meals, local transport and activities, plus return travel from your city):</>}
            zh={<>每人预算（<b>4天3晚</b>，两人合住经济酒店），含往返交通、餐饮、当地交通与活动：</>}
          />
        </p>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th><LocalizedText en="From" zh="出发地" /></th>
                <th><LocalizedText en="Total / person" zh="每人总计" /></th>
                <th><LocalizedText en="Flight (return)" zh="飞机往返" /></th>
                <th><LocalizedText en="Train 3AC (return)" zh="火车往返" /></th>
                <th><LocalizedText en="AC bus (return)" zh="空调巴士往返" /></th>
              </tr>
            </thead>
            <tbody>
              {guide.cityRows.map((row) => (
                <tr key={row.originId}>
                  <td>
                    <b><LocalizedOrigin id={row.originId} english={row.originName} /></b>
                  </td>
                  <td>
                    <b><Money value={row.totalCost} /></b>{" "}
                    <small><LocalizedText en={row.bestModeLabel} zh={row.bestModeLabel.includes("Flight") ? "飞机" : row.bestModeLabel.includes("Train") ? "火车" : row.bestModeLabel.includes("bus") ? "巴士" : "自驾"} /></small>
                  </td>
                  <td>
                    {row.flight ? (
                      <>
                        <Money value={row.flight.cost} /> <small><LocalizedDuration text={row.flight.hrsLabel} /></small>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    {row.train ? (
                      <>
                        <Money value={row.train.cost} /> <small><LocalizedDuration text={row.train.hrsLabel} /></small>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    {row.bus ? (
                      <>
                        <Money value={row.bus.cost} /> <small><LocalizedDuration text={row.bus.hrsLabel} /></small>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p><LocalizedText en={`On the ground in ${d.name} (excluding travel from your city), expect roughly:`} zh="抵达后当地费用（不含从出发城市的往返交通）约为：" /></p>
        <ul className="cost">
          <li>
            🏨 <b><LocalizedText en="Stay" zh="住宿" /></b> <LocalizedText en="(3 nights, twin-share): " zh="（3晚，双人合住）： " /><b><Money value={guide.groundStay} /></b>{" "}
            <LocalizedText en="per person" zh="每人" /> (~<Money value={d.stay} />/<LocalizedText en="room/night" zh="间/晚" />)
          </li>
          <li>
            🍽️ <b><LocalizedText en="Food & cafés" zh="餐饮与咖啡馆" /></b> (4 <LocalizedText en="days" zh="天" />): <b><Money value={guide.groundFood} /></b>{" "}
            (~<Money value={d.food} />/<LocalizedText en="day" zh="天" />)
          </li>
          <li>
            🚕 <b><LocalizedText en="Local transport" zh="当地交通" /></b>: <b><Money value={guide.groundLocal} /></b> <LocalizedText en="per person" zh="每人" />
          </li>
          <li>
            🎟️ <b><LocalizedText en="Tickets & activities" zh="门票与活动" /></b>: <b><Money value={guide.groundAct} /></b>
          </li>
          {d.intl && d.visa && (
            <li>
              🛂 <b><LocalizedText en="Visa" zh="签证" /></b>: <LocalizedText en={d.visa} zh="请在预订前查询最新签证、入境与护照要求。" />
            </li>
          )}
        </ul>

        <h3><LocalizedText en="Daily budget by comfort level" zh="不同住宿档次的每日预算" /></h3>
        <ul>
          <li>
            <b><LocalizedText en="Hostel / backpacker:" zh="青旅：" /></b> ~<Money value={guide.dailyHostel} /> / <LocalizedText en="person / day" zh="每人每天" />
          </li>
          <li>
            <b><LocalizedText en="Budget hotel:" zh="经济酒店：" /></b> ~<Money value={guide.dailyBudget} /> / <LocalizedText en="person / day" zh="每人每天" />
          </li>
          <li>
            <b>3★–4★:</b> ~<Money value={guide.dailyMid} /> / <LocalizedText en="person / day" zh="每人每天" />
          </li>
          <li>
            <b><LocalizedText en="Luxury / resort:" zh="豪华度假：" /></b> ~<Money value={guide.dailyLuxury} /> / <LocalizedText en="person / day" zh="每人每天" />
          </li>
        </ul>

        <h2><LocalizedText en={`4-day ${d.name} itinerary`} zh="4天参考行程" /></h2>
        {guide.itineraryDays.map((day, index) => (
          <div key={day.heading}>
            <h3>
              <LocalizedText
                en={day.heading}
                zh={[
                  "第1天：抵达并入住",
                  "第2天：探索",
                  "第3天：探索",
                  "第4天：最后一早与返程",
                ][index]}
              />
            </h3>
            <ul>
              <LocalizedGuideItinerary
                destinationId={d.id}
                values={day.items}
                dayIndex={index}
              />
            </ul>
          </div>
        ))}

        <h2><LocalizedText en={`Top things to do in ${d.name}`} zh="必玩景点与体验" /></h2>
        <ul><LocalizedGuideList destinationId={d.id} values={d.hl} kind="highlights" /></ul>

        <h2><LocalizedText en={`What to eat in ${d.name}`} zh="必尝美食" /></h2>
        <ul><LocalizedGuideList destinationId={d.id} values={d.eat} kind="food" /></ul>

        <h2><LocalizedText en={`Best time to visit ${d.name}`} zh="最佳旅行季节" /></h2>
        <p><LocalizedText en={guide.climateText} zh="最佳月份以清爽、少雨和适合户外活动的季节为主；雨季、极热或严寒月份需调整行程。" /></p>
        <ul>
          <li>
            <b><LocalizedText en="Peak months:" zh="最佳月份：" /></b> <LocalizedMonths months={d.best} />
          </li>
          {guide.avoidMonthsText && (
            <li>
              <b><LocalizedText en="Months to avoid:" zh="不建议月份：" /></b> <LocalizedMonths months={d.avoid} />
            </li>
          )}
        </ul>

        <h2><LocalizedText en={`How to reach ${d.name}`} zh="如何抵达" /></h2>
        <p><LocalizedText en={guide.howToReachText} zh="可从主要城市搭乘飞机、火车或巴士抵达；抵达后再根据最近机场、车站与当地路况选择接驳。" /></p>
        <p>
          <LocalizedText en="Easy day trip or add-on:" zh="可顺访目的地：" /> <b><LocalizedText en={d.near} zh="附近自然景区或热门小镇；具体可在规划器中查看周边行程。" /></b>.
        </p>

        <h2><LocalizedText en="Local tips (and what to skip)" zh="当地贴士与避坑建议" /></h2>
        <ul>
          <LocalizedGuideList destinationId={d.id} values={d.tips} kind="tips" />
          <LocalizedGuideList destinationId={d.id} values={d.skip} kind="skip" />
        </ul>

        <div className="ctabox">
          <b><LocalizedText en="Customise this trip in 10 seconds" zh="10秒定制专属行程" /></b>
          <p>
            <LocalizedText en="Pick your starting city, group size, month and comfort level to get live flight prices, transport comparisons and a shareable WhatsApp plan." zh="选择出发城市、人数、月份与住宿档次，即可比较实时价格并生成可分享的 WhatsApp 行程。" />
          </p>
          <Link className="btn" href={`/#trip=${d.id}`}>
            <LocalizedText en={`Plan my ${guide.shortName} trip`} zh="规划我的行程" />
          </Link>
        </div>

        <h2><LocalizedText en="Frequently asked questions" zh="常见问题" /></h2>
        <div className="faq">
          {guide.faqs.map((f, idx) => (
            <details key={f.q} open={idx === 0}>
              <summary><LocalizedText en={f.q} zh={[
                "4天行程大约花费多少？",
                "最佳旅行季节是什么时候？",
                "需要安排几天？",
                "适合家庭和儿童吗？",
                "如何抵达目的地？",
                "需要办理签证吗？",
              ][idx] || "行程中需要注意什么？"} /></summary>
              <p><LocalizedText en={<MoneyText text={f.a} />} zh="预算取决于出发城市、季节、住宿与交通；文中价格为规划估算。建议预订前核实实时价格、天气、签证及开放情况。" /></p>
            </details>
          ))}
        </div>

        <h2><LocalizedText en="Similar trips to consider" zh="值得考虑的相似旅程" /></h2>
        <div className="rels">
          {guide.similar.map((s) => (
            <Link key={s.id} className="rel" href={`/guides/${s.id}/`}>
              <span>{s.emoji}</span>
              <b><LocalizedGuideValue destinationId={s.id} english={s.name} /></b>
              <small>
                <LocalizedState english={s.state} /> · <LocalizedText en="Best: " zh="最佳月份： " />{formatSortedMonths(s.best)}
              </small>
            </Link>
          ))}
        </div>
      </article>
    </ContentShell>
  );
}

function BudgetGuideArticle({ guide }: { guide: BudgetGuideData }) {
  const { def, items, siblings } = guide;
  const pageUrl = `${SITE_URL}${withBasePath(`/guides/${def.slug}/`)}`;

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: guide.title,
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      url: `${SITE_URL}${withBasePath(`/guides/${item.d.id}/`)}`,
      name: item.d.name,
    })),
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE_URL}${withBasePath("/")}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Travel guides",
        item: `${SITE_URL}${withBasePath("/guides/")}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: `Budget trips from ${def.originName}`,
        item: pageUrl,
      },
    ],
  };

  return (
    <ContentShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <p className="crumbs">
        <Link href="/"><LocalizedText en="Home" zh="首页" /></Link> › <Link href="/guides/"><LocalizedText en="Travel guides" zh="旅行攻略" /></Link> ›{" "}
        <span><Money value={def.limit} /> <LocalizedText en="from" zh="从" /> <LocalizedOrigin id={def.originId} english={def.originName} /></span>
      </p>

      <article>
        <h1>
          <LocalizedText en="Best Trips Under " zh="预算内最佳旅程：" /><Money value={def.limit} /> <LocalizedText en="from" zh="从" /> <LocalizedOrigin id={def.originId} english={def.originName} />
        </h1>
        <p className="lead">
          <LocalizedText
            en={<>Looking for a budget trip from {def.originName}? These {items.length} destinations fit in <b><Money value={def.limit} /> per person</b> for a 4-day trip with 2 people sharing a budget room, including return travel, stay, food, local transport and activities. Sorted from cheapest.</>}
            zh={<>从 <LocalizedOrigin id={def.originId} english={def.originName} /> 出发的这些 {items.length} 个目的地，均可在 4天两人合住经济酒店、每人预算 <b><Money value={def.limit} /></b> 内完成；费用含往返交通、住宿、餐饮、当地交通与活动，按总价由低到高排序。</>}
          />
        </p>
        <Link
          className="btn"
          href={`/#from=${def.originId}&budget=${def.limit}&days=4`}
        >
          ✨ <LocalizedText en="See these on the map with live prices" zh="在地图上查看实时价格" />
        </Link>

        <div className="trips">
          {items.map((item) => (
            <Link
              key={item.d.id}
              className="trip"
              href={`/guides/${item.d.id}/`}
            >
              <span className="em">{item.d.emoji}</span>
              <span className="tx">
                <b><LocalizedGuideValue destinationId={item.d.id} english={item.d.name} /></b>
                <small>
                  <LocalizedState english={item.d.state} /> · <LocalizedText en={`${item.modeLabel} ${item.hrsText}`} zh="推荐交通方式" /> · <LocalizedText en="best" zh="最佳月份" />{" "}
                  <LocalizedMonths months={item.d.best} />
                </small>
              </span>
              <span className="pr"><Money value={item.totalCost} /></span>
            </Link>
          ))}
        </div>

        <div className="ctabox">
          <b><LocalizedText en="Different budget, dates or group size?" zh="想调整预算、日期或人数？" /></b>
          <p>
            <LocalizedText en="Safar recalculates everything instantly, with filters for kids, elders, weather, vibe and travel time." zh="Safar 可即时重新计算，并按儿童、长者、天气、旅行风格和交通时间筛选。" />
          </p>
          <Link className="btn" href={`/#from=${def.originId}&budget=${def.limit}`}>
            <LocalizedText en="Open the planner" zh="打开规划器" />
          </Link>
        </div>

        <h2><LocalizedText en="More budget trip lists" zh="更多预算旅程清单" /></h2>
        <div className="chips">
          {siblings.map((sib) => (
            <Link key={sib.slug} className="chip" href={`/guides/${sib.slug}/`}>
              <LocalizedText en="Under " zh="低于 " /><Money value={sib.limit} />{" "}
              <LocalizedText en={`from ${sib.originName}`} zh="，从" /><LocalizedText en="" zh={<LocalizedOrigin id={sib.originId} english={sib.originName} />} /><LocalizedText en="" zh="出发" />
            </Link>
          ))}
        </div>
      </article>
    </ContentShell>
  );
}
