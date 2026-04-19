import { getMedicalRecords } from "@/lib/supabase/actions/medical-records";
import { getAuthUser } from "@/lib/supabase/actions/profile";
import { redirect } from "next/navigation";
import { MedicalRecordsContent } from "./MedicalRecordsContent";

export default async function MedicalRecordsPage() {
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  // Get medical records
  const recordsRaw = await getMedicalRecords();

  // Format records for display
  const records = recordsRaw.map(r => ({
    id: r.id,
    type: r.record_type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
    date: new Date(r.record_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    notes: r.description || 'No notes',
    file: r.file_name || 'Document.pdf',
  }));

  return <MedicalRecordsContent records={records} />;
}
