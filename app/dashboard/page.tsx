import Link from "next/link"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { UserPlus, Hospital, ClipboardList, Pencil } from "lucide-react"

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Manage hospitals and administrators for the Alivepost platform.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Hospital className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="mt-2">Enroll Hospital</CardTitle>
            <CardDescription>
              Register a new hospital and issue its login credentials.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/dashboard/enroll-hospital">Enroll hospital</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Pencil className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="mt-2">Manage Hospitals</CardTitle>
            <CardDescription>
              Update hospital info, credentials and the per-day patient cost
              charged on enrollment.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/dashboard/hospitals">Manage hospitals</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <UserPlus className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="mt-2">Create Admin</CardTitle>
            <CardDescription>
              Provision a new administrator account with a User ID and password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/dashboard/create-admin">Create admin</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <ClipboardList className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="mt-2">Progress Data</CardTitle>
            <CardDescription>
              Find a patient by mobile and write structured data into a progress
              entry&apos;s jsonField.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/dashboard/patient-progress">Edit progress data</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
