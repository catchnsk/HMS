"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";
import { Check } from "lucide-react";

export default function PharmacyPage() {
  const { addToast } = useToast();
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [dispensing, setDispensing] = useState(false);

  const fetchData = () => {
    fetch("/api/pharmacy").then((r) => r.json()).then((d) => { setPrescriptions(d); setLoading(false); });
  };

  useEffect(() => { fetchData(); }, []);

  function toggleItem(itemId: string) {
    setSelectedItems((s) => {
      const next = new Set(s);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }

  async function dispenseSelected() {
    if (selectedItems.size === 0) return;
    setDispensing(true);
    const res = await fetch("/api/pharmacy", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemIds: Array.from(selectedItems) }),
    });
    setDispensing(false);
    if (res.ok) {
      addToast({ title: `Dispensed ${selectedItems.size} items`, variant: "success" });
      setSelectedItems(new Set());
      setLoading(true);
      fetchData();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pharmacy Queue</h1>
        {selectedItems.size > 0 && (
          <Button onClick={dispenseSelected} disabled={dispensing}>
            <Check className="h-4 w-4 mr-2" />Dispense Selected ({selectedItems.size})
          </Button>
        )}
      </div>

      {loading ? (
        <p className="text-center text-muted-foreground py-8">Loading...</p>
      ) : prescriptions.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">No pending prescriptions</p>
      ) : (
        prescriptions.map((rx: any) => (
          <Card key={rx.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  {rx.visit?.patient?.firstName} {rx.visit?.patient?.lastName}
                  <span className="text-muted-foreground font-normal ml-2">({rx.visit?.patient?.mrn})</span>
                </CardTitle>
                <div className="text-sm text-muted-foreground">
                  Dr. {rx.visit?.doctor?.fullName} | {formatDateTime(rx.createdAt)}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10"></TableHead>
                    <TableHead>Drug</TableHead>
                    <TableHead>Dosage</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Instructions</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rx.items?.map((item: any) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        {!item.dispensed && (
                          <input
                            type="checkbox"
                            checked={selectedItems.has(item.id)}
                            onChange={() => toggleItem(item.id)}
                            className="h-4 w-4"
                          />
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{item.drug?.name}</TableCell>
                      <TableCell>{item.dosage}</TableCell>
                      <TableCell>{item.frequency}</TableCell>
                      <TableCell>{item.durationDays}d</TableCell>
                      <TableCell>{item.route}</TableCell>
                      <TableCell className="text-sm">{item.instructions || "-"}</TableCell>
                      <TableCell>
                        {item.dispensed ? (
                          <Badge variant="success">Dispensed</Badge>
                        ) : (
                          <Badge variant="warning">Pending</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
