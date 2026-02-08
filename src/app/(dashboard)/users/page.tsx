"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { UserPlus } from "lucide-react";

export default function UsersPage() {
  const { addToast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [departments, setDepartments] = useState<any[]>([]);
  const [form, setForm] = useState({
    username: "", password: "password123", fullName: "",
    role: "RECEPTIONIST", departmentId: "", consultationFee: "",
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetch("/api/users?active=all").then((r) => r.json()).then((d) => { setUsers(d); setLoading(false); });
  }, []);

  useEffect(() => {
    // Fetch departments from any doctor user's department list - simplified approach
    fetch("/api/users?role=DOCTOR").then((r) => r.json()).then((docs) => {
      const depts = docs.reduce((acc: any[], d: any) => {
        if (d.department && !acc.find((x: any) => x.id === d.departmentId)) {
          acc.push({ id: d.departmentId, name: d.department.name });
        }
        return acc;
      }, []);
      setDepartments(depts);
    }).catch(() => {});
  }, []);

  async function createUser() {
    setCreating(true);
    const payload: Record<string, unknown> = {
      username: form.username, password: form.password,
      fullName: form.fullName, role: form.role,
    };
    if (form.departmentId) payload.departmentId = form.departmentId;
    if (form.consultationFee) payload.consultationFee = Number(form.consultationFee);

    const res = await fetch("/api/users", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setCreating(false);
    if (res.ok) {
      const user = await res.json();
      addToast({ title: "User created", description: user.username, variant: "success" });
      setShowDialog(false);
      setForm({ username: "", password: "password123", fullName: "", role: "RECEPTIONIST", departmentId: "", consultationFee: "" });
      fetch("/api/users?active=all").then((r) => r.json()).then(setUsers);
    } else {
      const err = await res.json();
      addToast({ title: "Error", description: err.error, variant: "destructive" });
    }
  }

  async function toggleActive(userId: string, isActive: boolean) {
    await fetch(`/api/users/${userId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    setUsers((u) => u.map((x) => x.id === userId ? { ...x, isActive: !isActive } : x));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">User Management</h1>
        <Button onClick={() => setShowDialog(true)}><UserPlus className="h-4 w-4 mr-2" />Add User</Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.username}</TableCell>
                    <TableCell>{u.fullName}</TableCell>
                    <TableCell><Badge variant="outline">{u.role.replace("_", " ")}</Badge></TableCell>
                    <TableCell>{u.department?.name || "-"}</TableCell>
                    <TableCell><Badge variant={u.isActive ? "success" : "destructive"}>{u.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                    <TableCell>
                      <Button size="sm" variant="outline" onClick={() => toggleActive(u.id, u.isActive)}>
                        {u.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent onClose={() => setShowDialog(false)}>
          <DialogHeader><DialogTitle>Create New User</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Username</Label><Input value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Password</Label><Input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} /></div>
            </div>
            <div className="space-y-2"><Label>Full Name</Label><Input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Role</Label>
                <Select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                  <option value="ADMIN">Admin</option><option value="DOCTOR">Doctor</option><option value="NURSE">Nurse</option>
                  <option value="RECEPTIONIST">Receptionist</option><option value="LAB_TECH">Lab Tech</option>
                  <option value="PHARMACIST">Pharmacist</option><option value="BILLING_CLERK">Billing Clerk</option>
                </Select>
              </div>
              <div className="space-y-2"><Label>Department</Label>
                <Select value={form.departmentId} onChange={(e) => setForm((f) => ({ ...f, departmentId: e.target.value }))}>
                  <option value="">None</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Select>
              </div>
            </div>
            {form.role === "DOCTOR" && (
              <div className="space-y-2"><Label>Consultation Fee</Label><Input type="number" value={form.consultationFee} onChange={(e) => setForm((f) => ({ ...f, consultationFee: e.target.value }))} /></div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={createUser} disabled={creating || !form.username || !form.fullName}>{creating ? "Creating..." : "Create User"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
