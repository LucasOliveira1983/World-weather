import type { Metadata } from "next";
import LiveView from "../../LiveView";
import type { Lang } from "@/lib/lang";
import { pageMeta } from "@/lib/seo";

export const dynamicParams = false;
type Props = { params: Promise<{ lang: Lang }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => pageMeta("ao-vivo", (await params).lang);

export default function Page() {
  return <LiveView />;
}
