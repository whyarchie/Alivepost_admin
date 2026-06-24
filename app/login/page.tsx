import { Suspense } from "react"
import { AdminLoginForm } from "@/components/admin-login-form"

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full overflow-hidden">
      <Suspense fallback={<div className="h-screen w-full" />}>
        <AdminLoginForm className="h-screen w-full" />
      </Suspense>
    </div>
  )
}
