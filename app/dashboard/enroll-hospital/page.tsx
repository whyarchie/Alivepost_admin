import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { EnrollHospitalForm } from "@/components/enroll-hospital-form"

export default function EnrollHospitalPage() {
  return (
    <div className="mx-auto w-full max-w-lg space-y-6">
      <div className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">Enroll Hospital</h1>
        <p className="text-muted-foreground">
          Register a new hospital and create its login credentials.
        </p>
      </div>

      <EnrollHospitalForm />
    </div>
  )
}
