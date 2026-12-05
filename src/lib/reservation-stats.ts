import { ReservationStatus, type Reservation } from "@/lib/api/types";

const { PENDING, CONFIRMED, COMPLETED } = ReservationStatus;

const hoursOf = (r: Reservation) =>
  (new Date(r.endTime).getTime() - new Date(r.startTime).getTime()) / 3_600_000;

/** Números da Home e do Perfil, calculados a partir de GET /reservations/mine. */
export function reservationStats(reservations: Reservation[], now = new Date()) {
  // canceladas e recusadas não contam
  const active = reservations.filter((r) => [PENDING, CONFIRMED, COMPLETED].includes(r.status));

  const thisMonth = active.filter((r) => {
    const start = new Date(r.startTime);
    return start.getFullYear() === now.getFullYear() && start.getMonth() === now.getMonth();
  }).length;

  const hoursPlayed = active
    .filter((r) => r.status !== PENDING && new Date(r.endTime) <= now)
    .reduce((sum, r) => sum + hoursOf(r), 0);

  const upcoming = active
    .filter((r) => r.status !== COMPLETED && new Date(r.startTime) > now)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  return { total: active.length, thisMonth, hoursPlayed, upcoming: upcoming.length, next: upcoming[0] ?? null };
}

/** Ex.: "12h" ou "1,5h" */
export const formatHours = (hours: number) =>
  `${hours.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}h`;
