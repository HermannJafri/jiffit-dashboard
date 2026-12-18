import type { BookingListItem } from "../types";

export const BOOKING_COPY_KEY = "jiffit_copied_booking";

export function saveBookingToClipboard(booking: BookingListItem) {
  localStorage.setItem(BOOKING_COPY_KEY, JSON.stringify(booking));
}

export function loadBookingFromClipboard(): BookingListItem | null {
  try {
    const raw = localStorage.getItem(BOOKING_COPY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BookingListItem;
  } catch {
    return null;
  }
}

export function clearBookingClipboard() {
  localStorage.removeItem(BOOKING_COPY_KEY);
}
