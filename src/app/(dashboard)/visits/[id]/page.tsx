"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Stethoscope, FileText, Receipt } from "lucide-react";

const statusSteps = ["WAITING", "IN_CONSULTATION", "COMPLETED", "BILLED", "DISCHARGED"];
const statusColors: Record<string, "default" | "warning" | "success" | "destructive" | "secondary"> = {
  WAITING: "warning", IN_CONSULTATION: "default", COMPLETED: "success", BILLED: "secondary", DISCHARGED: "secondary", CANCELLED: "destructive",
};

export default function VisitDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const [visit, setVisit] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/visits/${id}`).then((r) => r.json()).then((d) => { setVisit(d); setLoading(false); });
  }, [id]);

  async function updateStatus(status: string) {
    const res = await fetch(`/api/visits/${id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setVisit((v: any) => ({ ...v, status: data.status }));
      addToast({ title: "Status updated", variant: "success" });
    } else {
      const err = await res.json();
      addToast({ title: "Error", description: err.error, variant: "destructive" });
    }
  }

  if (loading) return <p className="text-center py-8 text-muted-foreground">Loading...</p>;
  if (!visit) return <p className="text-center py-8 text-destructive">Visit not found</p>;

  const currentStep = statusSteps.indexOf(visit.status);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Visit #{visit.tokenNumber}</h1>
          <p className="text-muted-foreground">{visit.patient?.firstName} {visit.patient?.lastName} ({visit.patient?.mrn})</p>
        </div>
        <Badge variant={statusColors[visit.status]} className="text-base px-4 py-1">{visit.status.replace("_", " ")}</Badge>
      </div>

      {/* Status progression */}
      <div className="flex items-center gap-1">
        {statusSteps.map((s, i) => (
          <div key={s} className="flex items-center">
            <div className={`h-8 px-3 rounded-full flex items-center text-xs font-medium ${i <= currentStep ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              {s.replace("_", " ")}
            </div>
            {i < statusSteps.length - 1 && <div className={`w-8 h-0.5 ${i < currentStep ? "bg-primary" : "bg-muted"}`} />}
          </div>
        ))}
      </div>

      {/* Patient & Visit Info */}
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Patient Info</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1">
            <p><span className="text-muted-foreground">Name:</span> {visit.patient?.firstName} {visit.patient?.lastName}</p>
            <p><span className="text-muted-foreground">MRN:</span> {visit.patient?.mrn}</p>
            <p><span className="text-muted-foreground">Gender:</span> {visit.patient?.gender}</p>
            <p><span className="text-muted-foreground">Phone:</span> {visit.patient?.phone}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Visit Info</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1">
            <p><span className="text-muted-foreground">Date:</span> {formatDateTime(visit.checkInTime)}</p>
            <p><span className="text-muted-foreground">Type:</span> {visit.visitType}</p>
            <p><span className="text-muted-foreground">Doctor:</span> {visit.doctor?.fullName}</p>
            <p><span className="text-muted-foreground">Department:</span> {visit.department?.name}</p>
          </CardContent>
        </Card>
      </div>

      {/* Vitals */}
      {visit.vitals?.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Vitals</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-4 text-sm">
              {visit.vitals[0].bpSystolic && <div><span className="text-muted-foreground">BP:</span> {visit.vitals[0].bpSystolic}/{visit.vitals[0].bpDiastolic} mmHg</div>}
              {visit.vitals[0].pulse && <div><span className="text-muted-foreground">Pulse:</span> {visit.vitals[0].pulse} bpm</div>}
              {visit.vitals[0].temperature && <div><span className="text-muted-foreground">Temp:</span> {visit.vitals[0].temperature}°F</div>}
              {visit.vitals[0].weight && <div><span className="text-muted-foreground">Weight:</span> {visit.vitals[0].weight} kg</div>}
              {visit.vitals[0].spo2 && <div><span className="text-muted-foreground">SpO2:</span> {visit.vitals[0].spo2}%</div>}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Consultation */}
      {visit.consultation && (
        <Card>
          <CardHeader><CardTitle>Consultation</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {visit.consultation.chiefComplaint && <div><span className="text-muted-foreground font-medium">Chief Complaint:</span><p>{visit.consultation.chiefComplaint}</p></div>}
            {visit.consultation.clinicalNotes && <div><span className="text-muted-foreground font-medium">Clinical Notes:</span><p>{visit.consultation.clinicalNotes}</p></div>}
            {visit.consultation.diagnoses?.length > 0 && (
              <div>
                <span className="text-muted-foreground font-medium">Diagnoses:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {visit.consultation.diagnoses.map((d: any) => (
                    <Badge key={d.id} variant={d.isPrimary ? "default" : "outline"}>{d.icdCode} - {d.description}</Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Prescription */}
      {visit.prescription?.items?.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Prescription</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Drug</TableHead><TableHead>Dosage</TableHead><TableHead>Frequency</TableHead><TableHead>Duration</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {visit.prescription.items.map((item: any) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.drug?.name}</TableCell>
                    <TableCell>{item.dosage}</TableCell>
                    <TableCell>{item.frequency}</TableCell>
                    <TableCell>{item.durationDays} days</TableCell>
                    <TableCell><Badge variant={item.dispensed ? "success" : "warning"}>{item.dispensed ? "Dispensed" : "Pending"}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Lab Orders */}
      {visit.labOrders?.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Lab Orders</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Test</TableHead><TableHead>Status</TableHead><TableHead>Results</TableHead></TableRow></TableHeader>
              <TableBody>
                {visit.labOrders.map((order: any) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.test?.name}</TableCell>
                    <TableCell><Badge variant={order.status === "COMPLETED" ? "success" : "warning"}>{order.status}</Badge></TableCell>
                    <TableCell>
                      {order.results?.map((r: any) => (
                        <span key={r.id} className={`mr-3 ${r.isAbnormal ? "text-destructive font-bold" : ""}`}>
                          {r.parameterName}: {r.value} {r.unit}
                        </span>
                      ))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        {visit.status === "WAITING" && (
          <Button onClick={() => router.push(`/consultation/${visit.id}`)}>
            <Stethoscope className="h-4 w-4 mr-2" />Start Consultation
          </Button>
        )}
        {visit.status === "IN_CONSULTATION" && (
          <Button onClick={() => router.push(`/consultation/${visit.id}`)}>
            <Stethoscope className="h-4 w-4 mr-2" />Continue Consultation
          </Button>
        )}
        {visit.status === "COMPLETED" && !visit.invoice && (
          <Button onClick={() => router.push(`/billing/${visit.id}`)}>
            <Receipt className="h-4 w-4 mr-2" />Generate Invoice
          </Button>
        )}
        {visit.invoice && (
          <Button variant="outline" onClick={() => router.push(`/billing/${visit.id}`)}>
            <Receipt className="h-4 w-4 mr-2" />View Invoice
          </Button>
        )}
      </div>
    </div>
  );
}
