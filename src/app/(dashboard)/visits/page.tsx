"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { formatTime } from "@/lib/utils";
import { Plus } from "lucide-react";

const statusColors: Record<string, "default" | "warning" | "success" | "destructive" | "secondary"> = {
  WAITING: "warning",
  IN_CONSULTATION: "default",
  COMPLETED: "success",
  BILLED: "secondary",
  DISCHARGED: "secondary",
  CANCELLED: "destructive",
};

export default function VisitsPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [statusFilter, setStatusFilter] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [patientSearch, setPatientSearch] = useState("");
  const [form, setForm] = useState({ patientId: "", doctorId: "", departmentId: "", visitType: "OPD" });
  const [creating, setCreating] = useState(false);

  const fetchVisits = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ date });
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/visits?${params}`);
    const data = await res.json();
    setVisits(data);
    setLoading(false);
  }, [date, statusFilter]);

  useEffect(() => { fetchVisits(); }, [fetchVisits]);

  useEffect(() => {
    fetch("/api/users?role=DOCTOR").then((r) => r.json()).then(setDoctors).catch(() => {});
  }, []);

  useEffect(() => {
    if (patientSearch.length >= 2) {
      fetch(`/api/patients?q=${encodeURIComponent(patientSearch)}`).then((r) => r.json()).then((d) => setPatients(d.patients || []));
    }
  }, [patientSearch]);

  // When doctor is selected, auto-fill department
  useEffect(() => {
    if (form.doctorId) {
      const doc = doctors.find((d: any) => d.id === form.doctorId);
      if (doc?.departmentId) setForm((f) => ({ ...f, departmentId: doc.departmentId }));
    }
  }, [form.doctorId, doctors]);

  async function createVisit() {
    setCreating(true);
    const res = await fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setCreating(false);
    if (res.ok) {
      const visit = await res.json();
      addToast({ title: "Visit created", description: `Token #${visit.tokenNumber}`, variant: "success" });
      setShowDialog(false);
      fetchVisits();
    } else {
      const err = await res.json();
      addToast({ title: "Error", description: err.error, variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Visits</h1>
        <Button onClick={() => setShowDialog(true)}><Plus className="h-4 w-4 mr-2" />New Visit</Button>
      </div>

      <div className="flex gap-4">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-48" />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48">
          <option value="">All Status</option>
          <option value="WAITING">Waiting</option>
          <option value="IN_CONSULTATION">In Consultation</option>
          <option value="COMPLETED">Completed</option>
          <option value="BILLED">Billed</option>
          <option value="DISCHARGED">Discharged</option>
        </Select>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          ) : visits.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No visits found</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Token</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>MRN</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visits.map((v: any) => (
                  <TableRow key={v.id} className="cursor-pointer" onClick={() => router.push(`/visits/${v.id}`)}>
                    <TableCell className="font-bold">{v.tokenNumber}</TableCell>
                    <TableCell>{v.patient?.firstName} {v.patient?.lastName}</TableCell>
                    <TableCell className="text-muted-foreground">{v.patient?.mrn}</TableCell>
                    <TableCell>{v.doctor?.fullName}</TableCell>
                    <TableCell><Badge variant="outline">{v.visitType}</Badge></TableCell>
                    <TableCell><Badge variant={statusColors[v.status]}>{v.status.replace("_", " ")}</Badge></TableCell>
                    <TableCell>{formatTime(v.checkInTime)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent onClose={() => setShowDialog(false)}>
          <DialogHeader><DialogTitle>Create New Visit</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Search Patient</Label>
              <Input placeholder="Type name, MRN or phone..." value={patientSearch} onChange={(e) => setPatientSearch(e.target.value)} />
              {patients.length > 0 && (
                <div className="border rounded-md max-h-40 overflow-y-auto">
                  {patients.map((p: any) => (
                    <div key={p.id} className={`px-3 py-2 cursor-pointer hover:bg-accent text-sm ${form.patientId === p.id ? "bg-accent" : ""}`}
                      onClick={() => setForm((f) => ({ ...f, patientId: p.id }))}>
                      {p.firstName} {p.lastName} ({p.mrn}) - {p.phone}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label>Doctor</Label>
              <Select value={form.doctorId} onChange={(e) => setForm((f) => ({ ...f, doctorId: e.target.value }))}>
                <option value="">Select Doctor</option>
                {doctors.map((d: any) => (<option key={d.id} value={d.id}>{d.fullName} - {d.department?.name}</option>))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Visit Type</Label>
              <Select value={form.visitType} onChange={(e) => setForm((f) => ({ ...f, visitType: e.target.value }))}>
                <option value="OPD">OPD</option>
                <option value="EMERGENCY">Emergency</option>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={createVisit} disabled={creating || !form.patientId || !form.doctorId}>
              {creating ? "Creating..." : "Create Visit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
