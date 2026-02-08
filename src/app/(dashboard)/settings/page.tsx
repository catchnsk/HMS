"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Doctor Schedules</CardTitle>
            <CardDescription>Manage doctor availability and slot configuration</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Doctor schedules are seeded with default values (Mon-Sat, 9:00-17:00, 15min slots).
              Use the database or API to modify.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Drug Catalog</CardTitle>
            <CardDescription>Manage drug catalog for prescriptions</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {40} drugs seeded. Additional drugs can be added via the API.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lab Test Catalog</CardTitle>
            <CardDescription>Manage lab test catalog and result templates</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {20} lab tests seeded with result templates and reference ranges.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>ICD-10 Codes</CardTitle>
            <CardDescription>Diagnosis code catalog</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {60} commonly used ICD-10 codes seeded. Searchable from the consultation page.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
