"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  Loader2,
  Building2,
  Phone,
  MapPin,
  IdCard,
  Lock,
  Smartphone,
  Mail,
  IndianRupee,
  Pencil,
  ArrowLeft,
} from "lucide-react"

import {
  listHospitals,
  updateHospital,
  type Hospital,
  type UpdateHospitalData,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

function rupees(paise: number | undefined) {
  if (typeof paise !== "number") return "—"
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
}

export function ManageHospitals() {
  const [editing, setEditing] = useState<Hospital | null>(null)

  const hospitalsQuery = useQuery({
    queryKey: ["hospitals"],
    queryFn: listHospitals,
  })

  if (editing) {
    return <EditHospitalForm hospital={editing} onBack={() => setEditing(null)} />
  }

  if (hospitalsQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading hospitals...
      </div>
    )
  }

  if (hospitalsQuery.isError) {
    return (
      <p className="text-sm text-destructive">
        Could not load hospitals: {(hospitalsQuery.error as Error).message}
      </p>
    )
  }

  const hospitals = hospitalsQuery.data?.data ?? []

  if (hospitals.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No hospitals enrolled yet.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {hospitals.map((hospital) => (
        <Card key={hospital.id}>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="font-semibold">{hospital.name}</p>
              <p className="text-sm text-muted-foreground">
                {hospital.userId} · Helpline {hospital.helplineNumber}
              </p>
              <p className="text-sm text-muted-foreground">
                ₹{hospital.perDayPatientCost.toLocaleString("en-IN")}/day per
                patient · Wallet {rupees(hospital.balance)}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => setEditing(hospital)}
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function EditHospitalForm({
  hospital,
  onBack,
}: {
  hospital: Hospital
  onBack: () => void
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(hospital.name)
  const [helplineNumber, setHelplineNumber] = useState(hospital.helplineNumber)
  const [contactNumber, setContactNumber] = useState(hospital.contactNumber ?? "")
  const [email, setEmail] = useState(hospital.email ?? "")
  const [address, setAddress] = useState(hospital.address)
  const [userId, setUserId] = useState(hospital.userId)
  const [password, setPassword] = useState("")
  const [perDayPatientCost, setPerDayPatientCost] = useState(
    String(hospital.perDayPatientCost)
  )

  const mutation = useMutation({
    mutationFn: (data: UpdateHospitalData) => updateHospital(data),
    onSuccess: (res) => {
      toast.success("Hospital updated", {
        description: `${res.data.name} now costs ₹${res.data.perDayPatientCost}/day per patient.`,
      })
      queryClient.invalidateQueries({ queryKey: ["hospitals"] })
      onBack()
    },
    onError: (error: Error) => {
      toast.error("Could not update hospital", { description: error.message })
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const cost = Number(perDayPatientCost)
    if (!perDayPatientCost.trim() || !Number.isInteger(cost) || cost <= 0) {
      toast.error("Per-day patient cost must be a positive whole number")
      return
    }

    // Send only what changed; password only when a new one was typed.
    const updates: UpdateHospitalData = { hospitalId: hospital.id }
    if (name.trim() && name.trim() !== hospital.name) updates.name = name.trim()
    if (helplineNumber.trim() && helplineNumber.trim() !== hospital.helplineNumber)
      updates.helplineNumber = helplineNumber.trim()
    if (contactNumber.trim() && contactNumber.trim() !== (hospital.contactNumber ?? ""))
      updates.contactNumber = contactNumber.trim()
    if (email.trim() && email.trim() !== (hospital.email ?? "")) updates.email = email.trim()
    if (address.trim() && address.trim() !== hospital.address) updates.address = address.trim()
    if (userId.trim() && userId.trim() !== hospital.userId) updates.userId = userId.trim()
    if (password.trim()) updates.password = password.trim()
    if (cost !== hospital.perDayPatientCost) updates.perDayPatientCost = cost

    if (Object.keys(updates).length === 1) {
      toast.info("Nothing to update", {
        description: "Change at least one field before saving.",
      })
      return
    }

    mutation.mutate(updates)
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" />
        Back to hospitals
      </Button>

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
              <Label htmlFor="contactNumber">Contact number</Label>
              <div className="relative">
                <Smartphone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="contactNumber"
                  type="tel"
                  inputMode="numeric"
                  className="pl-9"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  disabled={mutation.isPending}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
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
                  className="pl-9"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  disabled={mutation.isPending}
                />
              </div>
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
                  className="pl-9"
                  value={perDayPatientCost}
                  onChange={(e) => setPerDayPatientCost(e.target.value)}
                  required
                  disabled={mutation.isPending}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Charged to the hospital&apos;s wallet for each day a patient is
                enrolled (e.g. 10-day enrollment = 10 × this amount).
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="userId">User ID</Label>
              <div className="relative">
                <IdCard className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="userId"
                  type="text"
                  className="pl-9"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  required
                  disabled={mutation.isPending}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Leave blank to keep the current password"
                  className="pl-9"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={mutation.isPending}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Min 8 characters with an uppercase letter, a lowercase letter
                and a number. Leave blank to keep the current password.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={onBack}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1" disabled={mutation.isPending}>
                {mutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
