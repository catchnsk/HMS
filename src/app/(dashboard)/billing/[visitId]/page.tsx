"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";
import { Receipt } from "lucide-react";

export default function InvoiceDetailPage() {
  const { visitId } = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const [visit, setVisit] = useState<any>(null);
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [payForm, setPayForm] = useState({ amount: "", method: "CASH", referenceNumber: "" });
  const [paying, setPaying] = useState(false);
  const [discountAmount, setDiscountAmount] = useState("");
  const [discountReason, setDiscountReason] = useState("");

  useEffect(() => {
    fetch(`/api/visits/${visitId}`).then((r) => r.json()).then((data) => {
      setVisit(data);
      setInvoice(data.invoice);
      setLoading(false);
      if (data.invoice) {
        setDiscountAmount(String(data.invoice.discountAmount || ""));
      }
    });
  }, [visitId]);

  async function generateInvoice() {
    const res = await fetch("/api/invoices", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitId }),
    });
    if (res.ok) {
      const data = await res.json();
      setInvoice(data);
      addToast({ title: "Invoice generated", variant: "success" });
    }
  }

  async function applyDiscount() {
    if (!invoice) return;
    const res = await fetch(`/api/invoices/${invoice.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ discountAmount: Number(discountAmount), discountReason }),
    });
    if (res.ok) {
      const data = await res.json();
      setInvoice(data);
      addToast({ title: "Discount applied", variant: "success" });
    } else {
      const err = await res.json();
      addToast({ title: "Error", description: err.error, variant: "destructive" });
    }
  }

  async function recordPayment() {
    if (!invoice) return;
    setPaying(true);
    const res = await fetch(`/api/invoices/${invoice.id}/payments`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Number(payForm.amount),
        method: payForm.method,
        referenceNumber: payForm.referenceNumber || undefined,
      }),
    });
    setPaying(false);
    if (res.ok) {
      addToast({ title: "Payment recorded", variant: "success" });
      // Refresh
      const vRes = await fetch(`/api/visits/${visitId}`);
      const vData = await vRes.json();
      setInvoice(vData.invoice);
      setPayForm({ amount: "", method: "CASH", referenceNumber: "" });
    } else {
      const err = await res.json();
      addToast({ title: "Error", description: err.error, variant: "destructive" });
    }
  }

  if (loading) return <p className="text-center py-8 text-muted-foreground">Loading...</p>;

  const totalPaid = invoice?.payments?.reduce((s: number, p: any) => s + p.amount, 0) || 0;
  const balance = invoice ? invoice.total - totalPaid : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{invoice ? `Invoice ${invoice.invoiceNumber}` : "Generate Invoice"}</h1>
          <p className="text-muted-foreground">{visit?.patient?.firstName} {visit?.patient?.lastName} ({visit?.patient?.mrn})</p>
        </div>
        {invoice && <Badge variant={invoice.status === "PAID" ? "success" : invoice.status === "UNPAID" ? "destructive" : "warning"} className="text-base px-4 py-1">{invoice.status}</Badge>}
      </div>

      {!invoice ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground mb-4">No invoice generated for this visit yet</p>
            <Button onClick={generateInvoice}><Receipt className="h-4 w-4 mr-2" />Generate Invoice</Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Invoice Items */}
          <Card>
            <CardHeader><CardTitle>Invoice Items</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.items?.map((item: any) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.description}</TableCell>
                      <TableCell><Badge variant="outline">{item.itemType}</Badge></TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">Rs. {item.unitPrice?.toFixed(2)}</TableCell>
                      <TableCell className="text-right font-medium">Rs. {item.totalPrice?.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="mt-4 space-y-2 text-right">
                <div>Subtotal: <span className="font-medium">Rs. {invoice.subtotal?.toFixed(2)}</span></div>
                {invoice.discountAmount > 0 && (
                  <div className="text-destructive">Discount: - Rs. {invoice.discountAmount?.toFixed(2)} ({invoice.discountReason})</div>
                )}
                <div className="text-lg font-bold">Total: Rs. {invoice.total?.toFixed(2)}</div>
              </div>
            </CardContent>
          </Card>

          {/* Discount */}
          {invoice.status !== "PAID" && (
            <Card>
              <CardHeader><CardTitle>Apply Discount</CardTitle></CardHeader>
              <CardContent>
                <div className="flex gap-4 items-end">
                  <div className="space-y-2">
                    <Label>Discount Amount</Label>
                    <Input type="number" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} placeholder="0" className="w-40" />
                  </div>
                  <div className="space-y-2 flex-1">
                    <Label>Reason</Label>
                    <Input value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} placeholder="Reason for discount" />
                  </div>
                  <Button onClick={applyDiscount} variant="outline">Apply</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Payments */}
          <Card>
            <CardHeader><CardTitle>Payments</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {invoice.payments?.length > 0 && (
                <Table>
                  <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Method</TableHead><TableHead>Reference</TableHead><TableHead>Received By</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {invoice.payments.map((p: any) => (
                      <TableRow key={p.id}>
                        <TableCell>{formatDate(p.createdAt)}</TableCell>
                        <TableCell className="font-medium">Rs. {p.amount?.toFixed(2)}</TableCell>
                        <TableCell><Badge variant="outline">{p.method}</Badge></TableCell>
                        <TableCell>{p.referenceNumber || "-"}</TableCell>
                        <TableCell>{p.receivedBy?.fullName}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              <div className="text-lg font-bold">
                Paid: Rs. {totalPaid.toFixed(2)} | Balance: Rs. {balance.toFixed(2)}
              </div>

              {balance > 0 && (
                <div className="flex gap-4 items-end border-t pt-4">
                  <div className="space-y-2">
                    <Label>Amount</Label>
                    <Input type="number" value={payForm.amount} onChange={(e) => setPayForm((f) => ({ ...f, amount: e.target.value }))} placeholder={balance.toFixed(2)} className="w-40" />
                  </div>
                  <div className="space-y-2">
                    <Label>Method</Label>
                    <Select value={payForm.method} onChange={(e) => setPayForm((f) => ({ ...f, method: e.target.value }))}>
                      <option value="CASH">Cash</option>
                      <option value="CARD">Card</option>
                      <option value="UPI">UPI</option>
                      <option value="OTHER">Other</option>
                    </Select>
                  </div>
                  <div className="space-y-2 flex-1">
                    <Label>Reference #</Label>
                    <Input value={payForm.referenceNumber} onChange={(e) => setPayForm((f) => ({ ...f, referenceNumber: e.target.value }))} placeholder="Transaction ID" />
                  </div>
                  <Button onClick={recordPayment} disabled={paying || !payForm.amount}>{paying ? "Recording..." : "Record Payment"}</Button>
                </div>
              )}

              {invoice.status === "PAID" && (
                <Button onClick={() => window.print()} variant="outline"><Receipt className="h-4 w-4 mr-2" />Print Receipt</Button>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
