
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Search,
  Sparkles,
  Trophy,
  Wallet,
  Loader2,
  ChevronRight,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

import {
  unitsApi,
  categoriesApi,
  reservationsApi,
  profileApi,
  ApiError,
  ReservationStatus,
  type Unit,
  type Category,
  type Reservation,
} from "@/lib/api";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const normalizeText = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const sportEmoji = (categoryName: string) => {
  const name = normalizeText(categoryName);

  if (name.includes("futebol")) return "⚽";
  if (name.includes("tenis")) return "🎾";
  if (name.includes("volei")) return "🏐";
  if (name.includes("basquete")) return "🏀";
  if (name.includes("natacao")) return "🏊";
  return "🏟️";
};

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
  }).format(new Date(iso));

const formatLongDate = (iso: string) => {
  const date = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date(iso));

  return date.charAt(0).toUpperCase() + date.slice(1);
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });

const getDuration = (reservation: Reservation) => {
  const start = new Date(reservation.startTime).getTime();
  const end = new Date(reservation.endTime).getTime();

  return Math.max(0, (end - start) / 3600000);
};

const statusLabel = (status: ReservationStatus) => {
  switch (status) {
    case ReservationStatus.CONFIRMED:
      return "Confirmada";
    case ReservationStatus.PENDING:
      return "Pendente";
    case ReservationStatus.REJECTED:
      return "Recusada";
    case ReservationStatus.CANCELLED:
      return "Cancelada";
    case ReservationStatus.COMPLETED:
      return "Concluída";
    default:
      return "Em análise";
  }
};

const statusClass = (status: ReservationStatus) => {
  switch (status) {
    case ReservationStatus.CONFIRMED:
    case ReservationStatus.COMPLETED:
      return "bg-success/10 text-success border-success/20";
    case ReservationStatus.PENDING:
      return "bg-orange-500/10 text-orange-600 border-orange-500/20";
    case ReservationStatus.REJECTED:
    case ReservationStatus.CANCELLED:
      return "bg-destructive/10 text-destructive border-destructive/20";
    default:
      return "";
  }
};

