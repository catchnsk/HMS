"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/lib/utils";

const statusColors: Record<string, "default" | "warning" | "success" | "destructive" | "secondary"> = {
  WAITING: "warning",
  IN_CONSULTATION: "default",
  COMPLETED: "success",
  BILLED: "secondary",
  DISCHARGED: "secondary",
  CANCELLED: "destructive",
};

export default function PatientDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [patient, setPatient] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/patients/${id}`)
      .then((r) => r.json())
      .then((data) => { setPatient(data); setLoading(false); });
  }, [id]);

  if (loading) return <p className="text-center py-8 text-muted-foreground">Loading...</p>;
  if (!patient) return <p className="text-center py-8 text-destructive">Patient not found</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{patient.firstName} {patient.lastName}</h1>
        <Badge variant="outline" className="text-base px-3 py-1">{patient.mrn}</Badge>
      </div>

      <Card>
        <CardHeader><CardTitle>Demographics</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div><span className="text-muted-foreground">Gender:</span> <span className="font-medium ml-1">{patient.gender}</span></div>
            <div><span className="text-muted-foreground">DOB:</span> <span className="font-medium ml-1">{patient.dateOfBirth ? formatDate(patient.dateOfBirth) : "N/A"}</span></div>
            <div><span className="text-muted-foreground">Phone:</span> <span className="font-medium ml-1">{patient.phone}</span></div>
            <div><span className="text-muted-foreground">Email:</span> <span className="font-medium ml-1">{patient.email || "N/A"}</span></div>
            <div><span className="text-muted-foreground">Blood Group:</span> <span className="font-medium ml-1">{patient.bloodGroup || "N/A"}</span></div>
            <div><span className="text-muted-foreground">Address:</span> <span className="font-medium ml-1">{patient.address || "N/A"}</span></div>
            <div><span className="text-muted-foreground">Emergency:</span> <span className="font-medium ml-1">{patient.emergencyContactName || "N/A"} {patient.emergencyContactPhone ? `(${patient.emergencyContactPhone})` : ""}</span></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Visit History</CardTitle>
        </CardHeader>
        <CardContent>
          {patient.visits?.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No visits yet</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Token</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patient.visits?.map((v: any) => (
                  <TableRow key={v.id} className="cursor-pointer" onClick={() => router.push(`/visits/${v.id}`)}>
                    <TableCell>{formatDateTime(v.createdAt)}</TableCell>
                    <TableCell>{v.tokenNumber}</TableCell>
                    <TableCell><Badge variant="outline">{v.visitType}</Badge></TableCell>
                    <TableCell>{v.doctor?.fullName}</TableCell>
                    <TableCell>{v.department?.name}</TableCell>
                    <TableCell><Badge variant={statusColors[v.status] || "default"}>{v.status}</Badge></TableCell>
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
