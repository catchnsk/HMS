"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";
import { Receipt } from "lucide-react";

const statusColors: Record<string, "default" | "warning" | "success" | "destructive" | "secondary"> = {
  DRAFT: "secondary", UNPAID: "destructive", PARTIALLY_PAID: "warning", PAID: "success", CANCELLED: "destructive",
};

export default function BillingPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [tab, setTab] = useState("pending");
  const [pendingVisits, setPendingVisits] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/visits?status=COMPLETED").then((r) => r.json()),
      fetch("/api/invoices").then((r) => r.json()),
    ]).then(([visits, invs]) => {
      // Filter visits that don't have invoices yet
      const invoicedVisitIds = new Set(invs.map((i: any) => i.visitId));
      setPendingVisits(visits.filter((v: any) => !invoicedVisitIds.has(v.id)));
      setInvoices(invs);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  async function generateInvoice(visitId: string) {
    setGenerating(visitId);
    const res = await fetch("/api/invoices", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitId }),
    });
    setGenerating(null);
    if (res.ok) {
      const invoice = await res.json();
      addToast({ title: "Invoice generated", description: invoice.invoiceNumber, variant: "success" });
      setPendingVisits((v) => v.filter((x) => x.id !== visitId));
      setInvoices((i) => [invoice, ...i]);
      router.push(`/billing/${visitId}`);
    } else {
      const err = await res.json();
      addToast({ title: "Error", description: err.error, variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Billing</h1>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="pending">Pending Bills ({pendingVisits.length})</TabsTrigger>
          <TabsTrigger value="invoices">All Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          <Card>
            <CardContent className="pt-6">
              {loading ? (
                <p className="text-center text-muted-foreground py-8">Loading...</p>
              ) : pendingVisits.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No pending bills</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Patient</TableHead>
                      <TableHead>MRN</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Visit Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingVisits.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-medium">{v.patient?.firstName} {v.patient?.lastName}</TableCell>
                        <TableCell>{v.patient?.mrn}</TableCell>
                        <TableCell>{v.doctor?.fullName}</TableCell>
                        <TableCell>{formatDate(v.checkInTime)}</TableCell>
                        <TableCell>
                          <Button size="sm" onClick={() => generateInvoice(v.id)} disabled={generating === v.id}>
                            <Receipt className="h-3 w-3 mr-1" />{generating === v.id ? "Generating..." : "Generate Invoice"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices">
          <Card>
            <CardContent className="pt-6">
              {invoices.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No invoices</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((inv) => (
                      <TableRow key={inv.id} className="cursor-pointer" onClick={() => router.push(`/billing/${inv.visitId}`)}>
                        <TableCell className="font-medium">{inv.invoiceNumber}</TableCell>
                        <TableCell>{inv.visit?.patient?.firstName} {inv.visit?.patient?.lastName}</TableCell>
                        <TableCell>{formatDate(inv.createdAt)}</TableCell>
                        <TableCell className="font-medium">Rs. {inv.total?.toFixed(2)}</TableCell>
                        <TableCell><Badge variant={statusColors[inv.status]}>{inv.status.replace("_", " ")}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
