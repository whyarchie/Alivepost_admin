"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { Loader2, IdCard, Lock, User } from "lucide-react"

import { createAdmin } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function CreateAdminForm() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [userId, setUserId] = useState("")
  const [password, setPassword] = useState("")

  const mutation = useMutation({
    mutationFn: () => createAdmin({ name, userId, password }),
    onSuccess: (data) => {
      toast.success("Admin created", {
        description: `${data?.data?.name || name} can now sign in.`,
      })
      router.push("/dashboard")
    },
    onError: (error: Error) => {
      toast.error("Could not create admin", {
        description: error.message,
      })
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !userId.trim() || !password.trim()) {
      toast.error("Please fill in all fields")
      return
    }
    mutation.mutate()
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="name"
                type="text"
                placeholder="Super Admin"
                className="pl-9"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={mutation.isPending}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="userId">User ID</Label>
            <div className="relative">
              <IdCard className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="userId"
                type="text"
                placeholder="super_admin"
                className="pl-9"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
                disabled={mutation.isPending}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              At least 4 characters: letters, numbers and underscores only.
            </p>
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
                disabled={mutation.isPending}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Min 8 characters with an uppercase letter, a lowercase letter and a
              number.
            </p>
          </div>

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create admin"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
