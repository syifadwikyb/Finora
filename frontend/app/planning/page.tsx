"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ReceiptText, CalendarDays, CalendarRange } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSettings } from "@/lib/settingsContext";
import Navbar from "@/components/layout/Navbar";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import PlanningView from "@/components/planning/PlanningView";

export default function PlanningPage() {
  const { t, language } = useSettings();
  const isId = language === "id";
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  if (authLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-24 space-y-3">
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">{t("common.loading")}</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex-1 flex flex-col min-h-screen relative pb-28 md:pb-12">
      <Navbar
        title={isId ? "Planning Bulanan" : "Monthly Planning"}
        subtitle={
          isId
            ? "Rencanakan pemasukan & pengeluaran bulan depan atau bulan mendatang."
            : "Plan your income and expenses for next month and future months."
        }
      />

      <main className="flex-1 p-4 md:p-8 space-y-6 max-w-screen-2xl w-full mx-auto">
        <SegmentedTabs
          tabs={[
            { label: t("nav.transactions"), href: "/transactions", icon: ReceiptText },
            { label: t("nav.calendar"), href: "/calendar", icon: CalendarDays },
            { label: t("nav.planning"), href: "/planning", icon: CalendarRange },
          ]}
        />

        <PlanningView />
      </main>
    </div>
  );
}
