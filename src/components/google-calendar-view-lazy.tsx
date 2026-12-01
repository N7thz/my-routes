"use client";

import dynamic from "next/dynamic";

// O FullCalendar só faz sentido no navegador; carregado só no cliente, ele sai do
// bundle do servidor (limite de tamanho do Worker na Cloudflare).
export const GoogleCalendarView = dynamic(
  () => import("@/components/google-calendar-view").then((m) => m.GoogleCalendarView),
  { ssr: false },
);
