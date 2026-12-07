import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopStorefrontView } from "@/features/shop/components/ShopStorefrontView";
import type { ShopStorefrontSummary } from "@/features/shop/types/ShopTypes";

const sampleShop: ShopStorefrontSummary = {
  shopId: "shop_1",
  shopName: "Fade King Barber Shop",
  shopSlug: "fade-king",
  barbers: [
    {
      barberId: "barber_1",
      barberName: "Marcus Vance",
      joinSlug: "fade-king-marcus",
      isOpen: true,
      waitingCount: 2,
      estimatedWaitMinutes: 35,
    },
    {
      barberId: "barber_2",
      barberName: "Teo Brooks",
      joinSlug: "fade-king-teo",
      isOpen: false,
      waitingCount: 0,
      estimatedWaitMinutes: 0,
    },
  ],
};

describe("ShopStorefrontView", () => {
  it("renders shop header, open barber link to /q/[joinSlug], and disabled closed barber", () => {
    render(<ShopStorefrontView shop={sampleShop} />);

    expect(
      screen.getByRole("heading", { name: "Fade King Barber Shop" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Marcus Vance")).toBeInTheDocument();
    expect(screen.getByText("2 waiting · about 35 min")).toBeInTheDocument();

    const joinLink = screen.getByRole("link", {
      name: /Join Marcus Vance's queue/i,
    });
    expect(joinLink).toHaveAttribute("href", "/q/fade-king-marcus");

    expect(screen.getByText("Teo Brooks")).toBeInTheDocument();
    expect(screen.getByText("0 waiting · No wait")).toBeInTheDocument();
    const closedButton = screen.getByRole("button", { name: "Closed" });
    expect(closedButton).toBeDisabled();
  });

  it("renders empty state when shop has zero barbers", () => {
    render(
      <ShopStorefrontView
        shop={{
          ...sampleShop,
          barbers: [],
        }}
      />,
    );

    expect(
      screen.getByText("No barbers are listed in this shop yet."),
    ).toBeInTheDocument();
  });

  it("renders not-found state when shop is null", () => {
    render(<ShopStorefrontView shop={null} />);

    expect(
      screen.getByRole("heading", { name: "We couldn't find this shop." }),
    ).toBeInTheDocument();
  });
});
