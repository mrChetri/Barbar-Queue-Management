import { ShopStorefrontView } from "@/features/shop/components/ShopStorefrontView";
import { getShopStorefrontSummary } from "@/features/shop/services/ShopService";

export const dynamic = "force-dynamic";

export default async function ShopStorefrontPage({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}) {
  const { shopSlug } = await params;
  const shop = await getShopStorefrontSummary(shopSlug);

  return <ShopStorefrontView shop={shop} />;
}
