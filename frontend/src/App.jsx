import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { Link, Route, Routes, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { CalendarClock, CalendarDays, CheckCircle2, Circle, Clock, LogOut, Pencil, Plus, Trash2, WifiOff, BookOpen, UserRound } from "lucide-react"
import { api, session } from "./api"
import { cn } from "@/lib/utils"
import { Auth, ForgotPassword, ResetPassword, Verify } from "./Auth"
import NotFound from "./pages/NotFound"
import { ModeToggle } from "@/components/mode-toggle"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "./components/ui/separator"

const TYPES = ["Assignment", "Homework", "Seminar", "Record", "Project", "Other"]
const VIEWS = ["PENDING", "OVERDUE", "TODAY", "UPCOMING", "COMPLETED", "ALL"]
const Calendar = lazy(() => import("@/components/ui/calendar").then((m) => ({ default: m.Calendar })))
const formatDate = (date) => new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(date)

const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
function priority(t) {
  if (t.status === "COMPLETED") return { label: "Completed", variant: "secondary", note: "", icon: CheckCircle2 }
  const due = new Date(t.dueDate)
  const n = Math.round((day(due) - day(new Date())) / 864e5)
  if (due < new Date()) return { label: "Overdue", variant: "danger", note: "Deadline passed", icon: Clock }
  if (n === 0) return { label: "Critical", variant: "danger", note: "Due today", icon: Clock }
  if (n === 1) return { label: "Urgent", variant: "warning", note: "Due tomorrow", icon: Clock }
  const note = `${n} days left`
  if (n <= 3) return { label: "High", variant: "warning", note, icon: CalendarClock }
  if (n <= 7) return { label: "Medium", variant: "secondary", note, icon: CalendarClock }
  return { label: "Upcoming", variant: "success", note, icon: CalendarClock }
}
const local = (iso) => {
  const d = new Date(iso)
  return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16)
}
const payload = ({ title, description, subject, taskType, assignedBy, dueDate, status }) => ({ title, description, subject, taskType, assignedBy, dueDate, status })

function TaskForm({ task, onDone, onCancel }) {
  const [busy, setBusy] = useState(false)
  const [taskType, setTaskType] = useState(task.taskType || "Assignment")
  const initialDeadline = task.dueDate ? local(task.dueDate) : ""
  const [deadlineDate, setDeadlineDate] = useState(initialDeadline ? new Date(initialDeadline) : undefined)
  const [deadlineTime, setDeadlineTime] = useState(initialDeadline ? initialDeadline.slice(11, 16) : "09:00")

  async function submit(e) {
    e.preventDefault()
    if (!deadlineDate || !deadlineTime) {
      toast.error("Choose a deadline date and time")
      return
    }
    setBusy(true)
    const f = Object.fromEntries(new FormData(e.target))
    const due = new Date(deadlineDate)
    const [hours, minutes] = deadlineTime.split(":").map(Number)
    due.setHours(hours, minutes, 0, 0)
    const body = { ...f, taskType, dueDate: due.toISOString(), status: task.status || "PENDING" }
    try {
      await (task.id ? api.put(`/tasks/${task.id}`, body) : api.post("/tasks", body))
      toast.success("Task saved")
      onDone()
    } catch {
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="mb-6 border-primary/15 shadow-sm">
      <CardHeader>
        <CardTitle>{task.id ? "Edit task" : "Add a new task"}</CardTitle>
        <CardDescription>Fill in the details so everyone knows what&apos;s due and when.</CardDescription>
      </CardHeader>
      <CardContent>
        <form id="task-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" defaultValue={task.title} required maxLength={120} placeholder="e.g. DBMS Assignment 2" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject">Subject</Label>
            <Input id="subject" name="subject" defaultValue={task.subject} required maxLength={80} placeholder="e.g. Database Systems" />
          </div>
          <div className="space-y-2">
            <Label>Type</Label>
            <Select value={taskType} onValueChange={setTaskType}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="assignedBy">Professor (optional)</Label>
            <Input id="assignedBy" name="assignedBy" defaultValue={task.assignedBy} maxLength={80} placeholder="e.g. Dr. Smith" />
          </div>
          <div className="space-y-2">
            <Label>Deadline</Label>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px]">
              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" className={cn("w-full justify-start text-left font-normal", !deadlineDate && "text-muted-foreground")}>
                    <CalendarDays className="h-4 w-4" />
                    {deadlineDate ? formatDate(deadlineDate) : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Suspense fallback={<div className="p-3"><Skeleton className="h-72 w-72" /></div>}>
                    <Calendar mode="single" selected={deadlineDate} onSelect={setDeadlineDate} initialFocus />
                  </Suspense>
                </PopoverContent>
              </Popover>
              <Input type="time" aria-label="Deadline time" value={deadlineTime} onChange={(e) => setDeadlineTime(e.target.value)} placeholder="HH:MM" required />
            </div>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" maxLength={2000} defaultValue={task.description} placeholder="Add notes, requirements, or links..." />
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex justify-end gap-3 border-t pt-6">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" form="task-form" disabled={busy || !navigator.onLine}>{busy ? "Saving..." : "Save task"}</Button>
      </CardFooter>
    </Card>
  )
}

function TaskSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
      </CardContent>
    </Card>
  )
}

