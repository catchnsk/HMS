"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Calendar, FlaskConical, Pill, Receipt, Activity, AlertCircle } from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats").then((r) => r.json()).then((d) => { setStats(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-center py-8 text-muted-foreground">Loading dashboard...</p>;
  if (!stats) return <p className="text-center py-8 text-destructive">Failed to load dashboard</p>;

  const cards = [
    { title: "Today's Patients", value: stats.todayPatients, icon: Users, color: "text-blue-600" },
    { title: "Today's Visits", value: stats.todayVisits, icon: Calendar, color: "text-green-600" },
    { title: "Total Patients", value: stats.totalPatients, icon: Activity, color: "text-purple-600" },
    { title: "Today's Revenue", value: `Rs. ${stats.todayRevenue?.toFixed(0) || 0}`, icon: Receipt, color: "text-emerald-600" },
    { title: "Pending Lab Orders", value: stats.pendingLabOrders, icon: FlaskConical, color: "text-orange-600" },
    { title: "Pending Prescriptions", value: stats.pendingPrescriptions, icon: Pill, color: "text-pink-600" },
    { title: "Unpaid Invoices", value: stats.unpaidInvoices, icon: AlertCircle, color: "text-red-600" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {stats.visitsByDepartment?.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Visits by Department (Today)</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.visitsByDepartment.map((d: any) => (
                <div key={d.department} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{d.department}</span>
                  <div className="flex items-center gap-3">
                    <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${Math.min(100, (d.count / Math.max(...stats.visitsByDepartment.map((x: any) => x.count))) * 100)}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold w-8 text-right">{d.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
