import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, Phone, CreditCard, LogOut, Calendar, CalendarClock, Clock, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BottomNav } from "@/components/BottomNav";
import { useToast } from "@/hooks/use-toast";
import {
  authApi, profileApi, reservationsApi, ApiError,
  type AuthUser, type CustomerProfile, type Reservation,
} from "@/lib/api";
import { formatHours, reservationStats } from "@/lib/reservation-stats";

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [userData, customerData, reservationsData] = await Promise.all([
          authApi.me(),
          profileApi.customer(),
          reservationsApi.listMine(),
        ]);
        setUser(userData);
        setCustomer(customerData);
        setReservations(reservationsData);
      } catch (err) {
        const message = err instanceof ApiError ? err.message : "Erro ao carregar perfil";
        toast({ variant: "destructive", title: "Erro", description: message });
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleLogout = () => {
    authApi.logout();
    toast({ title: "Logout realizado!", description: "Até logo!" });
    navigate("/login");
  };

  const summary = reservationStats(reservations);
  const stats = [
    { label: "Reservas", value: String(summary.total), icon: Calendar },
    { label: "Horas jogadas", value: formatHours(summary.hoursPlayed), icon: Clock },
    { label: "Próximas", value: String(summary.upcoming), icon: CalendarClock },
  ];

  const memberSince = customer?.createdAt
    ? new Date(customer.createdAt).getFullYear()
    : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="gradient-blue text-white px-6 pt-8 pb-24 rounded-b-[2rem]">
        <div className="container mx-auto max-w-2xl">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-bold">Meu Perfil</h1>
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="w-20 h-20 border-3 border-white/50">
                <AvatarFallback className="bg-white/20 text-white text-2xl font-bold">
                  {customer?.name
                    ? customer.name.split(" ").map((n) => n[0]).join("").slice(0, 2)
                    : "U"}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold">{customer?.name ?? "Usuário"}</h2>
              <p className="text-white/70 text-sm">{user?.email}</p>
              {memberSince && (
                <Badge className="mt-2 bg-white/20 text-white border-0 text-xs">
                  Membro desde {memberSince}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-2xl px-4 -mt-14 space-y-5">
        {/* Stats */}
        <Card className="shadow-lg border-0">
          <CardContent className="p-4">
            <div className="grid grid-cols-3 divide-x divide-border">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex flex-col items-center gap-1 py-1">
                    <Icon className="w-5 h-5 text-primary" />
                    <span className="text-xl font-bold text-foreground">{stat.value}</span>
                    <span className="text-xs text-muted-foreground">{stat.label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Personal Info */}
        <Card className="shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Informações Pessoais</h3>
            </div>

            <div className="space-y-4">
              {[
                { icon: User, label: "Nome", value: customer?.name ?? "-" },
                { icon: Mail, label: "Email", value: user?.email ?? "-" },
                { icon: Phone, label: "Telefone", value: customer?.phone ?? "-" },
                { icon: CreditCard, label: "CPF", value: customer?.cpf ?? "-" },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                      <p className="text-sm font-medium text-foreground truncate">{item.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Logout */}
        <Button
          variant="outline"
          className="w-full border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 mr-2" /> Sair da Conta
        </Button>
      </div>

      <BottomNav />
    </div>
  );
};

export default Profile;