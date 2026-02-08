"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { X, Plus, Check } from "lucide-react";

export default function ConsultationPage() {
  const { visitId } = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const [tab, setTab] = useState("vitals");
  const [visit, setVisit] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Vitals state
  const [vitals, setVitals] = useState({ bpSystolic: "", bpDiastolic: "", pulse: "", temperature: "", weight: "", spo2: "" });

  // Consultation state
  const [consultation, setConsultation] = useState({ chiefComplaint: "", clinicalNotes: "" });
  const [consultationExists, setConsultationExists] = useState(false);

  // Diagnosis state
  const [icdSearch, setIcdSearch] = useState("");
  const [icdResults, setIcdResults] = useState<any[]>([]);
  const [diagnoses, setDiagnoses] = useState<any[]>([]);

  // Prescription state
  const [drugSearch, setDrugSearch] = useState("");
  const [drugResults, setDrugResults] = useState<any[]>([]);
  const [rxItems, setRxItems] = useState<any[]>([]);
  const [rxForm, setRxForm] = useState({ drugId: "", drugName: "", dosage: "1 tablet", frequency: "BD", durationDays: 5, route: "Oral", instructions: "" });

  // Lab order state
  const [labSearch, setLabSearch] = useState("");
  const [labResults, setLabResults] = useState<any[]>([]);
  const [labOrders, setLabOrders] = useState<any[]>([]);

  const fetchVisit = useCallback(async () => {
    const res = await fetch(`/api/visits/${visitId}`);
    const data = await res.json();
    setVisit(data);
    setLoading(false);

    // Populate existing data
    if (data.vitals?.length > 0) {
      const v = data.vitals[0];
      setVitals({ bpSystolic: v.bpSystolic || "", bpDiastolic: v.bpDiastolic || "", pulse: v.pulse || "", temperature: v.temperature || "", weight: v.weight || "", spo2: v.spo2 || "" });
    }
    if (data.consultation) {
      setConsultation({ chiefComplaint: data.consultation.chiefComplaint || "", clinicalNotes: data.consultation.clinicalNotes || "" });
      setConsultationExists(true);
      setDiagnoses(data.consultation.diagnoses || []);
    }
    if (data.prescription?.items) {
      setRxItems(data.prescription.items.map((i: any) => ({
        drugId: i.drugId, drugName: i.drug?.name, dosage: i.dosage, frequency: i.frequency,
        durationDays: i.durationDays, route: i.route, instructions: i.instructions || "",
      })));
    }
    setLabOrders(data.labOrders || []);
  }, [visitId]);

  useEffect(() => { fetchVisit(); }, [fetchVisit]);

  // ICD-10 search
  useEffect(() => {
    if (icdSearch.length >= 2) {
      fetch(`/api/catalogs/icd10?q=${encodeURIComponent(icdSearch)}`).then((r) => r.json()).then(setIcdResults);
    } else setIcdResults([]);
  }, [icdSearch]);

  // Drug search
  useEffect(() => {
    if (drugSearch.length >= 2) {
      fetch(`/api/catalogs/drugs?q=${encodeURIComponent(drugSearch)}`).then((r) => r.json()).then(setDrugResults);
    } else setDrugResults([]);
  }, [drugSearch]);

  // Lab test search
  useEffect(() => {
    if (labSearch.length >= 2) {
      fetch(`/api/catalogs/lab-tests?q=${encodeURIComponent(labSearch)}`).then((r) => r.json()).then(setLabResults);
    } else setLabResults([]);
  }, [labSearch]);

  // Save vitals
  async function saveVitals() {
    const body: Record<string, unknown> = {};
    if (vitals.bpSystolic) body.bpSystolic = Number(vitals.bpSystolic);
    if (vitals.bpDiastolic) body.bpDiastolic = Number(vitals.bpDiastolic);
    if (vitals.pulse) body.pulse = Number(vitals.pulse);
    if (vitals.temperature) body.temperature = Number(vitals.temperature);
    if (vitals.weight) body.weight = Number(vitals.weight);
    if (vitals.spo2) body.spo2 = Number(vitals.spo2);

    const res = await fetch(`/api/visits/${visitId}/vitals`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    if (res.ok) addToast({ title: "Vitals saved", variant: "success" });
    else addToast({ title: "Failed to save vitals", variant: "destructive" });
  }

  // Save consultation notes
  async function saveConsultation() {
    const method = consultationExists ? "PUT" : "POST";
    const res = await fetch(`/api/consultations/${visitId}`, {
      method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(consultation),
    });
    if (res.ok) {
      setConsultationExists(true);
      addToast({ title: "Notes saved", variant: "success" });
      const data = await res.json();
      setDiagnoses(data.diagnoses || diagnoses);
    } else addToast({ title: "Failed to save notes", variant: "destructive" });
  }

  // Add diagnosis
  async function addDiagnosis(code: any) {
    if (!consultationExists) { addToast({ title: "Save consultation notes first", variant: "destructive" }); return; }
    const res = await fetch("/api/diagnoses", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consultationId: visit.consultation?.id, icdCode: code.code, description: code.description, isPrimary: diagnoses.length === 0 }),
    });
    if (res.ok) {
      const diag = await res.json();
      setDiagnoses((d) => [...d, diag]);
      setIcdSearch("");
      setIcdResults([]);
    }
  }

  // Remove diagnosis
  async function removeDiagnosis(diagId: string) {
    await fetch("/api/diagnoses", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ _action: "delete", id: diagId }),
    });
    setDiagnoses((d) => d.filter((x) => x.id !== diagId));
  }

  // Add rx item to list
  function addRxItem() {
    if (!rxForm.drugId) return;
    setRxItems((items) => [...items, { ...rxForm }]);
    setRxForm({ drugId: "", drugName: "", dosage: "1 tablet", frequency: "BD", durationDays: 5, route: "Oral", instructions: "" });
    setDrugSearch("");
    setDrugResults([]);
  }

  // Save prescription
  async function savePrescription() {
    if (rxItems.length === 0) return;
    const res = await fetch(`/api/prescriptions/${visitId}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: rxItems.map((i) => ({ drugId: i.drugId, dosage: i.dosage, frequency: i.frequency, durationDays: i.durationDays, route: i.route, instructions: i.instructions })) }),
    });
    if (res.ok) addToast({ title: "Prescription saved", variant: "success" });
    else addToast({ title: "Failed to save", variant: "destructive" });
  }

  // Order lab test
  async function orderLabTest(test: any) {
    const res = await fetch("/api/lab-orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitId, testId: test.id }),
    });
    if (res.ok) {
      const order = await res.json();
      setLabOrders((o) => [...o, order]);
      setLabSearch("");
      setLabResults([]);
      addToast({ title: `Ordered: ${test.name}`, variant: "success" });
    }
  }

  // Complete consultation
  async function completeConsultation() {
    if (diagnoses.length === 0) { addToast({ title: "Add at least 1 diagnosis", variant: "destructive" }); return; }
    if (rxItems.length > 0) await savePrescription();
    const res = await fetch(`/api/visits/${visitId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "COMPLETED" }),
    });
    if (res.ok) {
      addToast({ title: "Consultation completed", variant: "success" });
      router.push(`/visits/${visitId}`);
    }
  }

  if (loading) return <p className="text-center py-8 text-muted-foreground">Loading...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Consultation - Token #{visit?.tokenNumber}</h1>
          <p className="text-muted-foreground">{visit?.patient?.firstName} {visit?.patient?.lastName} ({visit?.patient?.mrn})</p>
        </div>
        <Button onClick={completeConsultation} className="bg-green-600 hover:bg-green-700">
          <Check className="h-4 w-4 mr-2" />Complete Consultation
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full justify-start">
          <TabsTrigger value="vitals">Vitals</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="diagnosis">Diagnosis</TabsTrigger>
          <TabsTrigger value="prescription">Prescription</TabsTrigger>
          <TabsTrigger value="lab">Lab Orders</TabsTrigger>
        </TabsList>

        <TabsContent value="vitals">
          <Card>
            <CardHeader><CardTitle>Record Vitals</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2"><Label>BP Systolic (mmHg)</Label><Input type="number" value={vitals.bpSystolic} onChange={(e) => setVitals((v) => ({ ...v, bpSystolic: e.target.value }))} /></div>
                <div className="space-y-2"><Label>BP Diastolic (mmHg)</Label><Input type="number" value={vitals.bpDiastolic} onChange={(e) => setVitals((v) => ({ ...v, bpDiastolic: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Pulse (bpm)</Label><Input type="number" value={vitals.pulse} onChange={(e) => setVitals((v) => ({ ...v, pulse: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Temperature (°F)</Label><Input type="number" step="0.1" value={vitals.temperature} onChange={(e) => setVitals((v) => ({ ...v, temperature: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Weight (kg)</Label><Input type="number" step="0.1" value={vitals.weight} onChange={(e) => setVitals((v) => ({ ...v, weight: e.target.value }))} /></div>
                <div className="space-y-2"><Label>SpO2 (%)</Label><Input type="number" value={vitals.spo2} onChange={(e) => setVitals((v) => ({ ...v, spo2: e.target.value }))} /></div>
              </div>
              <Button onClick={saveVitals} className="mt-4">Save Vitals</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes">
          <Card>
            <CardHeader><CardTitle>Consultation Notes</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2"><Label>Chief Complaint</Label><Textarea rows={3} value={consultation.chiefComplaint} onChange={(e) => setConsultation((c) => ({ ...c, chiefComplaint: e.target.value }))} placeholder="e.g., Fever x 3 days, cough" /></div>
              <div className="space-y-2"><Label>Clinical Notes / Examination Findings</Label><Textarea rows={5} value={consultation.clinicalNotes} onChange={(e) => setConsultation((c) => ({ ...c, clinicalNotes: e.target.value }))} placeholder="Examination findings, observations..." /></div>
              <Button onClick={saveConsultation}>Save Notes</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="diagnosis">
          <Card>
            <CardHeader><CardTitle>Diagnosis (ICD-10)</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Search ICD-10 Code</Label>
                <Input value={icdSearch} onChange={(e) => setIcdSearch(e.target.value)} placeholder="Type to search e.g., fever, J06..." />
                {icdResults.length > 0 && (
                  <div className="border rounded-md max-h-48 overflow-y-auto">
                    {icdResults.map((code: any) => (
                      <div key={code.id} className="px-3 py-2 cursor-pointer hover:bg-accent text-sm" onClick={() => addDiagnosis(code)}>
                        <span className="font-medium">{code.code}</span> - {code.description}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {diagnoses.length > 0 && (
                <div className="space-y-2">
                  {diagnoses.map((d: any) => (
                    <div key={d.id} className="flex items-center justify-between border rounded-md px-3 py-2">
                      <div className="flex items-center gap-2">
                        {d.isPrimary && <Badge variant="default">Primary</Badge>}
                        <span className="font-medium">{d.icdCode}</span> - {d.description}
                      </div>
                      <button onClick={() => removeDiagnosis(d.id)} className="text-destructive hover:text-destructive/80"><X className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="prescription">
          <Card>
            <CardHeader><CardTitle>Prescription</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-md p-4 space-y-3 bg-muted/50">
                <div className="space-y-2">
                  <Label>Search Drug</Label>
                  <Input value={drugSearch} onChange={(e) => setDrugSearch(e.target.value)} placeholder="Type drug name..." />
                  {drugResults.length > 0 && (
                    <div className="border rounded-md max-h-40 overflow-y-auto bg-background">
                      {drugResults.map((d: any) => (
                        <div key={d.id} className="px-3 py-2 cursor-pointer hover:bg-accent text-sm" onClick={() => {
                          setRxForm((f) => ({ ...f, drugId: d.id, drugName: d.name }));
                          setDrugSearch(d.name); setDrugResults([]);
                        }}>
                          {d.name} ({d.genericName}) - {d.strength}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-5 gap-3">
                  <div className="space-y-1"><Label>Dosage</Label><Input value={rxForm.dosage} onChange={(e) => setRxForm((f) => ({ ...f, dosage: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Frequency</Label><Select value={rxForm.frequency} onChange={(e) => setRxForm((f) => ({ ...f, frequency: e.target.value }))}><option>OD</option><option>BD</option><option>TDS</option><option>QID</option><option>SOS</option></Select></div>
                  <div className="space-y-1"><Label>Days</Label><Input type="number" value={rxForm.durationDays} onChange={(e) => setRxForm((f) => ({ ...f, durationDays: Number(e.target.value) }))} /></div>
                  <div className="space-y-1"><Label>Route</Label><Select value={rxForm.route} onChange={(e) => setRxForm((f) => ({ ...f, route: e.target.value }))}><option>Oral</option><option>IV</option><option>IM</option><option>Topical</option><option>Inhaler</option></Select></div>
                  <div className="flex items-end"><Button onClick={addRxItem} disabled={!rxForm.drugId}><Plus className="h-4 w-4" /></Button></div>
                </div>
              </div>

              {rxItems.length > 0 && (
                <>
                  <Table>
                    <TableHeader><TableRow><TableHead>Drug</TableHead><TableHead>Dosage</TableHead><TableHead>Frequency</TableHead><TableHead>Duration</TableHead><TableHead>Route</TableHead><TableHead></TableHead></TableRow></TableHeader>
                    <TableBody>
                      {rxItems.map((item, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">{item.drugName}</TableCell>
                          <TableCell>{item.dosage}</TableCell>
                          <TableCell>{item.frequency}</TableCell>
                          <TableCell>{item.durationDays}d</TableCell>
                          <TableCell>{item.route}</TableCell>
                          <TableCell><button onClick={() => setRxItems((items) => items.filter((_, j) => j !== i))} className="text-destructive"><X className="h-4 w-4" /></button></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <Button onClick={savePrescription}>Save Prescription</Button>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lab">
          <Card>
            <CardHeader><CardTitle>Lab Orders</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Order Lab Test</Label>
                <Input value={labSearch} onChange={(e) => setLabSearch(e.target.value)} placeholder="Search lab tests..." />
                {labResults.length > 0 && (
                  <div className="border rounded-md max-h-48 overflow-y-auto">
                    {labResults.map((test: any) => (
                      <div key={test.id} className="px-3 py-2 cursor-pointer hover:bg-accent text-sm flex justify-between" onClick={() => orderLabTest(test)}>
                        <span>{test.name}</span>
                        <span className="text-muted-foreground">Rs. {test.price}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {labOrders.length > 0 && (
                <Table>
                  <TableHeader><TableRow><TableHead>Test</TableHead><TableHead>Status</TableHead><TableHead>Results</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {labOrders.map((order: any) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.test?.name}</TableCell>
                        <TableCell><Badge variant={order.status === "COMPLETED" ? "success" : "warning"}>{order.status}</Badge></TableCell>
                        <TableCell>
                          {order.results?.map((r: any) => (
                            <span key={r.id} className={`mr-3 text-sm ${r.isAbnormal ? "text-destructive font-bold" : ""}`}>
                              {r.parameterName}: {r.value} {r.unit}
                            </span>
                          ))}
                        </TableCell>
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
