import { describe, expect, it } from "vitest";
import {
  convertFromInr,
  destinationItems,
  destinationDescription,
  destinationName,
  formatMoney,
  localizeMoneyText,
} from "../i18n";
import { DESTINATIONS } from "../data";

describe("display currencies", () => {
  it("converts the internal INR model at the documented fixed rates", () => {
    expect(convertFromInr(8300, "USD")).toBe(100);
    expect(convertFromInr(1150, "CNY")).toBe(100);
    expect(formatMoney(8300, "USD", "en")).toBe("USD 100");
    expect(formatMoney(1150, "CNY", "zh-CN")).toBe("¥100");
  });

  it("never leaks INR formatting into localized embedded price tips", () => {
    expect(localizeMoneyText("Try dives cost ₹3,500–5,000", "USD", "en")).toBe(
      "Try dives cost USD 42–USD 60"
    );
    expect(localizeMoneyText("Hire a driver (~₹3,000)", "CNY", "zh-CN")).toBe(
      "Hire a driver (~¥261)"
    );
    expect(localizeMoneyText("Budget USD 120 per person", "CNY", "en")).toBe(
      "Budget CNY 866 per person"
    );
  });
});

describe("Simplified Chinese content", () => {
  it("localizes destination names and practical metadata", () => {
    expect(destinationName("goa", "Goa", "zh-CN")).toBe("果阿");
    expect(destinationDescription("goa", "English", "zh-CN")).toContain("海滩");
    expect(destinationName("unknown", "English", "zh-CN")).toBe("English");
  });

  it("provides Chinese-only editorial fallbacks for every guide destination", () => {
    for (const { id, hl, eat, tips, skip } of DESTINATIONS) {
      for (const kind of ["highlights", "food", "tips", "skip"] as const) {
        const source = { highlights: hl, food: eat, tips, skip }[kind];
        const values = destinationItems(id, source, kind, "zh-CN");
        expect(values.join(" ")).not.toMatch(/[A-Za-z]{3,}/);
        expect(values.length).toBeGreaterThan(0);
      }
    }
  });
});
