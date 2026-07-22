"use client"

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  Search, Loader2, User, Phone, Activity, Save, ClipboardList,
  ChevronRight, CalendarDays, CheckCircle2, AlertCircle, Plus, Trash2,
} from "lucide-react"

import {
  adminGetPatientByMobile,
  adminUpdateProgressJson,
  adminDeletePatient,
  adminDeleteCondition,
  adminUpdateConditionStatus,
  FOLLOW_UP_STATUSES,
  CONDITION_STATUSES,
  type FollowUpStatus,
  type ConditionStatus,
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

// ── Dynamic form model ────────────────────────────────────────────
// jsonField is edited as a "callSummary" text area plus an arbitrary list
// of key/value rows (e.g. sugarLevel → 120). Values are smart-parsed so
// numbers / booleans / JSON are stored as their native type, not strings.

interface KvField {
  id: number
  key: string
  value: string
}

let fieldIdCounter = 0
function newFieldId() {
  return ++fieldIdCounter
}

function valueToText(v: unknown): string {
  return typeof v === "string" ? v : JSON.stringify(v)
}

// Split an existing jsonField object into the callSummary + key/value rows.
function jsonToForm(value: unknown): { callSummary: string; fields: KvField[] } {
  const fields: KvField[] = []
  let callSummary = ""
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === "callSummary") {
        callSummary = valueToText(v)
        continue
      }
      fields.push({ id: newFieldId(), key: k, value: valueToText(v) })
    }
  }
  return { callSummary, fields }
}

// Turn a raw input string into a native JSON value where it makes sense.
function smartValue(raw: string): unknown {
  const t = raw.trim()
  if (t === "") return ""
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t)
  if (t === "true") return true
  if (t === "false") return false
  if (t === "null") return null
  if ((t.startsWith("{") && t.endsWith("}")) || (t.startsWith("[") && t.endsWith("]"))) {
    try {
      return JSON.parse(t)
    } catch {
      /* fall through to plain string */
    }
  }
  return raw
}

