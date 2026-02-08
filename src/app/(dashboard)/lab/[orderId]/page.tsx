"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

export default function LabResultEntryPage() {
  const { orderId } = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/lab-orders/${orderId}`).then((r) => r.json()).then((data) => {
      setOrder(data);
      setLoading(false);
      // Initialize result fields from template
      if (data.results?.length > 0) {
        setResults(data.results.map((r: any) => ({
          parameterName: r.parameterName, value: r.value, unit: r.unit,
          refRangeLow: r.refRangeLow, refRangeHigh: r.refRangeHigh, isAbnormal: r.isAbnormal,
        })));
      } else if (data.test?.resultTemplate) {
        const template = Array.isArray(data.test.resultTemplate) ? data.test.resultTemplate : [];
        setResults(template.map((t: any) => ({
          parameterName: t.parameterName, value: "", unit: t.unit || "",
          refRangeLow: t.refRangeLow, refRangeHigh: t.refRangeHigh,
        })));
      }
    });
  }, [orderId]);

  async function saveResults() {
    setSaving(true);
    const res = await fetch(`/api/lab-orders/${orderId}/results`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ results }),
    });
    setSaving(false);
    if (res.ok) {
      addToast({ title: "Results saved", variant: "success" });
      router.push("/lab");
    } else {
      addToast({ title: "Failed to save results", variant: "destructive" });
    }
  }

  if (loading) return <p className="text-center py-8 text-muted-foreground">Loading...</p>;
  if (!order) return <p className="text-center py-8 text-destructive">Order not found</p>;

  const isCompleted = order.status === "COMPLETED";

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{order.test?.name}</h1>
          <p className="text-muted-foreground">{order.visit?.patient?.firstName} {order.visit?.patient?.lastName} ({order.visit?.patient?.mrn})</p>
        </div>
        <Badge variant={isCompleted ? "success" : "warning"}>{order.status}</Badge>
      </div>

      <Card>
        <CardHeader><CardTitle>{isCompleted ? "Results" : "Enter Results"}</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {results.map((r, i) => {
              const numValue = parseFloat(r.value);
              const isAbnormal = !isNaN(numValue) && (
                (r.refRangeLow != null && numValue < r.refRangeLow) ||
                (r.refRangeHigh != null && numValue > r.refRangeHigh)
              );
              return (
                <div key={i} className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-3">
                    <Label className="text-sm">{r.parameterName}</Label>
                  </div>
                  <div className="col-span-3">
                    <Input
                      value={r.value}
                      onChange={(e) => setResults((res) => res.map((x, j) => j === i ? { ...x, value: e.target.value } : x))}
                      disabled={isCompleted}
                      className={isAbnormal ? "border-destructive text-destructive font-bold" : ""}
                    />
                  </div>
                  <div className="col-span-2 text-sm text-muted-foreground">{r.unit}</div>
                  <div className="col-span-3 text-sm text-muted-foreground">
                    {r.refRangeLow != null && r.refRangeHigh != null
                      ? `Ref: ${r.refRangeLow} - ${r.refRangeHigh}`
                      : ""}
                  </div>
                  <div className="col-span-1">
                    {isAbnormal && <Badge variant="destructive">H/L</Badge>}
                  </div>
                </div>
              );
            })}
          </div>

          {!isCompleted && (
            <div className="flex gap-3 mt-6">
              <Button onClick={saveResults} disabled={saving || results.some((r) => !r.value)}>
                {saving ? "Saving..." : "Submit Results"}
              </Button>
              <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
