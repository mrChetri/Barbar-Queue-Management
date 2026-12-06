const TICKET_STORAGE_PREFIX = "bqm:ticket:";

function getStorageKey(joinSlug: string): string {
  return `${TICKET_STORAGE_PREFIX}${joinSlug}`;
}

/** Read a previously saved ticketCode for a barber's queue from localStorage. */
export function getSavedTicketCode(joinSlug: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage.getItem(getStorageKey(joinSlug));
  } catch {
    return null;
  }
}

/** Persist an active ticketCode for a barber's queue in localStorage. */
export function saveTicketCode(joinSlug: string, ticketCode: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(getStorageKey(joinSlug), ticketCode);
  } catch {
    // Ignore storage quota or private-browsing errors.
  }
}

/** Remove any saved ticketCode for a barber's queue from localStorage. */
export function clearSavedTicketCode(joinSlug: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(getStorageKey(joinSlug));
  } catch {
    // Ignore storage errors.
  }
}
