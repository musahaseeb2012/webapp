import { site } from "./site";
import type { Range } from "./schema";

export const slugify = (text: string) =>
  text.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-");

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: site.currency, maximumFractionDigits: 0 });

export const money = (value: number) => dollars.format(value);
export const moneyRange = ([low, high]: Range) => (low === high ? money(low) : `${money(low)}–${money(high)}`);
export const yearRange = ([from, to]: Range) => (from === to ? `${from}` : `${from}–${to}`);

const duration = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round((minutes / 60) * 2) / 2;
  return `${String(hours).replace(".5", "½").replace(/^0½/, "½")} hr`;
};
export const timeRange = ([low, high]: Range) => (low === high ? duration(low) : `${duration(low)} to ${duration(high)}`);

export const date = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));

export const bodyLabel = (body: string) => (body === "suv" ? "SUV" : body[0].toUpperCase() + body.slice(1));
