import type { Locale } from "@/lib/i18n";

export type DonateChannelId = "momo" | "bmc" | "paypal";

export interface DonateChannel {
  id: DonateChannelId;
  href: string | null;
}

export const AD_SLOT_HEIGHT = 90;
export const AD_SLOT_MAX_WIDTH = 728;

const DONATE_URLS: Record<DonateChannelId, string | null> = {
  momo: process.env.NEXT_PUBLIC_DONATE_MOMO_URL || null,
  bmc: process.env.NEXT_PUBLIC_DONATE_BMC_URL || null,
  paypal: process.env.NEXT_PUBLIC_DONATE_PAYPAL_URL || null,
};

export function getDonateChannels(locale: Locale): DonateChannel[] {
  const order: DonateChannelId[] =
    locale === "vi" ? ["momo", "bmc", "paypal"] : ["bmc", "paypal", "momo"];

  return order.map((id) => ({
    id,
    href: DONATE_URLS[id],
  }));
}
