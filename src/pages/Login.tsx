import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { authApi, ApiError } from "@/lib/api";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const normalizedEmail = email.trim();

    if (!normalizedEmail || !password) {
      toast({
        variant: "destructive",
        title: "Complete seus dados",
        description: "Informe seu email e sua senha para continuar.",
      });
      return;
    }

    setIsLoading(true);

    try {
      await authApi.login(normalizedEmail, password);

      toast({
        title: "Login realizado!",
        description: "Que bom te ver de novo. Preparando seu painel...",
      });

      navigate("/home", { replace: true });
    } catch (error) {
      let description =
        "Não foi possível entrar agora. Tente novamente em alguns instantes.";

      if (error instanceof ApiError) {
        if (error.status === 401 || error.status === 403) {
          description =
            "Email ou senha incorretos. Confira seus dados e tente novamente.";
        } else if (error.status === 0) {
          description =
            "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
        } else if (error.status === 400) {
          description =
            "Os dados informados são inválidos. Confira o email e a senha.";
        } else if (error.message) {
          description = error.message;
        }
      }

      toast({
        variant: "destructive",
        title: "Não foi possível entrar",
        description,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 lg:grid lg:grid-cols-[1.05fr_1fr]">

      {/* Painel visual */}
      <aside className="gradient-blue relative hidden overflow-hidden p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between xl:p-16">

        <div
          className="absolute -right-24 -top-24 h-80 w-80 rounded-full border-[48px] border-primary-foreground/10"
          aria-hidden="true"
        />

        <div
          className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-primary-foreground/5"
          aria-hidden="true"
        />

        <div
          className="absolute bottom-24 right-16 h-24 w-24 rounded-full border border-primary-foreground/15"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-foreground text-primary shadow-lg">
            <CalendarCheck2 className="h-6 w-6" />
          </span>

          <div>
            <p className="text-lg font-bold leading-none">
              Quadra Connect
            </p>

            <p className="mt-1.5 text-xs text-primary-foreground/75">
              Seu jogo, do seu jeito
            </p>
          </div>
        </div>

        <div className="relative max-w-xl py-16">

          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/10 px-4 py-2 text-sm font-medium">
            <Sparkles className="h-4 w-4" />
            Sua próxima partida começa aqui
          </div>

          <h1 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Mais tempo jogando. Menos tempo organizando.
          </h1>

          <p className="mt-5 max-w-lg text-lg leading-relaxed text-primary-foreground/80">
            Encontre o espaço ideal, reserve seu horário e reúna a turma sem complicação.
          </p>

          <div className="mt-10 space-y-5">

            {[
              "Quadras para o seu estilo de jogo",
              "Reservas simples, em poucos passos",
              "Suas reservas em um só lugar",
            ].map((benefit) => (
              <div key={benefit} className="flex items-center gap-3">

                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-foreground/10">
                  <CheckCircle2 className="h-5 w-5" />
                </span>

                <span className="font-medium text-primary-foreground/90">
                  {benefit}
                </span>

              </div>
            ))}

          </div>
        </div>

        <p className="relative text-sm text-primary-foreground/65">
          O esporte fica melhor quando a gente joga junto.
        </p>

      </aside>

      {/* Formulário de login */}
      <main className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-8 lg:min-h-0 lg:px-12 lg:py-12">

        <div className="w-full max-w-md">

          {/* Identidade visual mobile */}
          <div className="mb-7 flex flex-col items-center text-center lg:hidden">

            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <CalendarCheck2 className="h-7 w-7" />
            </span>

            <p className="text-xl font-bold">
              Quadra Connect
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              Seu jogo, do seu jeito
            </p>

          </div>

          <Card className="overflow-hidden rounded-3xl border-border/80 shadow-xl shadow-primary/5">

            <div className="h-1.5 bg-primary" />

            <CardContent className="p-6 sm:p-8">

              <div className="mb-7">

                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Que bom te ver de novo!
                </h2>

                <p className="mt-2 leading-relaxed text-muted-foreground">
                  Entre na sua conta para continuar de onde parou.
                </p>

              </div>

              <form onSubmit={handleLogin} className="space-y-5">

                {/* Email */}
                <div className="space-y-2">

                  <Label htmlFor="email">
                    Email
                  </Label>

                  <div className="relative">

                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="voce@exemplo.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="h-12 rounded-xl pl-11"
                      disabled={isLoading}
                      required
                    />

                  </div>
                </div>

                {/* Senha */}
                <div className="space-y-2">

                  <Label htmlFor="password">
                    Senha
                  </Label>

                  <div className="relative">

                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Digite sua senha"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="h-12 rounded-xl pl-11 pr-12"
                      disabled={isLoading}
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                      title={showPassword ? "Ocultar senha" : "Mostrar senha"}
                      disabled={isLoading}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>

                  </div>
                </div>

                {/* Botão de entrar */}
                <Button
                  type="submit"
                  size="lg"
                  className="h-12 w-full rounded-xl text-base shadow-md shadow-primary/15"
                  disabled={isLoading}
                >

                  {isLoading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    <>
                      Entrar na minha conta
                      <ArrowRight className="h-5 w-5" />
                    </>
                  )}

                </Button>

              </form>

              {/* Cadastro */}
              <div className="mt-7 border-t border-border pt-6 text-center">

                <p className="text-sm text-muted-foreground">
                  Ainda não faz parte do Quadra Connect?
                </p>

                <Button
                  type="button"
                  variant="link"
                  className="mt-1 h-auto px-2 py-2 font-semibold"
                  onClick={() => navigate("/register")}
                  disabled={isLoading}
                >
                  Criar minha conta
                  <ArrowRight className="h-4 w-4" />
                </Button>

              </div>

            </CardContent>
          </Card>

          {/* Segurança */}
          <div className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">

            <ShieldCheck className="h-4 w-4 shrink-0 text-success" />

            <span>
              Acesso seguro. Seus dados ficam protegidos.
            </span>

          </div>

        </div>
      </main>
    </div>
  );
};

export default Login;
