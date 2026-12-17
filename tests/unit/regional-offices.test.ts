import { describe, expect, it } from "vitest";
import { SITE_CONTENT, headOffice, regionOffices } from "@/components/brand/site-content";
import { REGIONS } from "@/lib/guyana";
import { telHref, whatsAppHref } from "@/lib/phone";

const VALID_TEL = /^tel:\+592\d{7}$/;

describe("telHref", () => {
  it("adds +592 to local numbers and dials the first number of a written range", () => {
    expect(telHref("777-4025")).toBe("tel:+5927774025");
    expect(telHref("+592 227-0979")).toBe("tel:+5922270979");
    expect(telHref("225-2125-7")).toBe("tel:+5922252125");
  });
  it("keeps short emergency codes as they are", () => {
    expect(telHref("911")).toBe("tel:911");
    expect(telHref("914")).toBe("tel:914");
  });
  it("builds the WhatsApp link", () => {
    expect(whatsAppHref(SITE_CONTENT.contact.hotlines.whatsapp)).toBe("https://wa.me/5926401011");
  });
});

describe("regional offices", () => {
  it("lists at least one office for every region 1 to 10", () => {
    expect(REGIONS).toHaveLength(10);
    for (const region of REGIONS) {
      expect(regionOffices(region.id).length, region.id).toBeGreaterThan(0);
    }
  });

  it("gives every office a number, a contact-via that has a number, or an address", () => {
    for (const region of REGIONS) {
      for (const office of regionOffices(region.id)) {
        if (office.phones.length === 0 && !office.contactVia) expect(office.address, office.name).toBeTruthy();
        for (const via of office.contactVia ?? []) {
          if (via === "914" || via === "head office") continue;
          const target = regionOffices(region.id).find((o) => o.name === via);
          expect(target?.phones.length, `${office.name} via ${via}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("normalises every office and head-office number to a valid +592 tel link", () => {
    const numbers = [
      ...headOffice().phones,
      SITE_CONTENT.contact.hotlines.cpa,
      ...REGIONS.flatMap((r) => regionOffices(r.id).flatMap((o) => o.phones.flatMap((l) => l.numbers))),
    ];
    expect(numbers.length).toBeGreaterThan(20);
    for (const n of numbers) expect(telHref(n), n).toMatch(VALID_TEL);
  });

  it("lists the head office first in Region 4 only", () => {
    expect(regionOffices("R4")[0].name).toBe("Head office");
    expect(regionOffices("R1").some((o) => o.name === "Head office")).toBe(false);
  });
});
