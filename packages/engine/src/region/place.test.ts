import { describe, expect, it } from "vitest";
import type { ProtagonistState } from "../life/types";
import { createUnbornProtagonist } from "../core/state";
import { livesInTown } from "./influence";
import { appliesToRegion, isInHomeTown, isTownOrVillage, officeText } from "./place";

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

describe("出来事の届く範囲（appliesToRegion）", () => {
  it("府県の出来事は、その府県の市町だけに届く", () => {
    expect(appliesToRegion("JP-27", "JP-27100")).toBe(true);
    expect(appliesToRegion("JP-28", "JP-27100")).toBe(false);
    expect(appliesToRegion("JP-27", "JP-27322")).toBe(true);
    // 国の出来事は、ここではなく国の側で扱う
    expect(appliesToRegion("JP", "JP-27322")).toBe(false);
  });
});
