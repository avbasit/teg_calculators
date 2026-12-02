export type Currency = "USD" | "EUR" | "GBP" | "AUD" | "CAD" | "AED" | "PKR";

/** Currencies shown with their ISO code ("AUD 2,000") rather than a symbol. */
const byCode = (currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, currencyDisplay: "code", maximumFractionDigits: 0 });

const formatters: Record<Currency, Intl.NumberFormat> = {
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }),
  EUR: new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }),
  GBP: new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }),
  AUD: byCode("AUD"),
  CAD: byCode("CAD"),
  AED: byCode("AED"),
  PKR: byCode("PKR"),
};

const plainFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Prefix shown inside money inputs. */
export const CURRENCY_PREFIX: Record<Currency, string> = { USD: "US$", EUR: "€", GBP: "£", AUD: "AUD", CAD: "CAD", AED: "AED", PKR: "PKR" };

/** "AUD 2,000" — a regular space instead of the narrow no-break space some locales use. */
export const money = (n: number, currency: Currency = "USD") => formatters[currency].format(n).replace(/\u00a0/g, " ");
export const usd = (n: number) => money(n, "USD");
export const num = (n: number) => plainFormatter.format(n);
