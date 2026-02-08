"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";

const statusColors: Record<string, "warning" | "default" | "success" | "destructive"> = {
  ORDERED: "warning", SAMPLE_COLLECTED: "default", PROCESSING: "default", COMPLETED: "success", CANCELLED: "destructive",
};

export default function LabQueuePage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    const params = statusFilter ? `?status=${statusFilter}` : "";
    fetch(`/api/lab-orders${params}`).then((r) => r.json()).then((d) => { setOrders(d); setLoading(false); });
  }, [statusFilter]);

  async function updateStatus(orderId: string, status: string) {
    const res = await fetch(`/api/lab-orders/${orderId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setOrders((o) => o.map((x) => x.id === orderId ? { ...x, status } : x));
      addToast({ title: "Status updated", variant: "success" });
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Lab Queue</h1>

      <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48">
        <option value="">All Status</option>
        <option value="ORDERED">Ordered</option>
        <option value="SAMPLE_COLLECTED">Sample Collected</option>
        <option value="PROCESSING">Processing</option>
        <option value="COMPLETED">Completed</option>
      </Select>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          ) : orders.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No lab orders</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Test</TableHead>
                  <TableHead>Ordered By</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.visit?.patient?.firstName} {order.visit?.patient?.lastName}<br /><span className="text-muted-foreground text-xs">{order.visit?.patient?.mrn}</span></TableCell>
                    <TableCell>{order.test?.name}</TableCell>
                    <TableCell>{order.orderedBy?.fullName}</TableCell>
                    <TableCell>{formatDateTime(order.createdAt)}</TableCell>
                    <TableCell><Badge variant={statusColors[order.status]}>{order.status.replace("_", " ")}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {order.status === "ORDERED" && (
                          <Button size="sm" variant="outline" onClick={() => updateStatus(order.id, "SAMPLE_COLLECTED")}>Collect Sample</Button>
                        )}
                        {order.status === "SAMPLE_COLLECTED" && (
                          <Button size="sm" variant="outline" onClick={() => updateStatus(order.id, "PROCESSING")}>Start Processing</Button>
                        )}
                        {(order.status === "PROCESSING" || order.status === "SAMPLE_COLLECTED") && (
                          <Button size="sm" onClick={() => router.push(`/lab/${order.id}`)}>Enter Results</Button>
                        )}
                        {order.status === "COMPLETED" && (
                          <Button size="sm" variant="outline" onClick={() => router.push(`/lab/${order.id}`)}>View Results</Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
