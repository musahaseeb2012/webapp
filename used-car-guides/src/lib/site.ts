/** Everything you are likely to change when you make this site your own. */
export const site = {
  name: "Second Owner",
  description:
    "Used car buying guides by generation, honest ownership costs, and step-by-step maintenance you can do at home.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  locale: "en_US",
  currency: "USD",
  newsletter: {
    /** POST endpoint that accepts JSON { email }. Empty = sign-up shown as not open yet. */
    endpoint: process.env.NEXT_PUBLIC_NEWSLETTER_ENDPOINT ?? "",
  },
  ads: { enabled: process.env.NEXT_PUBLIC_ADS_ENABLED === "true" },
  affiliate: {
    disclosure:
      "If you buy through a link here we may earn a commission. It never changes what we recommend.",
  },
  /** Starting values for the fuel calculator. Readers can change all of them. */
  fuelDefaults: { milesPerYear: 12000, regular: 3.4, premium: 4.2 },
};

export const navigation = [
  { href: "/guides", label: "Buying guides" },
  { href: "/models", label: "All models" },
  { href: "/diy", label: "DIY guides" },
  { href: "/compare", label: "Compare" },
  { href: "/ownership-costs", label: "Ownership costs" },
];