const Home = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [units, setUnits] = useState<Unit[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        const [
          unitsData,
          categoriesData,
          reservationsData,
          customer,
        ] = await Promise.all([
          unitsApi.list(),
          categoriesApi.list(),
          reservationsApi.listMine(),
          profileApi.customer(),
        ]);

        if (!active) return;

        setUnits(unitsData);
        setCategories(categoriesData);
        setReservations(reservationsData);
        setCustomerName(customer.name);
      } catch (err) {
        if (!active) return;

        const message =
          err instanceof ApiError
            ? err.message
            : "Não foi possível carregar os dados do painel.";

        toast({
          variant: "destructive",
          title: "Erro ao carregar painel",
          description: message,
        });
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();

    return () => {
      active = false;
    };
  }, [toast]);

  const firstName = customerName.trim().split(" ")[0] || "Atleta";

  const initials = customerName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "A";

  const categoryName = (categoryId: string) =>
    categories.find((category) => category.id === categoryId)?.name ?? "Esporte";

  const upcomingReservations = useMemo(() => {
    const now = Date.now();

    return reservations
      .filter(
        (reservation) =>
          reservation.status !== ReservationStatus.CANCELLED &&
          reservation.status !== ReservationStatus.REJECTED &&
          new Date(reservation.startTime).getTime() >= now
      )
      .sort(
        (a, b) =>
          new Date(a.startTime).getTime() -
          new Date(b.startTime).getTime()
      );
  }, [reservations]);

  const nextReservation = upcomingReservations[0] ?? null;

  const nextUnit = nextReservation
    ? units.find((unit) => unit.id === nextReservation.unitId)
    : undefined;

  const totalReservations = reservations.filter(
    (reservation) =>
      reservation.status !== ReservationStatus.CANCELLED &&
      reservation.status !== ReservationStatus.REJECTED
  ).length;

  const totalReserved = reservations
    .filter(
      (reservation) =>
        reservation.status !== ReservationStatus.CANCELLED &&
        reservation.status !== ReservationStatus.REJECTED
    )
    .reduce(
      (total, reservation) => total + Number(reservation.totalPrice),
      0
    );

  const totalHours = reservations
    .filter(
      (reservation) =>
        reservation.status === ReservationStatus.COMPLETED
    )
    .reduce(
      (total, reservation) => total + getDuration(reservation),
      0
    );

  const popularUnits = units.slice(0, 3);

  const quickCategories = categories.slice(0, 4);

  const handleBooking = (unit: Unit) => {
    navigate(`/booking?courtId=${unit.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="w-9 h-9 animate-spin text-primary" />
          <p className="text-sm">Preparando seu painel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 pb-24 md:pb-10">

      {/* Cabeçalho */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur border-b border-border">
        <div className="container mx-auto max-w-6xl px-4 h-16 flex items-center justify-between gap-4">

          <button
            type="button"
            onClick={() => navigate("/home")}
            className="flex items-center gap-2.5"
          >
            <span className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
              <CalendarCheck2 className="w-5 h-5" />
            </span>

            <span className="text-left">
              <span className="block font-bold leading-none">
                Quadra Connect
              </span>
              <span className="hidden sm:block text-[11px] text-muted-foreground mt-1">
                Seu jogo, do seu jeito
              </span>
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="bg-secondary text-primary"
              onClick={() => navigate("/home")}
            >
              Início
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/search")}
            >
              Buscar quadras
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/reservations")}
            >
              Minhas reservas
            </Button>
          </nav>

          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="flex items-center gap-2"
            aria-label="Acessar perfil"
          >
            <Avatar className="w-9 h-9 border border-border">
              <AvatarFallback className="bg-secondary text-primary text-xs font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>

            <span className="hidden sm:block text-sm font-medium">
              {firstName}
            </span>
          </button>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-5 md:py-8 space-y-6">

        {/* Banner principal */}
        <section className="gradient-blue text-primary-foreground rounded-3xl overflow-hidden relative shadow-xl shadow-primary/10">

          <div
            className="absolute -right-16 -top-20 w-64 h-64 rounded-full border-[36px] border-primary-foreground/10"
            aria-hidden="true"
          />

          <div
            className="absolute right-28 -bottom-24 w-48 h-48 rounded-full bg-primary-foreground/5"
            aria-hidden="true"
          />

          <div className="relative grid lg:grid-cols-[1fr_300px] gap-8 items-center p-6 sm:p-8 md:p-10">

            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 border border-primary-foreground/15 px-3 py-1.5 text-xs font-medium mb-5">
                <Sparkles className="w-3.5 h-3.5" />
                Bom te ver por aqui, {firstName}!
              </div>

              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight max-w-xl">
                Seu próximo jogo começa aqui.
              </h1>

              <p className="text-primary-foreground/80 mt-3 max-w-lg leading-relaxed">
                Encontre um espaço, reúna sua turma e aproveite cada momento em quadra.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 mt-7">
                <Button
                  size="lg"
                  className="bg-card text-primary hover:bg-card/90 shadow-lg"
                  onClick={() => navigate("/search")}
                >
                  <Search className="w-4 h-4" />
                  Encontrar minha quadra
                </Button>

                <Button
                  size="lg"
                  variant="outline"
                  className="bg-primary-foreground/5 border-primary-foreground/25 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
                  onClick={() => navigate("/reservations")}
                >
                  Ver minhas reservas
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Próximo compromisso */}
            <Card className="bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground shadow-none backdrop-blur-sm">
              <CardContent className="p-5">

                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-medium text-primary-foreground/80">
                    Na sua agenda
                  </p>
                  <CalendarDays className="w-5 h-5 text-primary-foreground/70" />
                </div>

                {nextReservation ? (
                  <>
                    <p className="text-2xl font-bold">
                      {formatDate(nextReservation.startTime)}
                    </p>

                    <p className="font-medium mt-2 truncate">
                      {nextUnit?.name ?? "Quadra reservada"}
                    </p>

                    <p className="text-sm text-primary-foreground/70 mt-1">
                      {formatTime(nextReservation.startTime)} às{" "}
                      {formatTime(nextReservation.endTime)}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-xl font-bold">Agenda livre</p>

                    <p className="text-sm text-primary-foreground/75 mt-2 leading-relaxed">
                      Que tal escolher uma quadra e marcar seu próximo jogo?
                    </p>
                  </>
                )}

              </CardContent>
            </Card>
          </div>
        </section>

        {/* Indicadores */}
        <section
          className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4"
          aria-label="Resumo da conta"
        >

          <Card className="border-border/80 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="w-10 h-10 rounded-xl bg-secondary text-primary flex items-center justify-center mb-3">
                <CalendarDays className="w-5 h-5" />
              </div>

              <p className="text-2xl font-bold">
                {upcomingReservations.length}
              </p>

              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Próximas reservas
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center mb-3">
                <CheckCircle2 className="w-5 h-5" />
              </div>

              <p className="text-2xl font-bold">
                {totalReservations}
              </p>

              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Reservas realizadas
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-sm col-span-2 sm:col-span-1">
            <CardContent className="p-4 sm:p-5">
              <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center mb-3">
                <Trophy className="w-5 h-5" />
              </div>

              <p className="text-2xl font-bold">
                {totalHours.toLocaleString("pt-BR", {
                  maximumFractionDigits: 1,
                })}h
              </p>

              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Horas jogadas
              </p>
            </CardContent>
          </Card>

        </section>

        {/* Próxima reserva e acessos */}
        <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">

          <section>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-bold">
                  Sua próxima reserva
                </h2>

                <p className="text-sm text-muted-foreground mt-1">
                  Tudo pronto para entrar em quadra.
                </p>
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="text-primary shrink-0"
                onClick={() => navigate("/reservations")}
              >
                Ver todas
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

            {nextReservation ? (
              <Card className="border-border/80 shadow-md overflow-hidden">
                <div className="h-1.5 bg-primary" />

                <CardContent className="p-5 sm:p-6">

                  <div className="flex flex-col sm:flex-row gap-5">

                    <div className="sm:w-24 shrink-0 rounded-2xl bg-secondary text-primary p-4 text-center flex sm:flex-col items-center justify-center gap-2 sm:gap-0">
                      <span className="text-3xl font-bold leading-none">
                        {new Date(nextReservation.startTime).getDate()}
                      </span>

                      <span className="text-sm font-semibold uppercase tracking-wide sm:mt-1">
                        {new Intl.DateTimeFormat("pt-BR", {
                          month: "short",
                        })
                          .format(new Date(nextReservation.startTime))
                          .replace(".", "")}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">

                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Badge variant="secondary" className="mb-2">
                            {nextUnit
                              ? categoryName(nextUnit.categoryId)
                              : "Esporte"}
                          </Badge>

                          <h3 className="text-xl font-bold leading-tight">
                            {nextUnit?.name ?? "Quadra reservada"}
                          </h3>
                        </div>

                        <Badge
                          variant="outline"
                          className={statusClass(nextReservation.status)}
                        >
                          {statusLabel(nextReservation.status)}
                        </Badge>
                      </div>

                      <p className="text-sm text-muted-foreground mt-2">
                        {formatLongDate(nextReservation.startTime)}
                      </p>

                      <div className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">

                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Clock3 className="w-4 h-4 text-primary shrink-0" />
                          <span>
                            {formatTime(nextReservation.startTime)} —{" "}
                            {formatTime(nextReservation.endTime)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Wallet className="w-4 h-4 text-primary shrink-0" />
                          <span>
                            {currency.format(Number(nextReservation.totalPrice))}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-muted-foreground sm:col-span-2">
                          <MapPin className="w-4 h-4 text-primary shrink-0" />
                          <span>
                            {nextUnit
                              ? `${nextUnit.address}, ${nextUnit.city} - ${nextUnit.state}`
                              : "Local da reserva"}
                          </span>
                        </div>

                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-border my-6" />

                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Valor da reserva
                      </p>

                      <p className="text-xl font-bold">
                        {currency.format(Number(nextReservation.totalPrice))}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      onClick={() => navigate("/reservations")}
                    >
                      Consultar reserva
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>

                </CardContent>
              </Card>
            ) : (
              <Card className="border-dashed border-2 bg-card shadow-sm">
                <CardContent className="p-8 sm:p-10 text-center">

                  <div className="w-14 h-14 rounded-2xl bg-secondary text-primary flex items-center justify-center mx-auto mb-4">
                    <CalendarDays className="w-7 h-7" />
                  </div>

                  <h3 className="text-lg font-bold">
                    Sua agenda está pronta para um novo jogo
                  </h3>

                  <p className="text-sm text-muted-foreground max-w-sm mx-auto mt-2 leading-relaxed">
                    Escolha a quadra ideal, reserve seu horário e chame a turma para jogar.
                  </p>

                  <Button
                    className="mt-5"
                    onClick={() => navigate("/search")}
                  >
                    <Search className="w-4 h-4" />
                    Explorar quadras
                  </Button>

                </CardContent>
              </Card>
            )}
          </section>

          {/* Coluna lateral */}
          <aside className="space-y-6">

            {/* Categorias */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">
                  Modalidades
                </h2>
                <Trophy className="w-5 h-5 text-primary" />
              </div>

              <Card className="border-border/80 shadow-sm">
                <CardContent className="p-4">
                  {quickCategories.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {quickCategories.map((category) => (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() => navigate("/search")}
                          className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-muted transition-colors"
                        >
                          <span className="text-3xl">
                            {sportEmoji(category.name)}
                          </span>

                          <span className="text-xs font-medium text-center">
                            {category.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-3">
                      Nenhuma modalidade disponível.
                    </p>
                  )}
                </CardContent>
              </Card>
            </section>

            {/* Acesso rápido */}
            <section>
              <h2 className="text-xl font-bold mb-4">
                Acesso rápido
              </h2>

              <Card className="border-border/80 shadow-sm overflow-hidden">
                <CardContent className="p-2">

                  <button
                    type="button"
                    onClick={() => navigate("/search")}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-left"
                  >
                    <span className="w-10 h-10 rounded-xl bg-secondary text-primary flex items-center justify-center shrink-0">
                      <Search className="w-5 h-5" />
                    </span>

                    <span className="flex-1">
                      <span className="block text-sm font-semibold">
                        Buscar uma quadra
                      </span>
                      <span className="block text-xs text-muted-foreground mt-0.5">
                        Encontre o espaço ideal
                      </span>
                    </span>

                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>

                  <div className="h-px bg-border mx-3" />

                  <button
                    type="button"
                    onClick={() => navigate("/reservations")}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-left"
                  >
                    <span className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center shrink-0">
                      <CalendarCheck2 className="w-5 h-5" />
                    </span>

                    <span className="flex-1">
                      <span className="block text-sm font-semibold">
                        Minhas reservas
                      </span>
                      <span className="block text-xs text-muted-foreground mt-0.5">
                        Consulte seus agendamentos
                      </span>
                    </span>

                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>

                  <div className="h-px bg-border mx-3" />

                  <button
                    type="button"
                    onClick={() => navigate("/profile")}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-left"
                  >
                    <span className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5" />
                    </span>

                    <span className="flex-1">
                      <span className="block text-sm font-semibold">
                        Meu perfil
                      </span>
                      <span className="block text-xs text-muted-foreground mt-0.5">
                        Consulte seus dados pessoais
                      </span>
                    </span>

                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>

                </CardContent>
              </Card>
            </section>

            {/* Quadras disponíveis */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">
                  Quadras disponíveis
                </h2>

                <Button
                  variant="link"
                  className="p-0 h-auto"
                  onClick={() => navigate("/search")}
                >
                  Ver todas
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>

              {popularUnits.length > 0 ? (
                <div className="space-y-3">
                  {popularUnits.map((unit) => (
                    <Card
                      key={unit.id}
                      className="border-border/80 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleBooking(unit)}
                    >
                      <CardContent className="p-4 flex items-center gap-3">

                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center shrink-0">
                          <span className="text-2xl">
                            {sportEmoji(categoryName(unit.categoryId))}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate">
                            {unit.name}
                          </h3>

                          <p className="text-xs text-muted-foreground truncate">
                            {unit.city}
                          </p>

                          <p className="text-xs text-muted-foreground mt-1">
                            {currency.format(Number(unit.pricePerHour))}/hora
                          </p>
                        </div>

                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />

                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="border-border/80">
                  <CardContent className="p-5 text-center">
                    <p className="text-sm text-muted-foreground">
                      Nenhuma quadra cadastrada no momento.
                    </p>

                    <Button
                      variant="link"
                      onClick={() => navigate("/search")}
                    >
                      Explorar quadras
                    </Button>
                  </CardContent>
                </Card>
              )}
            </section>

            {/* Resumo financeiro informativo */}
            <Card className="border-border/80 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <Wallet className="w-5 h-5" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold">
                      Valor em reservas
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Reservas não canceladas ou recusadas
                    </p>
                  </div>
                </div>

                <p className="text-2xl font-bold">
                  {currency.format(totalReserved)}
                </p>
              </CardContent>
            </Card>

          </aside>
        </div>
      </main>

      <div className="md:hidden">
        <BottomNav />
      </div>
    </div>
  );
};

export default Home;