function Detail({ icon: DetailIcon, label, value, sub }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
        <DetailIcon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="wrap-break-word text-sm font-medium">{value}</dd>
        {sub && <dd className="text-xs text-muted-foreground">{sub}</dd>}
      </div>
    </div>
  );
}

function Home() {
  const user = session()
  const nav = useNavigate()
  const [filter, setFilter] = useState({ view: "PENDING", q: "", type: "", mine: false, page: 0 })
  const [data, setData] = useState()
  const [edit, setEdit] = useState(null)
  const [deleteId, setDeleteId] = useState(null)

  const load = useCallback(
    () => api.get("/tasks", { params: filter }).then((r) => setData(r.data)).catch(() => setData((d) => d || { items: [], total: 0 })),
    [filter]
  )

  useEffect(() => { load() }, [load])
  const set = (patch) => setFilter((f) => ({ ...f, page: 0, ...patch }))
  const change = async (p) => { try { await p; load() } catch { } }

  const confirmDelete = async () => {
    if (!deleteId) return
    try {
      await api.delete(`/tasks/${deleteId}`)
      toast.success("Task deleted")
      setDeleteId(null)
      load()
    } catch { }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Class tasks</h1>
          <p className="text-muted-foreground">Track assignments and deadlines in one place.</p>
        </div>
        <Button onClick={() => (user ? setEdit({}) : nav("/login"))}>
          <Plus className="h-4 w-4" /> Add task
        </Button>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-[1fr_180px_180px_auto] md:items-center">
          <Input placeholder="Search title or subject" value={filter.q} onChange={(e) => set({ q: e.target.value })} />
          <Select value={filter.view} onValueChange={(v) => set({ view: v })}>
            <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
            <SelectContent>{VIEWS.map((v) => <SelectItem key={v} value={v}>{v[0] + v.slice(1).toLowerCase()}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={filter.type || "all"} onValueChange={(v) => set({ type: v === "all" ? "" : v })}>
            <SelectTrigger aria-label="Type"><SelectValue placeholder="All types" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
            <Checkbox checked={filter.mine} onCheckedChange={(v) => set({ mine: Boolean(v) })} disabled={!user} />
            <span className={!user ? "text-muted-foreground" : ""}>My tasks</span>
          </label>
        </CardContent>
      </Card>

      {edit && <TaskForm key={edit.id || "new"} task={edit} onDone={() => { setEdit(null); load() }} onCancel={() => setEdit(null)} />}

      {!data ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <TaskSkeleton key={i} />)}</div>
      ) : !data.items.length ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-14 text-center">
            <div className="rounded-full bg-muted p-3"><CalendarClock className="h-6 w-6 text-muted-foreground" /></div>
            <h2 className="text-lg font-semibold">No tasks found</h2>
            <p className="max-w-sm text-sm text-muted-foreground">Try a different filter, or add a task so everyone can see it.</p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {data.items.map((t) => {
            const meta = priority(t)
            const Icon = meta.icon
            return (
              <li key={t.id}>
                <Card className="flex h-full flex-col gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md">
                  {/* Status, title, description */}
                  <div className="space-y-3 p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.variant} className="gap-1">
                          <Icon className="h-3 w-3" />{meta.label}
                        </Badge>
                        <Badge variant="secondary">{t.taskType}</Badge>
                      </div>
                      {t.mine && <Badge variant="outline" className="shrink-0">Mine</Badge>}
                    </div>

                    <h2 className={`wrap-break-word text-lg font-semibold leading-snug ${t.status === "COMPLETED" ? "text-muted-foreground line-through" : ""}`}>
                      {t.title}
                    </h2>

                    {t.description && (
                      <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-muted-foreground">
                        {t.description}
                      </p>
                    )}
                  </div>

                  <Separator />

                  {/* Details */}
                  <dl className="grid flex-1 content-start gap-4 p-4 sm:grid-cols-3 sm:p-5">
                    <Detail icon={BookOpen} label="Subject" value={t.subject} />
                    <Detail icon={UserRound} label="Assigned by" value={t.assignedBy || "Not specified"} />
                    <Detail
                      icon={CalendarDays}
                      label="Due date"
                      value={new Date(t.dueDate).toLocaleDateString("en-GB").replaceAll("/", "-")}
                      sub={new Date(t.dueDate).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                    />
                  </dl>

                  {/* Time left and actions */}
                  {(meta.note || (user && (t.mine || user.role === "ADMIN"))) && (
                    <>
                      <Separator />
                      <div className="flex flex-col gap-3 bg-muted/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <p className="flex items-center gap-2 text-sm font-medium">
                          {meta.note && <><Clock className="h-4 w-4 text-muted-foreground" />{meta.note}</>}
                        </p>

                        {user && (t.mine || user.role === "ADMIN") && (
                          <div className="grid grid-cols-3 gap-2 sm:flex">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="gap-1.5"
                              onClick={() => change(api.put(`/tasks/${t.id}`, { ...payload(t), status: t.status === "PENDING" ? "COMPLETED" : "PENDING" }))}
                            >
                              {t.status === "PENDING"
                                ? <><CheckCircle2 className="h-4 w-4" />Complete</>
                                : <><Circle className="h-4 w-4" />Reopen</>}
                            </Button>
                            <Button type="button" variant="ghost" size="sm" className="gap-1.5" onClick={() => setEdit(t)}>
                              <Pencil className="h-4 w-4" />Edit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => setDeleteId(t.id)}
                            >
                              <Trash2 className="h-4 w-4" />Delete
                            </Button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      {data?.total > 20 && (
        <div className="flex items-center justify-between">
          <Button variant="outline" disabled={!filter.page} onClick={() => set({ page: filter.page - 1 })}>Previous</Button>
          <span className="text-sm text-muted-foreground">Page {filter.page + 1}</span>
          <Button variant="outline" disabled={(filter.page + 1) * 20 >= data.total} onClick={() => set({ page: filter.page + 1 })}>Next</Button>
        </div>
      )}

      <AlertDialog open={Boolean(deleteId)} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this task?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone. The task will be permanently removed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default function App() {
  const user = session()
  const nav = useNavigate()
  const [online, setOnline] = useState(navigator.onLine)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState("")
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const f = () => setOnline(navigator.onLine)
    addEventListener("online", f)
    addEventListener("offline", f)
    return () => {
      removeEventListener("online", f)
      removeEventListener("offline", f)
    }
  }, [])

  const logout = () => {
    sessionStorage.clear()
    setLogoutOpen(false)
    toast.success("Logged out")
    nav("/login")
  }

  const confirmDeleteAccount = async () => {
    if (!deletePassword) return toast.error("Enter your password")
    setDeleting(true)
    try {
      await api.delete("/account", { data: { password: deletePassword } })
      sessionStorage.clear()
      setDeleteAccountOpen(false)
      setDeletePassword("")
      toast.success("Account and tasks deleted")
      nav("/login")
    } catch {
    } finally {
      setDeleting(false)
    }
  }

  const changeDeleteAccountOpen = (open) => {
    setDeleteAccountOpen(open)
    if (!open) setDeletePassword("")
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-primary/5 via-background to-background">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-5">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xl font-bold tracking-tight">RemaindU</div>
              <div className="text-xs text-muted-foreground">Class task reminders</div>
            </div>
          </Link>
          <div className="flex items-center gap-2 sm:gap-5">
            <ModeToggle />
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-2" aria-label="Account menu">
                    <UserRound className="h-4 w-4" />
                    <span className="hidden text-left sm:block">
                      <span className="block text-sm font-medium">{user.name}</span>
                      <span className="block text-xs text-muted-foreground">{user.role === "ADMIN" ? "Admin" : "Student"}</span>
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {user.role !== "ADMIN" && (
                    <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onSelect={() => setDeleteAccountOpen(true)}>
                      <Trash2 /> Delete account
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => setLogoutOpen(true)}>
                    <LogOut /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild>
                <Link to="/login">Log in</Link>
              </Button>
            )}
          </div>
        </header>

        {!online && (
          <Alert variant="warning" className="mb-6">
            <WifiOff className="h-4 w-4" />
            <AlertTitle>You are offline</AlertTitle>
            <AlertDescription>Showing saved tasks. Changes are unavailable until you reconnect.</AlertDescription>
          </Alert>
        )}

        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Auth />} />
            <Route path="/register" element={<Auth register />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>

      <AlertDialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Log out of RemaindU?</AlertDialogTitle>
            <AlertDialogDescription>You will need to sign in again to add or manage your tasks.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={logout}>Log out</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteAccountOpen} onOpenChange={changeDeleteAccountOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your account and all tasks you created. Enter your password to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="delete-password">Password</Label>
            <Input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirmDeleteAccount()}
              autoFocus
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type="button" className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={deleting || !deletePassword} onClick={confirmDeleteAccount}>
              {deleting ? "Deleting..." : "Delete account"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
