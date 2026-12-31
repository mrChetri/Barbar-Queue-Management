import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BarberDashboardView } from "@/features/dashboard/components/BarberDashboardView";
import type { DashboardState } from "@/features/dashboard/types/DashboardTypes";

const mockNextCustomerAction = vi.fn();
const mockAddWalkInAction = vi.fn();
const mockRemoveTicketAction = vi.fn();
const mockToggleQueueOpenAction = vi.fn();
const mockRegenerateQrAction = vi.fn();

vi.mock("@/features/dashboard/actions/nextCustomerAction", () => ({
  nextCustomerAction: (...args: unknown[]) => mockNextCustomerAction(...args),
}));

vi.mock("@/features/dashboard/actions/addWalkInAction", () => ({
  addWalkInAction: (...args: unknown[]) => mockAddWalkInAction(...args),
}));

vi.mock("@/features/dashboard/actions/removeTicketAction", () => ({
  removeTicketAction: (...args: unknown[]) => mockRemoveTicketAction(...args),
}));

vi.mock("@/features/dashboard/actions/toggleQueueOpenAction", () => ({
  toggleQueueOpenAction: (...args: unknown[]) =>
    mockToggleQueueOpenAction(...args),
}));

vi.mock("@/features/dashboard/actions/regenerateQrAction", () => ({
  regenerateQrAction: (...args: unknown[]) => mockRegenerateQrAction(...args),
}));

vi.mock("@clerk/nextjs", () => ({
  UserButton: () => <div data-testid="clerk-user-button" />,
}));

const baseState: DashboardState = {
  barberId: "barber_1",
  barberName: "Imran",
  queueId: "queue_1",
  joinSlug: "imran-abc",
  isOpen: true,
  avgServiceMinutes: 18,
  servedCount: 4,
  servedToday: 6,
  serving: {
    id: "t_serving",
    customerName: "Ravi",
    source: "SELF",
    joinedAt: "2026-12-07T09:40:00.000Z",
    calledAt: "2026-12-07T09:50:00.000Z",
  },
  waiting: [
    {
      id: "t_w1",
      customerName: "Arjun",
      source: "SELF",
      joinedAt: "2026-12-07T09:45:00.000Z",
      calledAt: null,
    },
    {
      id: "t_w2",
      customerName: "Sam",
      source: "WALK_IN",
      joinedAt: "2026-12-07T09:52:00.000Z",
      calledAt: null,
    },
  ],
};

