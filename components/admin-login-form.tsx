"use client"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { adminLogin } from "@/lib/api"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { Loader2, Lock, ShieldCheck, User } from "lucide-react"

export function AdminLoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [userId, setUserId] = useState("")
  const [password, setPassword] = useState("")
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get("redirect") || "/dashboard"

  const loginMutation = useMutation({
    mutationFn: () => adminLogin(userId, password),
    onSuccess: (data) => {
      // The backend sets the httpOnly token cookie via Set-Cookie. Store a
      // small bit of admin info for the dashboard header.
      const adminInfo = {
        name: data?.data?.name || "Admin",
        userId: data?.data?.userId || userId,
      }
      localStorage.setItem("adminInfo", JSON.stringify(adminInfo))

      toast.success("Login Successful", {
        description: `Welcome back, ${adminInfo.name}!`,
      })
      window.location.href = redirectTo
    },
    onError: (error: Error) => {
      toast.error("Login Failed", {
        description: error.message || "Invalid credentials. Please try again.",
      })
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!userId.trim() || !password.trim()) {
      toast.error("Please fill in all fields")
      return
    }
    loginMutation.mutate()
  }

  return (
    <div className={cn("flex flex-col h-screen w-full", className)} {...props}>
      <Card className="overflow-hidden p-0 h-full w-full rounded-none border-none shadow-none">
        <CardContent className="grid p-0 md:grid-cols-2 h-full w-full overflow-hidden">
          <div className="flex items-center justify-center h-full w-full bg-white dark:bg-zinc-950">
            <form
              onSubmit={handleSubmit}
              className="p-6 md:p-8 w-full max-w-md mx-auto space-y-6"
            >
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-2">
                  <ShieldCheck className="h-7 w-7 text-primary" />
                </div>
                <h1 className="text-2xl font-bold">Admin Console</h1>
                <p className="text-balance text-muted-foreground">
                  Sign in to manage the Alivepost platform
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="userId">User ID</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="userId"
                      type="text"
                      placeholder="super_admin"
                      className="pl-9"
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      required
                      disabled={loginMutation.isPending}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      className="pl-9"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={loginMutation.isPending}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="default"
                  className="w-full"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    "Sign in"
                  )}
                </Button>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                Restricted area. Authorized administrators only.
              </p>
            </form>
          </div>

          <div className="relative hidden md:flex items-center justify-center bg-primary/5">
            <div className="flex flex-col items-center gap-4 px-10 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10">
                <ShieldCheck className="h-10 w-10 text-primary" />
              </div>
              <h2 className="text-3xl font-bold tracking-tight">Alivepost</h2>
              <p className="max-w-xs text-muted-foreground">
                Administration console for managing admins and platform access.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
