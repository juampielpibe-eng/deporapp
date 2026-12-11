import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import BottomNav from "@/components/BottomNav";
import TopBar from "@/components/TopBar";
import { createClient } from "@/lib/supabase/server";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "El Depor",
  description: "Gestión del equipo de fútbol amateur",
};

const TEMA_SCRIPT = `(function(){try{var t=localStorage.getItem('tema');var o=t?t==='oscuro':window.matchMedia('(prefers-color-scheme: dark)').matches;if(o){document.documentElement.classList.add('dark')}}catch(e){}})()`;

export const viewport ={ width: "device-width", initialScale: 1, themeColor: "#FFFFFF" };

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: perfil } = user
    ? await supabase.from("profiles").select("nombre, apodo, rol").eq("id", user.id).single()
    : { data: null };
  const { count } = user
    ? await supabase.from("feedback").select("id", { count: "exact", head: true }).eq("jugador_id", user.id).eq("leido", false)
    : { count: 0 };

  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Aplica el tema antes de pintar para evitar el parpadeo blanco */}
        <script dangerouslySetInnerHTML={{ __html: TEMA_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-depor-marino text-depor-tinta${user ? "h-dvh overflow-hidden" : "min-h-screen"}`}
      >
        {user ? (
          <div className="flex h-dvh flex-col">
            <TopBar nombre={perfil?.apodo || perfil?.nombre || "Mi cuenta"} rol={perfil?.rol ?? null} />
            <div className="flex-1 overflow-y-auto">{children}</div>
            <BottomNav noLeidos={count ?? 0} />
          </div>
        ) : (
          children
        )}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
