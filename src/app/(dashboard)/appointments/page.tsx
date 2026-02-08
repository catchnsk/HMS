"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { formatTime } from "@/lib/utils";
import { CheckCircle } from "lucide-react";

export default function AppointmentsPage() {
  const { addToast } = useToast();
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [slots, setSlots] = useState<any[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookDialog, setBookDialog] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [patientSearch, setPatientSearch] = useState("");
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    fetch("/api/users?role=DOCTOR").then((r) => r.json()).then(setDoctors).catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedDoctor && date) {
      setLoadingSlots(true);
      fetch(`/api/appointments/slots?doctorId=${selectedDoctor}&date=${date}`)
        .then((r) => r.json()).then((d) => { setSlots(d.slots || []); setLoadingSlots(false); });
    }
  }, [selectedDoctor, date]);

  useEffect(() => {
    if (patientSearch.length >= 2) {
      fetch(`/api/patients?q=${encodeURIComponent(patientSearch)}`).then((r) => r.json()).then((d) => setPatients(d.patients || []));
    }
  }, [patientSearch]);

  async function bookAppointment() {
    if (!selectedPatient || !selectedSlot) return;
    setBooking(true);
    const res = await fetch("/api/appointments", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ patientId: selectedPatient, doctorId: selectedDoctor, slotStart: selectedSlot.start, slotEnd: selectedSlot.end }),
    });
    setBooking(false);
    if (res.ok) {
      addToast({ title: "Appointment booked", variant: "success" });
      setBookDialog(false);
      setSelectedPatient("");
      setPatientSearch("");
      // Refresh slots
      fetch(`/api/appointments/slots?doctorId=${selectedDoctor}&date=${date}`)
        .then((r) => r.json()).then((d) => setSlots(d.slots || []));
    } else {
      const err = await res.json();
      addToast({ title: "Error", description: err.error, variant: "destructive" });
    }
  }

  async function checkIn(appointmentId: string) {
    const res = await fetch(`/api/appointments/${appointmentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CHECKED_IN" }),
    });
    if (res.ok) {
      addToast({ title: "Checked in, visit created", variant: "success" });
      fetch(`/api/appointments/slots?doctorId=${selectedDoctor}&date=${date}`)
        .then((r) => r.json()).then((d) => setSlots(d.slots || []));
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Appointments</h1>

      <div className="flex gap-4">
        <div className="w-64">
          <Label>Doctor</Label>
          <Select value={selectedDoctor} onChange={(e) => setSelectedDoctor(e.target.value)}>
            <option value="">Select Doctor</option>
            {doctors.map((d: any) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
          </Select>
        </div>
        <div className="w-48">
          <Label>Date</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {selectedDoctor && (
        <Card>
          <CardHeader><CardTitle>Time Slots</CardTitle></CardHeader>
          <CardContent>
            {loadingSlots ? (
              <p className="text-muted-foreground">Loading slots...</p>
            ) : slots.length === 0 ? (
              <p className="text-muted-foreground">Doctor not available on this day</p>
            ) : (
              <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
                {slots.map((slot, i) => (
                  <button
                    key={i}
                    disabled={!slot.available}
                    onClick={() => { if (slot.available) { setSelectedSlot(slot); setBookDialog(true); } }}
                    className={`p-2 text-xs rounded border text-center ${
                      slot.available
                        ? "border-green-300 bg-green-50 hover:bg-green-100 cursor-pointer"
                        : "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
                    }`}
                  >
                    <div className="font-medium">{formatTime(slot.start)}</div>
                    {!slot.available && slot.appointment?.patient && (
                      <div className="text-[10px] mt-0.5">{slot.appointment.patient.firstName} {slot.appointment.patient.lastName}</div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Today's booked appointments */}
      {selectedDoctor && slots.some((s) => !s.available) && (
        <Card>
          <CardHeader><CardTitle>Booked Appointments</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {slots.filter((s) => !s.available && s.appointment).map((slot, i) => (
                <div key={i} className="flex items-center justify-between border rounded-md px-4 py-3">
                  <div>
                    <span className="font-medium">{formatTime(slot.start)}</span>
                    <span className="mx-2">-</span>
                    <span>{slot.appointment.patient?.firstName} {slot.appointment.patient?.lastName}</span>
                    <span className="text-muted-foreground ml-2">({slot.appointment.patient?.mrn})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={slot.appointment.status === "CHECKED_IN" ? "success" : slot.appointment.status === "SCHEDULED" ? "warning" : "secondary"}>
                      {slot.appointment.status}
                    </Badge>
                    {slot.appointment.status === "SCHEDULED" && (
                      <Button size="sm" onClick={() => checkIn(slot.appointment.id)}>
                        <CheckCircle className="h-3 w-3 mr-1" />Check In
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={bookDialog} onOpenChange={setBookDialog}>
        <DialogContent onClose={() => setBookDialog(false)}>
          <DialogHeader><DialogTitle>Book Appointment - {selectedSlot && formatTime(selectedSlot.start)}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Search Patient</Label>
              <Input placeholder="Name, MRN or phone..." value={patientSearch} onChange={(e) => setPatientSearch(e.target.value)} />
              {patients.length > 0 && (
                <div className="border rounded-md max-h-40 overflow-y-auto">
                  {patients.map((p: any) => (
                    <div key={p.id} className={`px-3 py-2 cursor-pointer hover:bg-accent text-sm ${selectedPatient === p.id ? "bg-accent" : ""}`}
                      onClick={() => setSelectedPatient(p.id)}>
                      {p.firstName} {p.lastName} ({p.mrn}) - {p.phone}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookDialog(false)}>Cancel</Button>
            <Button onClick={bookAppointment} disabled={booking || !selectedPatient}>{booking ? "Booking..." : "Book Appointment"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
