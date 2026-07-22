"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { Loader2, Building2, Phone, MapPin, IdCard, Lock, Smartphone, Mail, IndianRupee } from "lucide-react"

import { enrollHospital } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export function EnrollHospitalForm() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [helplineNumber, setHelplineNumber] = useState("")
  const [contactNumber, setContactNumber] = useState("")
  const [email, setEmail] = useState("")
  const [address, setAddress] = useState("")
  const [userId, setUserId] = useState("")
  const [password, setPassword] = useState("")
  const [perDayPatientCost, setPerDayPatientCost] = useState("100")

  const mutation = useMutation({
    mutationFn: () =>
      enrollHospital({
        name,
        helplineNumber,
        // Send the contact number only when provided; it's optional.
        ...(contactNumber.trim() ? { contactNumber: contactNumber.trim() } : {}),
        email,
        address,
        userId,
        password,
        // Optional — the backend defaults to ₹100/day when omitted.
        ...(perDayPatientCost.trim()
          ? { perDayPatientCost: Number(perDayPatientCost) }
          : {}),
      }),
    onSuccess: (data) => {
      toast.success("Hospital enrolled", {
        description: `${data?.data?.name || name} can now sign in with "${
          data?.data?.userId || userId
        }".`,
      })
      router.push("/dashboard")
    },
    onError: (error: Error) => {
      toast.error("Could not enroll hospital", {
        description: error.message,
      })
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (
      !name.trim() ||
      !helplineNumber.trim() ||
      !email.trim() ||
      !address.trim() ||
      !userId.trim() ||
      !password.trim()
    ) {
      toast.error("Please fill in all required fields")
      return
    }
    if (
      perDayPatientCost.trim() &&
      (!Number.isInteger(Number(perDayPatientCost)) || Number(perDayPatientCost) <= 0)
    ) {
      toast.error("Per-day patient cost must be a positive whole number")
      return
    }
    mutation.mutate()
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Hospital name</Label>
            <div className="relative">
              <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="name"
                type="text"
                placeholder="Apollo Hospital Delhi"
                className="pl-9"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={mutation.isPending}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="helplineNumber">Helpline number</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="helplineNumber"
                type="tel"
                inputMode="numeric"
                placeholder="01126825000"
                className="pl-9"
                value={helplineNumber}
                onChange={(e) => setHelplineNumber(e.target.value)}
                required
                disabled={mutation.isPending}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              10–15 digits, numbers only (no spaces or dashes).
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contactNumber">Contact number (optional)</Label>
            <div className="relative">
              <Smartphone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="contactNumber"
                type="tel"
                inputMode="numeric"
                placeholder="9876543210"
                className="pl-9"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                disabled={mutation.isPending}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Billing contact used to prefill payment checkout. 10–15 digits.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="billing@apollodelhi.com"
                className="pl-9"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={mutation.isPending}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <div className="relative">
              <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Textarea
                id="address"
                placeholder="Sarita Vihar, Delhi Mathura Road, New Delhi - 110076"
                className="pl-9"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                disabled={mutation.isPending}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              At least 10 characters.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="perDayPatientCost">Per-day patient cost (₹)</Label>
            <div className="relative">
              <IndianRupee className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="perDayPatientCost"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                placeholder="100"
                className="pl-9"
                value={perDayPatientCost}
                onChange={(e) => setPerDayPatientCost(e.target.value)}
                disabled={mutation.isPending}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Charged to the hospital&apos;s wallet for each day a patient is
              enrolled. Defaults to ₹100/day if left empty.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="userId">User ID</Label>
            <div className="relative">
              <IdCard className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="userId"
                type="text"
                placeholder="apollo_delhi"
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
                Enrolling...
              </>
            ) : (
              "Enroll hospital"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
