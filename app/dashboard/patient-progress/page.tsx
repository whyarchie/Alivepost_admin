import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { ProgressJsonEditor } from "@/components/progress-json-editor"

export default function PatientProgressPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">Progress Data</h1>
        <p className="text-muted-foreground">
          Find a patient by mobile number, pick a condition and a progress entry,
          and write structured data into its <code>jsonField</code>. You can also
          delete a single condition or the entire patient from here.
        </p>
      </div>

      <ProgressJsonEditor />
    </div>
  )
}
