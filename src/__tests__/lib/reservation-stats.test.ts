import { ReservationStatus, type Reservation } from '@/lib/api/types';
import { formatHours, reservationStats } from '@/lib/reservation-stats';

const now = new Date('2026-12-10T12:00:00');

const r = (id: string, start: string, end: string, status: ReservationStatus): Reservation => ({
  id, customerId: 'c', unitId: 'u', startTime: new Date(start).toISOString(), endTime: new Date(end).toISOString(),
  status, totalPrice: '100', bailPaid: false, isSplit: false, createdAt: '', updatedAt: '',
});

describe('reservationStats', () => {
  const list = [
    r('passada', '2026-12-02T18:00:00', '2026-12-02T20:00:00', ReservationStatus.COMPLETED),
    r('confirmada-passada', '2026-11-20T18:00:00', '2026-11-20T19:30:00', ReservationStatus.CONFIRMED),
    r('proxima', '2026-12-11T19:00:00', '2026-12-11T20:00:00', ReservationStatus.PENDING),
    r('depois', '2026-12-20T19:00:00', '2026-12-20T20:00:00', ReservationStatus.CONFIRMED),
    r('cancelada', '2026-12-12T19:00:00', '2026-12-12T20:00:00', ReservationStatus.CANCELLED),
  ];

  it('ignora canceladas e recusadas no total', () => {
    expect(reservationStats(list, now).total).toBe(4);
  });

  it('conta as reservas do mês corrente', () => {
    expect(reservationStats(list, now).thisMonth).toBe(3);
  });

  it('soma as horas só de reservas já jogadas e não pendentes', () => {
    expect(reservationStats(list, now).hoursPlayed).toBe(3.5);
  });

  it('a próxima reserva é a futura mais cedo', () => {
    const stats = reservationStats(list, now);
    expect(stats.next?.id).toBe('proxima');
    expect(stats.upcoming).toBe(2);
  });

  it('sem reservas não há próxima', () => {
    expect(reservationStats([], now)).toEqual({ total: 0, thisMonth: 0, hoursPlayed: 0, upcoming: 0, next: null });
  });

  it('formata horas em pt-BR', () => {
    expect(formatHours(3.5)).toBe('3,5h');
    expect(formatHours(12)).toBe('12h');
  });
});
