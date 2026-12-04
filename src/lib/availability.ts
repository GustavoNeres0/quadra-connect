import type { BusySlot, Unit } from "@/lib/api/types";

/** Há conflito se o intervalo [start, end) cruza algum horário ocupado. */
export const hasConflict = (busy: BusySlot[], start: Date, end: Date): boolean =>
  busy.some(
    (slot) =>
      new Date(slot.startTime) < end && new Date(slot.endTime) > start
  );

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });

/** Ex.: "18:00 – 19:00" */
export const formatBusySlot = (slot: BusySlot): string =>
  `${formatTime(slot.startTime)} – ${formatTime(slot.endTime)}`;

/** Início e fim (exclusivo) do dia local de `date`. */
export const dayBounds = (date: Date): { from: Date; to: Date } => {
  const from = new Date(date);
  from.setHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  return { from, to };
};

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** A API recusa reserva fora do horário de funcionamento; a tela avisa antes. */
export const isWithinOpeningHours = (
  unit: Pick<Unit, "openTime" | "closeTime">,
  start: Date,
  end: Date
): boolean => {
  if (!unit.openTime || !unit.closeTime) return true;
  const startMin = start.getHours() * 60 + start.getMinutes();
  const endMin = startMin + (end.getTime() - start.getTime()) / 60_000;
  const close = unit.closeTime === "00:00" ? 24 * 60 : toMinutes(unit.closeTime);
  return startMin >= toMinutes(unit.openTime) && endMin <= close;
};
