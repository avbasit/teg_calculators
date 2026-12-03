export type Currency = "USD" | "EUR" | "GBP" | "AUD" | "CAD" | "AED" | "PKR";

type Opts = Intl.NumberFormatOptions;
const SYMBOL: Opts = { style: "currency" };
/** Currencies shown with their ISO code ("AUD 2,000") rather than a symbol. */
const CODE: Opts = { style: "currency", currencyDisplay: "code" };

const FORMATS: Record<Currency, [locale: string, opts: Opts]> = {
  USD: ["en-US", SYMBOL],
  EUR: ["en-US", SYMBOL],
  GBP: ["en-GB", SYMBOL],
  AUD: ["en-US", CODE],
  CAD: ["en-US", CODE],
  AED: ["en-US", CODE],
  PKR: ["en-US", CODE],
};

const make = (digits: number) =>
  Object.fromEntries(
    (Object.keys(FORMATS) as Currency[]).map((c) => {
      const [locale, opts] = FORMATS[c];
      return [c, new Intl.NumberFormat(locale, { ...opts, currency: c, minimumFractionDigits: digits, maximumFractionDigits: digits })];
    }),
  ) as Record<Currency, Intl.NumberFormat>;

/** Whole amounts ("€7,500") and amounts with cents ("€618.60"). */
const whole = make(0);
const cents = make(2);

const plainFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Prefix shown inside money inputs. */
export const CURRENCY_PREFIX: Record<Currency, string> = { USD: "US$", EUR: "€", GBP: "£", AUD: "AUD", CAD: "CAD", AED: "AED", PKR: "PKR" };

/**
 * "AUD 2,000", or "€618.60" when the amount has cents. A regular space replaces
 * the narrow no-break space some locales use.
 */
export const money = (n: number, currency: Currency = "USD") =>
  (Math.abs(n - Math.round(n)) < 0.005 ? whole : cents)[currency].format(n).replace(/\u00a0/g, " ");
export const usd = (n: number) => money(n, "USD");
export const num = (n: number) => plainFormatter.format(n);
