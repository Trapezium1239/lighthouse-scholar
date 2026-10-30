import type { Metadata } from "next";
import { headers } from "next/headers";
import TypingGameView from "./TypingGameView";

export const metadata: Metadata = {
  title: "CyberType Hyperdrive | Lighthouse Intel Academy",
  description: "A high-octane, gamified typing simulator with mechanical sound synthesis and analytics.",
};

export const dynamic = "force-dynamic";

const MOBILE_UA = /Mobile|Android|iPhone|iPad|iPod|Kindle|Fuchsia|Opera Mini|webOS/i;

export default async function TypingGamePage() {
  const headerList = await headers();
  const ua = headerList.get("user-agent") ?? "";
  const serverMobile = MOBILE_UA.test(ua);
  return <TypingGameView serverMobile={serverMobile} />;
}
