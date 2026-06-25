"use client"

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  Search, Loader2, User, Phone, Activity, Save, ClipboardList,
  ChevronRight, CalendarDays, CheckCircle2, AlertCircle,
} from "lucide-react"

import {
  adminGetPatientByMobile,
  adminUpdateProgressJson,
  type AdminPatientProfile,
  type AdminPatientCondition,
  type AdminProgressEntry,
} from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

const DEFAULT_JSON = "{\n  \n}"

function formatJson(value: unknown): string {
  if (value === null || value === undefined) return DEFAULT_JSON
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return DEFAULT_JSON
  }
}

function validateJson(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (e: any) {
    return { ok: false, error: `Invalid JSON: ${e?.message || "parse error"}` }
  }
  if (parsed === null || typeof parsed !== "object") {
    return { ok: false, error: "jsonField must be a JSON object or array" }
  }
  return { ok: true, value: parsed }
}

function fmtDate(d: string) {
  try {
    return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
  } catch {
    return d
  }
}

const STATUS_CLASS: Record<string, string> = {
  STABLE: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
  CRITICAL: "bg-red-500/15 text-red-700 border-red-500/30",
  RECOVERED: "bg-blue-500/15 text-blue-700 border-blue-500/30",
}

export function ProgressJsonEditor() {
  const [mobile, setMobile] = useState("")
  const [patient, setPatient] = useState<AdminPatientProfile | null>(null)
  const [conditionId, setConditionId] = useState<number | null>(null)
  const [progressId, setProgressId] = useState<number | null>(null)
  const [jsonText, setJsonText] = useState(DEFAULT_JSON)
  const [jsonError, setJsonError] = useState<string | null>(null)

  const condition: AdminPatientCondition | undefined =
    patient?.conditions.find((c) => c.id === conditionId)
  const progress: AdminProgressEntry | undefined =
    condition?.patientProgress.find((p) => p.id === progressId)

  const findMutation = useMutation({
    mutationFn: (m: string) => adminGetPatientByMobile(m),
    onSuccess: (res) => {
      setPatient(res.data)
      setConditionId(null)
      setProgressId(null)
      setJsonText(DEFAULT_JSON)
      setJsonError(null)
      const count = res.data?.conditions?.length ?? 0
      toast.success(`Found ${res.data.name}`, {
        description: count ? `${count} condition(s)` : "No conditions on record",
      })
    },
    onError: (e: Error) => {
      setPatient(null)
      toast.error("Lookup failed", { description: e.message })
    },
  })

  const saveMutation = useMutation({
    mutationFn: (vars: { progressId: number; jsonField: unknown }) =>
      adminUpdateProgressJson(vars.progressId, vars.jsonField),
    onSuccess: (res) => {
      // Reflect the saved value back into local state.
      setPatient((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          conditions: prev.conditions.map((c) => ({
            ...c,
            patientProgress: c.patientProgress.map((p) =>
              p.id === res.data.id ? { ...p, jsonField: res.data.jsonField } : p
            ),
          })),
        }
      })
      setJsonText(formatJson(res.data.jsonField))
      toast.success("Saved", { description: `Progress #${res.data.id} updated.` })
    },
    onError: (e: Error) => {
      toast.error("Save failed", { description: e.message })
    },
  })

  function handleFind(e: React.FormEvent) {
    e.preventDefault()
    if (!mobile.trim()) {
      toast.error("Enter a mobile number")
      return
    }
    findMutation.mutate(mobile.trim())
  }

  function selectProgress(p: AdminProgressEntry) {
    setProgressId(p.id)
    setJsonText(formatJson(p.jsonField))
    setJsonError(null)
  }

  function onJsonChange(text: string) {
    setJsonText(text)
    const result = validateJson(text)
    setJsonError(result.ok ? null : result.error)
  }

  function handleSave() {
    if (!progress) return
    const result = validateJson(jsonText)
    if (!result.ok) {
      setJsonError(result.error)
      toast.error(result.error)
      return
    }
    saveMutation.mutate({ progressId: progress.id, jsonField: result.value })
  }

  return (
    <div className="space-y-6">
      {/* ── 1. Find patient by mobile ─────────────────────── */}
      <Card>
        <CardContent>
          <form onSubmit={handleFind} className="space-y-2">
            <Label htmlFor="mobile">Patient mobile number</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="mobile"
                  type="tel"
                  inputMode="numeric"
                  placeholder="9876543210"
                  className="pl-9"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  disabled={findMutation.isPending}
                />
              </div>
              <Button type="submit" disabled={findMutation.isPending}>
                {findMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Searching</>
                ) : (
                  <><Search className="h-4 w-4" /> Find</>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {patient && (
        <>
          {/* Patient header */}
          <div className="flex items-center gap-3 rounded-lg border bg-card p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="font-semibold">{patient.name}</div>
              <div className="text-sm text-muted-foreground">{patient.mobileNumber}</div>
            </div>
          </div>

          {/* ── 2. Select a condition ─────────────────────── */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Activity className="h-4 w-4 text-muted-foreground" /> Select a condition
            </div>
            {patient.conditions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No conditions on record.</p>
            ) : (
              <div className="grid gap-2">
                {patient.conditions.map((c) => {
                  const active = c.id === conditionId
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => { setConditionId(c.id); setProgressId(null); setJsonText(DEFAULT_JSON); setJsonError(null) }}
                      className={cn(
                        "flex items-center justify-between rounded-lg border p-3 text-left transition-colors",
                        active ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                      )}
                    >
                      <div>
                        <div className="font-medium">{c.disease?.name || `Disease #${c.id}`}</div>
                        <div className="text-xs text-muted-foreground">
                          Since {fmtDate(c.startDate)} · {c.patientProgress.length} progress entr{c.patientProgress.length === 1 ? "y" : "ies"}
                        </div>
                      </div>
                      <span className={cn("rounded-full border px-2 py-0.5 text-xs font-semibold", STATUS_CLASS[c.status] || "bg-muted text-muted-foreground")}>
                        {c.status}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* ── 3. Select a progress entry ────────────────── */}
          {condition && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ClipboardList className="h-4 w-4 text-muted-foreground" /> Select a progress entry
              </div>
              {condition.patientProgress.length === 0 ? (
                <p className="text-sm text-muted-foreground">No progress entries for this condition.</p>
              ) : (
                <div className="grid gap-2">
                  {condition.patientProgress.map((p) => {
                    const active = p.id === progressId
                    const hasData = p.jsonField !== null && p.jsonField !== undefined
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => selectProgress(p)}
                        className={cn(
                          "flex items-center justify-between rounded-lg border p-3 text-left transition-colors",
                          active ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-medium">
                            <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                            {fmtDate(p.scheduledDate)}
                            <span className="text-xs text-muted-foreground">#{p.id}</span>
                          </div>
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">
                            {p.followUpStatus}
                            {p.percentageRecovery != null && ` · ${p.percentageRecovery}% recovery`}
                            {p.description ? ` · ${p.description}` : ""}
                          </div>
                        </div>
                        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                          {hasData && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                          {hasData ? "has data" : "empty"}
                          <ChevronRight className="h-4 w-4" />
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── 4. Edit jsonField ─────────────────────────── */}
          {progress && (
            <Card>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="jsonField">
                    jsonField for progress #{progress.id}
                  </Label>
                  <span className="text-xs text-muted-foreground">JSON object or array</span>
                </div>
                <Textarea
                  id="jsonField"
                  value={jsonText}
                  onChange={(e) => onJsonChange(e.target.value)}
                  spellCheck={false}
                  className="min-h-64 font-mono text-xs"
                  disabled={saveMutation.isPending}
                />
                {jsonError && (
                  <p className="flex items-center gap-1.5 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4" /> {jsonError}
                  </p>
                )}
                <div className="flex justify-end">
                  <Button onClick={handleSave} disabled={saveMutation.isPending || !!jsonError}>
                    {saveMutation.isPending ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Saving</>
                    ) : (
                      <><Save className="h-4 w-4" /> Save jsonField</>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
