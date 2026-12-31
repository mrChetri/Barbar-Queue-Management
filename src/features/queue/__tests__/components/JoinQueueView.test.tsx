import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { JoinQueueView } from "@/features/queue/components/JoinQueueView";
import type { PublicQueueSummary } from "@/features/queue/types/QueueTypes";

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));

const mockJoinQueueAction = vi.fn();
vi.mock("@/features/queue/actions/joinQueueAction", () => ({
  joinQueueAction: (...args: unknown[]) => mockJoinQueueAction(...args),
}));

const baseSummary: PublicQueueSummary = {
  barberName: "Imran",
  shopName: "Ocean Cuts",
  joinSlug: "imran-abc",
  isOpen: true,
  waitingCount: 2,
  estimatedWaitMinutes: 35,
  estimatedWaitLabel: "about 35 minutes",
};

describe("JoinQueueView", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    mockPush.mockReset();
    mockReplace.mockReset();
    mockJoinQueueAction.mockReset();
  });

  it("renders barber name, shop name, open status, waiting count, and wait estimate", () => {
    render(<JoinQueueView summary={baseSummary} />);

    expect(screen.getByText("Ocean Cuts")).toBeInTheDocument();
    expect(screen.getByText(/Imran/i)).toBeInTheDocument();
    expect(screen.getByText("Open Now")).toBeInTheDocument();
    expect(screen.getByText("2 waiting")).toBeInTheDocument();
    expect(screen.getByText("about 35 minutes")).toBeInTheDocument();
  });

  it("renders empty, closed, and invalid-QR states", () => {
    const { rerender } = render(
      <JoinQueueView
        summary={{
          ...baseSummary,
          waitingCount: 0,
          estimatedWaitMinutes: 0,
          estimatedWaitLabel: "You're next",
        }}
      />,
    );
    expect(
      screen.getByText("No one waiting — you'll be next."),
    ).toBeInTheDocument();

    rerender(<JoinQueueView summary={{ ...baseSummary, isOpen: false }} />);
    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(
      screen.getByText("This queue isn't taking customers right now."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Join Queue/i })).toBeNull();

    rerender(<JoinQueueView summary={null} />);
    expect(
      screen.getByText(
        "This code is no longer valid. Ask the barber for the new one.",
      ),
    ).toBeInTheDocument();
  });

  it("disables submit when name is empty and prevents double-submit while in flight", async () => {
    const user = userEvent.setup();
    let resolveJoin!: (val: { ok: true; ticketCode: string }) => void;
    mockJoinQueueAction.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveJoin = resolve;
        }),
    );

    render(<JoinQueueView summary={baseSummary} />);

    const submitButton = screen.getByRole("button", { name: /Join Queue/i });
    expect(submitButton).toBeDisabled();

    const input = screen.getByLabelText("Your name");
    await user.type(input, "   ");
    expect(submitButton).toBeDisabled();

    await user.clear(input);
    await user.type(input, "Ravi Kumar");
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);
    await user.click(submitButton);

    expect(mockJoinQueueAction).toHaveBeenCalledTimes(1);
    expect(submitButton).toBeDisabled();

    resolveJoin({ ok: true, ticketCode: "ticket_123" });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/t/ticket_123");
    });
    expect(localStorage.getItem("bqm:ticket:imran-abc")).toBe("ticket_123");
  });

  it("redirects to active saved ticket on rescan, unless ?new=1 is active", async () => {
    localStorage.setItem("bqm:ticket:imran-abc", "existing_999");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: "WAITING" }),
      }),
    );

    const { rerender } = render(<JoinQueueView summary={baseSummary} />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/t/existing_999");
    });

    mockReplace.mockReset();
    rerender(<JoinQueueView summary={baseSummary} isNewPerson />);
    expect(
      screen.getByText(
        "Joining another person — your existing ticket stays active.",
      ),
    ).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("clears stale saved ticket if it is DONE or REMOVED", async () => {
    localStorage.setItem("bqm:ticket:imran-abc", "done_111");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: "DONE" }),
      }),
    );

    render(<JoinQueueView summary={baseSummary} />);

    await waitFor(() => {
      expect(localStorage.getItem("bqm:ticket:imran-abc")).toBeNull();
    });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("preserves an active saved ticket if the server returns a temporary error and retries safely", async () => {
    const user = userEvent.setup();
    localStorage.setItem("bqm:ticket:imran-abc", "existing_999");
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: "WAITING" }) }));

    render(<JoinQueueView summary={baseSummary} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Your place may still be active");
    expect(localStorage.getItem("bqm:ticket:imran-abc")).toBe("existing_999");
    expect(screen.queryByRole("button", { name: "Join Queue" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry ticket check" }));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/t/existing_999"));
    expect(mockJoinQueueAction).not.toHaveBeenCalled();
  });

  it("preserves a saved ticket during a connection failure instead of opening a duplicate join form", async () => {
    localStorage.setItem("bqm:ticket:imran-abc", "existing_999");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Offline")));

    render(<JoinQueueView summary={baseSummary} />);
    expect(await screen.findByRole("button", { name: "Retry ticket check" })).toBeEnabled();
    expect(localStorage.getItem("bqm:ticket:imran-abc")).toBe("existing_999");
    expect(screen.queryByRole("button", { name: "Join Queue" })).not.toBeInTheDocument();
  });

  it("clears a saved ticket only on a definitive 404 or terminal state", async () => {
    localStorage.setItem("bqm:ticket:imran-abc", "missing_999");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }));

    render(<JoinQueueView summary={baseSummary} />);
    await waitFor(() => expect(localStorage.getItem("bqm:ticket:imran-abc")).toBeNull());
    expect(await screen.findByRole("button", { name: "Join Queue" })).toBeDisabled();
  });

  it("associates server-side name validation errors with the name input", async () => {
    const user = userEvent.setup();
    mockJoinQueueAction.mockResolvedValueOnce({ ok: false, code: "INVALID_INPUT", error: "Use your full name" });

    render(<JoinQueueView summary={baseSummary} />);
    const name = screen.getByLabelText("Your name");
    await user.type(name, "Ravi");
    await user.click(screen.getByRole("button", { name: "Join Queue" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Use your full name");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription("Use your full name");
  });

  it("shows inline error with Retry pill when join fails", async () => {
    const user = userEvent.setup();
    mockJoinQueueAction
      .mockResolvedValueOnce({
        ok: false,
        code: "UNKNOWN",
        error: "Network error",
      })
      .mockResolvedValueOnce({
        ok: true,
        ticketCode: "ticket_retry",
      });

    render(<JoinQueueView summary={baseSummary} />);

    await user.type(screen.getByLabelText("Your name"), "Ravi");
    await user.click(screen.getByRole("button", { name: /Join Queue/i }));

    expect(await screen.findByText("Network error")).toBeInTheDocument();
    const retryButton = screen.getByRole("button", { name: /Retry/i });
    await user.click(retryButton);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/t/ticket_retry");
    });
  });
});