describe("BarberDashboardView", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockNextCustomerAction.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders Now Serving, waiting list timeline, Walk-in badge, and Today's Counts", () => {
    render(<BarberDashboardView initialState={baseState} clerkEnabled={false} />);

    expect(screen.getByText("Imran's Chair")).toBeInTheDocument();
    expect(screen.getByText("Ravi")).toBeInTheDocument();
    expect(screen.getByText("Waiting Line (2)")).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("Arjun")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();
    expect(screen.getByText("Sam")).toBeInTheDocument();
    expect(screen.getByText("Walk-in")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.getByText("Avg ~18 min")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Next Customer" }),
    ).toBeEnabled();
  });

  it("adapts Next CTA label across all four queue states", () => {
    const { rerender } = render(
      <BarberDashboardView
        initialState={{ ...baseState, serving: null }}
        clerkEnabled={false}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Call First Customer" }),
    ).toBeEnabled();

    rerender(
      <BarberDashboardView
        initialState={{ ...baseState, waiting: [] }}
        clerkEnabled={false}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Finish Current Customer" }),
    ).toBeEnabled();

    rerender(
      <BarberDashboardView
        initialState={{ ...baseState, serving: null, waiting: [] }}
        clerkEnabled={false}
      />,
    );
    const emptyButton = screen.getByRole("button", { name: "No One Waiting" });
    expect(emptyButton).toBeDisabled();
    expect(
      screen.getByText("Chair is empty — ready for the next customer"),
    ).toBeInTheDocument();
  });

  it("disables Next CTA while in flight to prevent double-taps and updates state on resolve", async () => {
    const user = userEvent.setup();
    let resolveAction!: (val: { ok: true; state: DashboardState }) => void;
    mockNextCustomerAction.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveAction = resolve;
        }),
    );

    render(<BarberDashboardView initialState={baseState} clerkEnabled={false} />);

    const nextButton = screen.getByRole("button", { name: "Next Customer" });
    await user.click(nextButton);
    await user.click(nextButton);

    expect(mockNextCustomerAction).toHaveBeenCalledTimes(1);
    expect(nextButton).toBeDisabled();

    resolveAction({
      ok: true,
      state: {
        ...baseState,
        servedToday: 7,
        serving: baseState.waiting[0],
        waiting: [baseState.waiting[1]],
      },
    });

    await waitFor(() => {
      expect(screen.getByText("Waiting Line (1)")).toBeInTheDocument();
    });
    expect(screen.getByText("7")).toBeInTheDocument();
  });

  it("polls GET /api/dashboard every 30s while visible and pauses when hidden", async () => {
    vi.useFakeTimers();
    let visibilityState: DocumentVisibilityState = "visible";
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => visibilityState,
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ...baseState,
        servedToday: 9,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<BarberDashboardView initialState={baseState} clerkEnabled={false} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("9")).toBeInTheDocument();

    visibilityState = "hidden";
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("opens Walk-in modal, validates input, and submits addWalkInAction", async () => {
    const user = userEvent.setup();
    mockAddWalkInAction.mockResolvedValue({
      ok: true,
      state: {
        ...baseState,
        waiting: [
          ...baseState.waiting,
          {
            id: "t_w3",
            customerName: "Jordan",
            source: "WALK_IN",
            joinedAt: "2026-12-07T09:55:00.000Z",
            calledAt: null,
          },
        ],
      },
    });

    render(<BarberDashboardView initialState={baseState} clerkEnabled={false} />);

    await user.click(screen.getByRole("button", { name: /Add Walk-in/i }));
    const dialog = screen.getByRole("dialog", { name: /Add Walk-in/i });
    expect(dialog).toBeInTheDocument();

    const nameInput = screen.getByLabelText("Customer Name");
    expect(nameInput).toHaveFocus();

    const submitButton = screen.getByRole("button", {
      name: /Add to Back of Line/i,
    });
    expect(submitButton).toBeDisabled();

    await user.type(nameInput, "  Jordan  ");
    expect(submitButton).toBeEnabled();
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockAddWalkInAction).toHaveBeenCalledWith({
        customerName: "Jordan",
        queueId: "queue_1",
      });
    });

    expect(screen.getByText("Jordan")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("restores keyboard focus after closing a walk-in dialog and resets the form when reopened", async () => {
    const user = userEvent.setup();
    render(<BarberDashboardView initialState={baseState} clerkEnabled={false} />);
    const trigger = screen.getByRole("button", { name: /Add Walk-in/i });
    await user.click(trigger);
    const name = screen.getByLabelText("Customer Name");
    expect(name).toHaveFocus();
    await user.type(name, "Temporary draft");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    expect(screen.getByLabelText("Customer Name")).toHaveValue("");
    expect(screen.getByLabelText("Customer Name")).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Close walk-in dialog" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("requires AlertDialog confirmation before calling removeTicketAction", async () => {
    const user = userEvent.setup();
    mockRemoveTicketAction.mockResolvedValue({
      ok: true,
      state: {
        ...baseState,
        waiting: [baseState.waiting[1]],
      },
    });

    render(<BarberDashboardView initialState={baseState} clerkEnabled={false} />);

    await user.click(screen.getByRole("button", { name: "Remove Arjun" }));
    const alertDialog = screen.getByRole("alertdialog");
    expect(alertDialog).toBeInTheDocument();
    expect(mockRemoveTicketAction).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(mockRemoveTicketAction).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Remove Arjun" }));
    await user.click(screen.getByRole("button", { name: "Confirm Remove" }));

    await waitFor(() => {
      expect(mockRemoveTicketAction).toHaveBeenCalledWith({
        ticketId: "t_w1",
      });
    });
    await waitFor(() => {
      expect(screen.queryByText("Arjun")).not.toBeInTheDocument();
    });
  });

  it("toggles queue Open/Closed via Accepting customers switch", async () => {
    const user = userEvent.setup();
    mockToggleQueueOpenAction.mockResolvedValue({
      ok: true,
      state: { ...baseState, isOpen: false },
    });

    render(<BarberDashboardView initialState={baseState} clerkEnabled={false} />);

    const toggle = screen.getByRole("switch", { name: "Accepting customers" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(toggle).toHaveTextContent("Open");

    await user.click(toggle);

    await waitFor(() => {
      expect(mockToggleQueueOpenAction).toHaveBeenCalledWith({
        isOpen: false,
        queueId: "queue_1",
      });
    });

    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(toggle).toHaveTextContent("Closed");
  });

  it("provides a manual fallback if clipboard access is unavailable", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("Denied")) },
      configurable: true,
    });
    render(<BarberDashboardView initialState={baseState} clerkEnabled={false} />);
    await user.click(screen.getByRole("button", { name: /QR Code/i }));
    await user.click(screen.getByRole("button", { name: /Copy Link/i }));
    expect(await screen.findByText("Unable to copy automatically. Select and copy the URL above.")).toBeInTheDocument();
    expect(screen.getByText(/\/q\/imran-abc/)).toHaveClass("select-all");
  });

  it("opens QR modal, copies link, and confirms before calling regenerateQrAction", async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    mockRegenerateQrAction.mockResolvedValue({
      ok: true,
      state: { ...baseState, joinSlug: "imran-new-slug" },
    });

    render(<BarberDashboardView initialState={baseState} clerkEnabled={false} />);

    await user.click(screen.getByRole("button", { name: /QR Code/i }));
    expect(
      screen.getByRole("dialog", { name: /Imran's QR Code/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/\/q\/imran-abc/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Copy Link/i }));
    expect(writeTextMock).toHaveBeenCalledWith(
      expect.stringContaining("/q/imran-abc"),
    );

    await user.click(screen.getByRole("button", { name: /Regenerate QR/i }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(mockRegenerateQrAction).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: /Confirm Regenerate/i }),
    );

    await waitFor(() => {
      expect(mockRegenerateQrAction).toHaveBeenCalledWith({
        queueId: "queue_1",
      });
    });
    expect(screen.getByText(/\/q\/imran-new-slug/)).toBeInTheDocument();
  });
});
