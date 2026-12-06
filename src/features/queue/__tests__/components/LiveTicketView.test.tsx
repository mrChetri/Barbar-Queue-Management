import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveTicketView } from "@/features/queue/components/LiveTicketView";
import type { TicketStatusPayload } from "@/features/queue/types/QueueTypes";

const waitingTicket: TicketStatusPayload = {
  ticketCode: "ticket_abc",
  customerName: "Ravi",
  status: "WAITING",
  position: 3,
  estimatedWaitMinutes: 25,
  estimatedWaitLabel: "about 25 minutes",
  barberName: "Imran",
  shopName: "Ocean Cuts",
  joinSlug: "imran-abc",
};

describe("LiveTicketView", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders WAITING position, wait estimate, progress bar, and Join another person link without a Leave button", () => {
    render(<LiveTicketView initialTicket={waitingTicket} />);

    expect(screen.getByText("Ocean Cuts")).toBeInTheDocument();
    expect(screen.getByText(/Imran/i)).toBeInTheDocument();
    expect(screen.getByText("Ticket for Ravi")).toBeInTheDocument();
    expect(screen.getByText("You're 3rd")).toBeInTheDocument();
    expect(screen.getByText("about 25 minutes")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();

    const joinAnother = screen.getByRole("link", {
      name: /Join another person/i,
    });
    expect(joinAnother).toHaveAttribute("href", "/q/imran-abc?new=1");
    expect(screen.queryByRole("button", { name: /Leave/i })).toBeNull();
  });

  it("renders position 1, SERVING, DONE, REMOVED, and invalid-ticket states and clears localStorage on terminal states", () => {
    localStorage.setItem("bqm:ticket:imran-abc", "ticket_abc");

    const { rerender } = render(
      <LiveTicketView
        initialTicket={{
          ...waitingTicket,
          position: 1,
          estimatedWaitMinutes: 0,
          estimatedWaitLabel: "You're next",
        }}
      />,
    );
    expect(screen.getByText("You're next — get ready!")).toBeInTheDocument();

    rerender(
      <LiveTicketView
        initialTicket={{
          ...waitingTicket,
          status: "SERVING",
          position: null,
          estimatedWaitMinutes: 0,
          estimatedWaitLabel: "It's your turn",
        }}
      />,
    );
    expect(
      screen.getByText("It's your turn! Head to the chair."),
    ).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );

    rerender(
      <LiveTicketView
        initialTicket={{
          ...waitingTicket,
          status: "DONE",
          position: null,
        }}
      />,
    );
    expect(screen.getByText("Thanks for visiting!")).toBeInTheDocument();
    expect(localStorage.getItem("bqm:ticket:imran-abc")).toBeNull();

    localStorage.setItem("bqm:ticket:imran-abc", "ticket_abc");
    rerender(
      <LiveTicketView
        initialTicket={{
          ...waitingTicket,
          status: "REMOVED",
          position: null,
        }}
      />,
    );
    expect(
      screen.getByText("You were removed from the queue."),
    ).toBeInTheDocument();
    expect(localStorage.getItem("bqm:ticket:imran-abc")).toBeNull();

    rerender(<LiveTicketView initialTicket={null} />);
    expect(
      screen.getByText("We couldn't find this ticket."),
    ).toBeInTheDocument();
  });

  it("polls every 30s while visible, pauses when hidden, refreshes on visibilitychange, and shows Reconnecting... on failure", async () => {
    vi.useFakeTimers();
    let visibilityState: DocumentVisibilityState = "visible";
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => visibilityState,
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ...waitingTicket,
          position: 2,
          estimatedWaitMinutes: 15,
          estimatedWaitLabel: "about 15 minutes",
        }),
      })
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ...waitingTicket,
          position: 1,
          estimatedWaitMinutes: 0,
          estimatedWaitLabel: "You're next",
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<LiveTicketView initialTicket={waitingTicket} />);

    // 30s passes while visible -> 1st poll updates position to 2
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("You're 2nd")).toBeInTheDocument();

    // Hide tab -> polling pauses
    visibilityState = "hidden";
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Return to tab -> immediate refresh (this one fails -> Reconnecting...)
    visibilityState = "visible";
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Reconnecting...")).toBeInTheDocument();
    expect(screen.getByText("You're 2nd")).toBeInTheDocument();

    // Next 30s poll succeeds -> Reconnecting... clears and updates to position 1
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.queryByText("Reconnecting...")).toBeNull();
    expect(screen.getByText("You're next — get ready!")).toBeInTheDocument();
  });
});
