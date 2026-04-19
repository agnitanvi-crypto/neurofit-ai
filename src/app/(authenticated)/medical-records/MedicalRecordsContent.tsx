"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { FileText, Upload } from "lucide-react";
import { addMedicalRecord } from "@/lib/supabase/actions/medical-records";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface MedicalRecord {
  id: string;
  type: string;
  date: string;
  notes: string;
  file: string;
}

interface MedicalRecordsContentProps {
  records: MedicalRecord[];
}

export function MedicalRecordsContent({ records }: MedicalRecordsContentProps) {
  const [form, setForm] = useState({
    type: "lab_report",
    title: "",
    description: "",
    fileName: "",
    recordDate: new Date().toISOString().split('T')[0],
  });
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.title || !form.fileName) {
      toast.error("Please fill in all required fields");
      return;
    }
    
    startTransition(async () => {
      try {
        await addMedicalRecord({
          record_type: form.type as any,
          title: form.title,
          description: form.description || null,
          file_url: null,
          file_name: form.fileName,
          file_size_bytes: null,
          doctor_name: null,
          facility_name: null,
          record_date: form.recordDate,
        });
        
        toast.success("Medical record added successfully!");
        setForm({
          type: "lab_report",
          title: "",
          description: "",
          fileName: "",
          recordDate: new Date().toISOString().split('T')[0],
        });
        router.refresh();
      } catch (error) {
        toast.error("Failed to add medical record");
        console.error(error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold text-foreground">Medical Records</h1>
        <p className="text-muted-foreground">Store and access your medical reports</p>
      </motion.div>

      {/* Upload area */}
      <div className="rounded-lg border-2 border-dashed border-border bg-card p-8">
        <Upload className="mx-auto h-10 w-10 text-muted-foreground" />
        <p className="mt-3 font-display font-medium text-foreground text-center">Upload a medical report</p>
        <p className="text-sm text-muted-foreground text-center">Add your medical records for safekeeping</p>
        
        <form onSubmit={handleUpload} className="mt-6 space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Record Type<span className="text-primary ml-0.5">*</span></label>
            <Select value={form.type} onValueChange={(val) => setForm({ ...form, type: val })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lab_report">Lab Report</SelectItem>
                <SelectItem value="prescription">Prescription</SelectItem>
                <SelectItem value="imaging">Imaging</SelectItem>
                <SelectItem value="vaccination">Vaccination</SelectItem>
                <SelectItem value="consultation">Consultation</SelectItem>
                <SelectItem value="diagnosis">Diagnosis</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Title<span className="text-primary ml-0.5">*</span></label>
            <input
              type="text"
              placeholder="e.g., Annual Blood Work"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">File Name<span className="text-primary ml-0.5">*</span></label>
            <input
              type="text"
              placeholder="Enter file name..."
              value={form.fileName}
              onChange={(e) => setForm({ ...form, fileName: e.target.value })}
              className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Record Date<span className="text-primary ml-0.5">*</span></label>
            <input
              type="date"
              value={form.recordDate}
              onChange={(e) => setForm({ ...form, recordDate: e.target.value })}
              className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Notes</label>
            <textarea
              placeholder="Optional notes..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="min-h-20 w-full rounded-md border border-input bg-muted/50 px-3 py-2 text-sm text-foreground outline-none ring-ring focus:ring-2"
            />
          </div>
          <button
            type="submit"
            className="h-10 w-full rounded-md bg-primary font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
            disabled={isPending}
          >
            {isPending ? "Adding..." : "Add Record"}
          </button>
        </form>
      </div>

      {/* Records table */}
      <div className="rounded-lg bg-card shadow-card overflow-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border">
            {["Type", "Date", "Notes", "File"].map((h) => (
              <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <span className="font-medium text-foreground">{r.type}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{r.date}</td>
                <td className="px-4 py-3 text-muted-foreground">{r.notes}</td>
                <td className="px-4 py-3">
                  <button className="text-sm text-primary hover:underline">{r.file}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
