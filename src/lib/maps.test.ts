import { describe, expect, it } from "vitest";
import { coordsFrom, embedUrl, isGoogleMapsHost, isShortMapsLink, placeQueryFrom } from "./maps";

const PLACE_ONLY =
  "https://www.google.com/maps/place/V939%2BC2V+Kost+Delfan,+Jl.+Mangga,+Tanjung+Selor+Hilir,+Tanjung+Selor,+Bulungan+Regency,+North+Kalimantan+77216/data=!4m2!3m1!1s0x3213cf0eedbaf6f3:0x56647a66c25f4a87!18m1!1e1";
const WITH_COORDS =
  "https://www.google.com/maps/place/Jl.+Sengkawit+No.127/data=!4m6!3m5!1s0x3213ce2957b7453f:0x7e83acff806646a1!7e2!8m2!3d2.8540604!4d117.3669298!18m1!1e1";

describe("maps links", () => {
  it("recognises short share links", () => {
    expect(isShortMapsLink("https://maps.app.goo.gl/2yNRMn743RMoUfj48")).toBe(true);
    expect(isShortMapsLink("https://www.google.com/maps/place/x")).toBe(false);
    expect(isShortMapsLink("not a url")).toBe(false);
  });

  it("only trusts Google hosts", () => {
    expect(isGoogleMapsHost("https://www.google.com/maps/place/x")).toBe(true);
    expect(isGoogleMapsHost("https://maps.app.goo.gl/abc")).toBe(true);
    expect(isGoogleMapsHost("https://evil.example.com/maps/place/x")).toBe(false);
    expect(isGoogleMapsHost("https://google.com.evil.example/maps")).toBe(false);
  });

  it("reads coordinates from the place data", () => {
    expect(coordsFrom(WITH_COORDS)).toEqual({ lat: 2.8540604, lng: 117.3669298 });
  });

  it("reads coordinates from an @ viewport", () => {
    expect(coordsFrom("https://www.google.com/maps/@2.85,117.36,17z")).toEqual({ lat: 2.85, lng: 117.36 });
  });

  it("returns null when there are no coordinates", () => {
    expect(coordsFrom(PLACE_ONLY)).toBeNull();
  });

  it("reads the place name", () => {
    expect(placeQueryFrom(PLACE_ONLY)).toContain("Kost Delfan");
    expect(placeQueryFrom(PLACE_ONLY)).toContain("V939+C2V");
  });

  it("embeds by coordinates when it has them", () => {
    expect(embedUrl({ longUrl: WITH_COORDS })).toBe(
      "https://www.google.com/maps?q=2.8540604,117.3669298&z=17&output=embed"
    );
  });

  it("embeds by place name when there are no coordinates", () => {
    const src = embedUrl({ longUrl: PLACE_ONLY });
    expect(src).toContain("https://www.google.com/maps?q=");
    expect(src).toContain("output=embed");
    expect(decodeURIComponent(src ?? "")).toContain("Kost Delfan");
  });

  it("passes an embed link through untouched", () => {
    const url = "https://www.google.com/maps/embed?pb=!1m18";
    expect(embedUrl({ longUrl: url })).toBe(url);
  });

  it("falls back to the address, and to nothing", () => {
    expect(embedUrl({ longUrl: "https://evil.example.com/x", address: "Jl. Mangga 2" })).toBe(
      "https://www.google.com/maps?q=Jl.%20Mangga%202&z=17&output=embed"
    );
    expect(embedUrl({ longUrl: null, address: " " })).toBeNull();
  });
});