function formToJson(
  callSummary: string,
  fields: KvField[]
): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } {
  const obj: Record<string, unknown> = {}
  const seen = new Set<string>()

  if (callSummary.trim() !== "") {
    obj.callSummary = callSummary
    seen.add("callSummary")
  }

  for (const f of fields) {
    const key = f.key.trim()
    // Skip fully blank rows so they don't block saving.
    if (key === "" && f.value.trim() === "") continue
    if (key === "") return { ok: false, error: "Field name cannot be empty" }
    if (key === "callSummary") {
      return { ok: false, error: '"callSummary" is reserved — use the Call summary box above' }
    }
    if (seen.has(key)) return { ok: false, error: `Duplicate field name: ${key}` }
    seen.add(key)
    obj[key] = smartValue(f.value)
  }

  return { ok: true, value: obj }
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

const FOLLOWUP_LABEL: Record<string, string> = {
  SUCCESSFUL: "Successful",
  SCHEDULED: "Scheduled",
  NOT_ANSWERING: "Not answering",
  FAILED: "Failed",
  SUSPEND: "Suspend",
}

export function ProgressJsonEditor() {
  const [mobile, setMobile] = useState("")
  const [patient, setPatient] = useState<AdminPatientProfile | null>(null)
  const [conditionId, setConditionId] = useState<number | null>(null)
  const [progressId, setProgressId] = useState<number | null>(null)

  // Dynamic form state.
  const [callSummary, setCallSummary] = useState("")
  const [fields, setFields] = useState<KvField[]>([])
  const [followUpStatus, setFollowUpStatus] = useState<FollowUpStatus>("SCHEDULED")
  const [formError, setFormError] = useState<string | null>(null)

  // Inline delete confirmations (no dialog primitive in this project).
  const [confirmDeletePatient, setConfirmDeletePatient] = useState(false)
  const [confirmDeleteConditionId, setConfirmDeleteConditionId] = useState<number | null>(null)

  const condition: AdminPatientCondition | undefined =
    patient?.conditions.find((c) => c.id === conditionId)
  const progress: AdminProgressEntry | undefined =
    condition?.patientProgress.find((p) => p.id === progressId)

  function resetForm() {
    setCallSummary("")
    setFields([])
    setFollowUpStatus("SCHEDULED")
    setFormError(null)
    setConfirmDeletePatient(false)
    setConfirmDeleteConditionId(null)
  }

  function loadForm(p: AdminProgressEntry) {
    const { callSummary: cs, fields: kv } = jsonToForm(p.jsonField)
    setCallSummary(cs)
    setFields(kv)
    setFollowUpStatus((p.followUpStatus as FollowUpStatus) ?? "SCHEDULED")
    setFormError(null)
  }

  const findMutation = useMutation({
    mutationFn: (m: string) => adminGetPatientByMobile(m),
    onSuccess: (res) => {
      setPatient(res.data)
      setConditionId(null)
      setProgressId(null)
      resetForm()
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
    mutationFn: (vars: { progressId: number; jsonField: unknown; followUpStatus: FollowUpStatus }) =>
      adminUpdateProgressJson(vars.progressId, vars.jsonField, vars.followUpStatus),
    onSuccess: (res) => {
      // Reflect the saved value back into local state.
      setPatient((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          conditions: prev.conditions.map((c) => ({
            ...c,
            patientProgress: c.patientProgress.map((p) =>
              p.id === res.data.id
                ? { ...p, jsonField: res.data.jsonField, followUpStatus: res.data.followUpStatus }
                : p
            ),
          })),
        }
      })
      loadForm(res.data)
      toast.success("Saved", { description: `Progress #${res.data.id} updated.` })
    },
    onError: (e: Error) => {
      toast.error("Save failed", { description: e.message })
    },
  })

  const deletePatientMutation = useMutation({
    mutationFn: (patientId: number) => adminDeletePatient(patientId),
    onSuccess: () => {
      toast.success("Patient deleted", {
        description: `${patient?.name ?? "Patient"} and all their data were removed.`,
      })
      // Nothing left to show — reset the whole view.
      setPatient(null)
      setConditionId(null)
      setProgressId(null)
      setConfirmDeletePatient(false)
      resetForm()
    },
    onError: (e: Error) => {
      toast.error("Delete failed", { description: e.message })
    },
  })

  const deleteConditionMutation = useMutation({
    mutationFn: (conditionId: number) => adminDeleteCondition(conditionId),
    onSuccess: (res) => {
      const removedId = res.data.id
      setPatient((prev) =>
        prev
          ? { ...prev, conditions: prev.conditions.filter((c) => c.id !== removedId) }
          : prev
      )
      // If the deleted condition was the one being edited, clear the editor.
      if (conditionId === removedId) {
        setConditionId(null)
        setProgressId(null)
        resetForm()
      }
      setConfirmDeleteConditionId(null)
      toast.success("Condition deleted", {
        description: `Condition #${removedId} and its progress were removed.`,
      })
    },
    onError: (e: Error) => {
      toast.error("Delete failed", { description: e.message })
    },
  })

  const updateStatusMutation = useMutation({
    mutationFn: (vars: { patientConditionId: number; status: ConditionStatus }) =>
      adminUpdateConditionStatus(vars.patientConditionId, vars.status),
    onSuccess: (res) => {
      // Reflect the new status into local state so the badge/pills update.
      setPatient((prev) =>
        prev
          ? {
              ...prev,
              conditions: prev.conditions.map((c) =>
                c.id === res.data.id ? { ...c, status: res.data.status } : c
              ),
            }
          : prev
      )
      toast.success("Status updated", {
        description: `Condition #${res.data.id} is now ${res.data.status}.`,
      })
    },
    onError: (e: Error) => {
      toast.error("Status update failed", { description: e.message })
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
    loadForm(p)
  }

  function addField() {
    setFields((prev) => [...prev, { id: newFieldId(), key: "", value: "" }])
  }

  function updateField(id: number, patch: Partial<Pick<KvField, "key" | "value">>) {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
    setFormError(null)
  }

  function removeField(id: number) {
    setFields((prev) => prev.filter((f) => f.id !== id))
    setFormError(null)
  }

  function handleSave() {
    if (!progress) return
    const result = formToJson(callSummary, fields)
    if (!result.ok) {
      setFormError(result.error)
      toast.error(result.error)
      return
    }
    setFormError(null)
    saveMutation.mutate({ progressId: progress.id, jsonField: result.value, followUpStatus })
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
          <div className="rounded-lg border bg-card p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{patient.name}</div>
                <div className="text-sm text-muted-foreground">{patient.mobileNumber}</div>
              </div>
              {!confirmDeletePatient && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setConfirmDeleteConditionId(null); setConfirmDeletePatient(true) }}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" /> Delete patient
                </Button>
              )}
            </div>

            {confirmDeletePatient && (
              <div className="mt-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">
                <p className="flex items-start gap-2 text-sm">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  <span>
                    Permanently delete <strong>{patient.name}</strong> and{" "}
                    <strong>all</strong> their conditions, progress and history?
                    This cannot be undone.
                  </span>
                </p>
                <div className="mt-3 flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDeletePatient(false)}
                    disabled={deletePatientMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => deletePatientMutation.mutate(patient.id)}
                    disabled={deletePatientMutation.isPending}
                  >
                    {deletePatientMutation.isPending ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Deleting</>
                    ) : (
                      <><Trash2 className="h-4 w-4" /> Delete permanently</>
                    )}
                  </Button>
                </div>
              </div>
            )}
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
                  const confirming = confirmDeleteConditionId === c.id
                  const statusUpdating =
                    updateStatusMutation.isPending &&
                    updateStatusMutation.variables?.patientConditionId === c.id
                  return (
                    <div
                      key={c.id}
                      className={cn(
                        "rounded-lg border transition-colors",
                        active ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 p-3">
                        <button
                          type="button"
                          onClick={() => { setConditionId(c.id); setProgressId(null); resetForm() }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="font-medium">{c.disease?.name || `Disease #${c.id}`}</div>
                          <div className="text-xs text-muted-foreground">
                            Since {fmtDate(c.startDate)} · {c.patientProgress.length} progress entr{c.patientProgress.length === 1 ? "y" : "ies"}
                          </div>
                        </button>
                        <span className={cn("rounded-full border px-2 py-0.5 text-xs font-semibold", STATUS_CLASS[c.status] || "bg-muted text-muted-foreground")}>
                          {c.status}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => { setConfirmDeletePatient(false); setConfirmDeleteConditionId(confirming ? null : c.id) }}
                          aria-label="Delete condition"
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </div>

                      {/* Update condition status — shown once the condition is selected. */}
                      {active && (
                        <div className="flex flex-wrap items-center gap-2 border-t px-3 py-2.5">
                          <span className="text-xs font-medium text-muted-foreground">Status:</span>
                          {CONDITION_STATUSES.map((s) => {
                            const current = c.status === s
                            return (
                              <button
                                key={s}
                                type="button"
                                onClick={() =>
                                  !current &&
                                  updateStatusMutation.mutate({ patientConditionId: c.id, status: s })
                                }
                                disabled={current || statusUpdating}
                                className={cn(
                                  "rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-60",
                                  current
                                    ? STATUS_CLASS[s] || "bg-muted text-muted-foreground"
                                    : "hover:bg-muted/50"
                                )}
                              >
                                {s}
                              </button>
                            )
                          })}
                          {statusUpdating && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                          )}
                        </div>
                      )}

                      {confirming && (
                        <div className="border-t border-destructive/30 bg-destructive/5 p-3">
                          <p className="flex items-start gap-2 text-sm">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                            <span>
                              Delete this condition and its {c.patientProgress.length} progress
                              entr{c.patientProgress.length === 1 ? "y" : "ies"}? This cannot be undone.
                            </span>
                          </p>
                          <div className="mt-3 flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDeleteConditionId(null)}
                              disabled={deleteConditionMutation.isPending}
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteConditionMutation.mutate(c.id)}
                              disabled={deleteConditionMutation.isPending}
                            >
                              {deleteConditionMutation.isPending ? (
                                <><Loader2 className="h-4 w-4 animate-spin" /> Deleting</>
                              ) : (
                                <><Trash2 className="h-4 w-4" /> Delete condition</>
                              )}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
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

          {/* ── 4. Edit progress entry ────────────────────── */}
          {progress && (
            <Card>
              <CardContent className="space-y-5">
                <div className="text-sm font-semibold">
                  Editing progress #{progress.id}
                </div>

                {/* Follow-up status */}
                <div className="space-y-2">
                  <Label>Follow-up status</Label>
                  <div className="flex flex-wrap gap-2">
                    {FOLLOW_UP_STATUSES.map((s) => {
                      const active = s === followUpStatus
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setFollowUpStatus(s)}
                          disabled={saveMutation.isPending}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-50",
                            active
                              ? "border-primary bg-primary text-primary-foreground"
                              : "hover:bg-muted/50"
                          )}
                        >
                          {FOLLOWUP_LABEL[s] || s}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Call summary (default field) */}
                <div className="space-y-2">
                  <Label htmlFor="callSummary">Call summary</Label>
                  <Textarea
                    id="callSummary"
                    value={callSummary}
                    onChange={(e) => { setCallSummary(e.target.value); setFormError(null) }}
                    placeholder="What happened on the follow-up call…"
                    className="min-h-24 text-sm"
                    disabled={saveMutation.isPending}
                  />
                </div>

                {/* Dynamic key/value fields */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Additional fields</Label>
                    <span className="text-xs text-muted-foreground">e.g. sugarLevel → 120</span>
                  </div>

                  {fields.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No extra fields yet. Add a field to record a value like
                      <code className="mx-1">sugarLevel</code>.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {fields.map((f) => (
                        <div key={f.id} className="flex items-center gap-2">
                          <Input
                            placeholder="Field name"
                            value={f.key}
                            onChange={(e) => updateField(f.id, { key: e.target.value })}
                            disabled={saveMutation.isPending}
                            className="flex-1"
                          />
                          <Input
                            placeholder="Value"
                            value={f.value}
                            onChange={(e) => updateField(f.id, { value: e.target.value })}
                            disabled={saveMutation.isPending}
                            className="flex-1"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeField(f.id)}
                            disabled={saveMutation.isPending}
                            aria-label="Remove field"
                          >
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addField}
                    disabled={saveMutation.isPending}
                  >
                    <Plus className="h-4 w-4" /> Add field
                  </Button>
                </div>

                {formError && (
                  <p className="flex items-center gap-1.5 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4" /> {formError}
                  </p>
                )}

                <div className="flex justify-end">
                  <Button onClick={handleSave} disabled={saveMutation.isPending}>
                    {saveMutation.isPending ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Saving</>
                    ) : (
                      <><Save className="h-4 w-4" /> Save changes</>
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
