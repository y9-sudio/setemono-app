import { describe, expect, it } from "vitest";
import type { ProtagonistState } from "../life/types";
import { createUnbornProtagonist } from "../core/state";
import { livesInTown } from "./influence";
import {
  appliesToRegion,
  isInHomeTown,
  isSpecialWard,
  isTownOrVillage,
  municipalityKind,
  officeText,
} from "./place";

describe("舞台の市町の中か（isInHomeTown、P13）", () => {
  it("大阪市は、どの区でも市の中とする。堺市の区や隣の市は外", () => {
    expect(isInHomeTown("JP-27100", "JP-27100")).toBe(true);
    expect(isInHomeTown("JP-27102", "JP-27100")).toBe(true);
    expect(isInHomeTown("JP-27128", "JP-27100")).toBe(true);
    expect(isInHomeTown("JP-27141", "JP-27100")).toBe(false);
    expect(isInHomeTown("JP-27203", "JP-27100")).toBe(false);
    expect(isInHomeTown("JP-27", "JP-27100")).toBe(false);
  });

  it("区のない市町は、同じ場所だけ", () => {
    expect(isInHomeTown("JP-28214", "JP-28214")).toBe(true);
    expect(isInHomeTown("JP-28202", "JP-28214")).toBe(false);
    expect(isInHomeTown("JP-27102", "JP-28214")).toBe(false);
  });

  it("神戸市・京都市も、どの区でも市の中とする。隣の市は外（P15）", () => {
    expect(isInHomeTown("JP-28101", "JP-28100")).toBe(true);
    expect(isInHomeTown("JP-28111", "JP-28100")).toBe(true);
    expect(isInHomeTown("JP-28202", "JP-28100")).toBe(false);
    expect(isInHomeTown("JP-28", "JP-28100")).toBe(false);
    expect(isInHomeTown("JP-26111", "JP-26100")).toBe(true);
    expect(isInHomeTown("JP-26204", "JP-26100")).toBe(false);
    expect(isInHomeTown("JP-28101", "JP-26100")).toBe(false);
  });

  it("ほかの政令指定都市も同じ。同じ県の別の市の区は外（P16）", () => {
    expect(isInHomeTown("JP-27141", "JP-27140")).toBe(true);
    expect(isInHomeTown("JP-14137", "JP-14130")).toBe(true);
    expect(isInHomeTown("JP-14137", "JP-14100")).toBe(false);
    expect(isInHomeTown("JP-14151", "JP-14130")).toBe(false);
    expect(isInHomeTown("JP-40131", "JP-40100")).toBe(false);
    expect(isInHomeTown("JP-22131", "JP-22100")).toBe(false);
    // 東京の特別区は、区がそのまま舞台なので、隣の区は外
    expect(isInHomeTown("JP-13104", "JP-13104")).toBe(true);
    expect(isInHomeTown("JP-13103", "JP-13104")).toBe(false);
  });

  it("大阪市の区に家を買っても、大阪市の地域の立場で働きかけられる", () => {
    const owner = (place: string): ProtagonistState => ({
      ...createUnbornProtagonist(1980),
      home: { purchase: { place } } as ProtagonistState["home"],
    });
    expect(livesInTown(owner("JP-27102"), "JP-27100")).toBe(true);
    expect(livesInTown(owner("JP-27141"), "JP-27100")).toBe(false);
  });
});

describe("町の言い方（officeText、P13）", () => {
  it("コードの下3桁が301からなら町村", () => {
    expect(["JP-28301", "JP-27322"].every(isTownOrVillage)).toBe(true);
    expect(["JP-27100", "JP-27224", "JP-28219", "JP-28", "JP"].some(isTownOrVillage)).toBe(false);
  });

  it("町では市議会・市長・市役所を町の言い方にし、市ではそのまま", () => {
    expect(officeText("市議会議員・市長・市役所", "JP-28301")).toBe("町議会議員・町長・町役場");
    expect(officeText("市議会議員・市長・市役所", "JP-27100")).toBe("市議会議員・市長・市役所");
  });
});

describe("東京の特別区の言い方（P16）", () => {
  it("特別区は東京都の101〜123だけ。政令指定都市の区は入らない", () => {
    expect(["JP-13101", "JP-13123"].every(isSpecialWard)).toBe(true);
    expect(["JP-13201", "JP-13", "JP-14101", "JP-13100"].some(isSpecialWard)).toBe(false);
    expect(["JP-13104", "JP-43404", "JP-14100"].map(municipalityKind)).toEqual(["区", "町", "市"]);
  });

  it("市議会・市長・市役所を区の言い方にする", () => {
    expect(officeText("市議会議員・市長・市役所", "JP-13104")).toBe("区議会議員・区長・区役所");
  });
});

describe("出来事の届く範囲（appliesToRegion）", () => {
  it("府県の出来事は、その府県の市町だけに届く", () => {
    expect(appliesToRegion("JP-27", "JP-27100")).toBe(true);
    expect(appliesToRegion("JP-28", "JP-27100")).toBe(false);
    expect(appliesToRegion("JP-27", "JP-27322")).toBe(true);
    // 国の出来事は、ここではなく国の側で扱う
    expect(appliesToRegion("JP", "JP-27322")).toBe(false);
  });
});
