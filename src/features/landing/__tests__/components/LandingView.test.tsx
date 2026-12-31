import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { LandingView } from "@/features/landing/components/LandingView";

const mockGetAuthSession = vi.fn();
const mockIsClerkConfigured = vi.fn();

vi.mock("@clerk/nextjs", () => ({
  SignInButton: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="clerk-sign-in-wrapper">{children}</div>
  ),
}));

vi.mock("@/shared/auth/session", () => ({
  getAuthSession: () => mockGetAuthSession(),
}));

vi.mock("@/shared/auth/clerk-config", () => ({
  isClerkConfigured: () => mockIsClerkConfigured(),
}));

describe("LandingView", () => {
  it("shows Barber Sign In with Google and How It Works anchor for signed-out visitors", () => {
    render(<LandingView isSignedIn={false} clerkEnabled={true} />);

    expect(
      screen.getByRole("heading", { name: /skip the waiting room guesswork/i }),
    ).toBeInTheDocument();

    const signInButton = screen.getByRole("button", {
      name: /barber sign in with google/i,
    });
    expect(signInButton).toBeEnabled();
    expect(signInButton).toHaveClass("min-h-12");

    const howItWorksLink = screen.getByRole("link", { name: /how it works/i });
    expect(howItWorksLink).toHaveAttribute("href", "#how-it-works");
    expect(howItWorksLink).toHaveClass("min-h-12");

    expect(
      screen.queryByRole("link", { name: /go to my dashboard/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/your turn progress/i)).toBeInTheDocument();
    expect(screen.getByText(/print your qr/i)).toBeInTheDocument();
  });

  it("lets a visitor explore the sample queue without authentication", async () => {
    const user = userEvent.setup();
    render(<LandingView isSignedIn={false} clerkEnabled={false} />);
    expect(screen.getByText(/this sample does not change a real queue/i)).toBeInTheDocument();
    expect(screen.getByText("3rd")).toBeInTheDocument();
    const advance = screen.getByRole("button", { name: "Advance sample queue" });
    await user.click(advance);
    expect(screen.getByText("2nd")).toBeInTheDocument();
    await user.click(advance);
    expect(screen.getByText("Next")).toBeInTheDocument();
    await user.click(advance);
    expect(screen.getByText("Your turn")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    await user.click(screen.getByRole("button", { name: "Reset demo" }));
    expect(screen.getByText("3rd")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "33");
  });

  it("shows Go to My Dashboard link for signed-in barbers", () => {
    render(<LandingView isSignedIn={true} clerkEnabled={true} />);

    const dashboardLink = screen.getByRole("link", {
      name: /go to my dashboard/i,
    });
    expect(dashboardLink).toHaveAttribute("href", "/dashboard");
    expect(
      screen.queryByRole("button", { name: /barber sign in with google/i }),
    ).not.toBeInTheDocument();
  });

  it("disables Barber Sign In without routing to dashboard when Clerk keys are not configured", () => {
    render(<LandingView isSignedIn={false} clerkEnabled={false} />);

    const disabledButton = screen.getByRole("button", {
      name: /barber sign in with google/i,
    });
    expect(disabledButton).toBeDisabled();
    expect(
      screen.queryByRole("link", { name: /barber sign in with google/i }),
    ).not.toBeInTheDocument();
  });
});

describe("HomePage", () => {
  it("passes resolved auth session state to LandingView", async () => {
    mockGetAuthSession.mockResolvedValue({
      isSignedIn: true,
      clerkUserId: "user_123",
    });
    mockIsClerkConfigured.mockReturnValue(true);

    const element = await HomePage();
    render(element);

    expect(
      screen.getByRole("link", { name: /go to my dashboard/i }),
    ).toHaveAttribute("href", "/dashboard");
  });
});
