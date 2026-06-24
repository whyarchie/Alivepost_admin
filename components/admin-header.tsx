"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { LogOut, ShieldCheck } from "lucide-react"

interface AdminInfo {
  name: string
  userId: string
}

export function AdminHeader() {
  const [admin, setAdmin] = useState<AdminInfo | null>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem("adminInfo")
      if (raw) setAdmin(JSON.parse(raw))
    } catch {
      // ignore malformed storage
    }
  }, [])

  function handleLogout() {
    localStorage.removeItem("adminInfo")
    // Clear the token cookie and let middleware send us to /login.
    document.cookie = "token=; path=/; max-age=0; samesite=lax"
    window.location.href = "/login?logout=1"
  }

  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <span className="font-semibold">Alivepost Admin</span>
        </Link>

        <div className="flex items-center gap-3">
          {admin && (
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {admin.name}{" "}
              <span className="text-muted-foreground/70">({admin.userId})</span>
            </span>
          )}
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>
    </header>
  )
}
