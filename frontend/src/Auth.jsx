import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { GraduationCap, KeyRound, Mail, MailCheck } from "lucide-react"
import { api } from "./api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

export function Auth({ register }) {
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  const fields = register
    ? [
        ["name", "Full name", "text", { autoComplete: "name", placeholder: "Your full name" }],
        ["phone", "Phone number", "tel", { autoComplete: "tel", placeholder: "+919876543210" }],
        ["email", "Email", "email", { autoComplete: "email", placeholder: "you@example.com" }],
        ["password", "Password", "password", { autoComplete: "new-password", minLength: 8, placeholder: "At least 8 characters" }],
        ["confirmPassword", "Confirm password", "password", { autoComplete: "new-password", minLength: 8, placeholder: "Re-enter your password" }],
      ]
    : [
        ["email", "Email", "email", { autoComplete: "email", placeholder: "you@example.com" }],
        ["password", "Password", "password", { autoComplete: "current-password", placeholder: "Enter your password" }],
      ]

  async function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.target))
    if (register && body.password !== body.confirmPassword) return toast.error("Passwords do not match")
    setBusy(true)
    try {
      const { data } = await api.post(register ? "/auth/register" : "/auth/login", body)
      if (register) {
        toast.success("Check your email for the verification link")
        nav("/login")
      } else {
        sessionStorage.setItem("user", JSON.stringify(data))
        nav("/")
      }
    } catch {
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 py-6 lg:grid-cols-2 lg:items-center">
      <div className="hidden space-y-4 lg:block">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
          <GraduationCap className="h-6 w-6" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight">Never miss a deadline again.</h1>
        <p className="max-w-md text-lg text-muted-foreground">
          RemaindU keeps assignments, seminars, and projects in one shared place so your whole class stays on track.
        </p>
        <div className="grid gap-3 pt-2 text-sm text-muted-foreground">
          <div className="rounded-lg border bg-card/60 px-4 py-3">Track tasks by due date, subject, and priority.</div>
          <div className="rounded-lg border bg-card/60 px-4 py-3">See what&apos;s overdue, due today, or coming up next.</div>
          <div className="rounded-lg border bg-card/60 px-4 py-3">Works as a PWA and keeps public tasks available offline.</div>
        </div>
      </div>

      <Card className="mx-auto w-full max-w-md shadow-md">
        <CardHeader className="space-y-1">
          <div className="mb-2 flex items-center gap-2 lg:hidden">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="font-semibold">RemaindU</span>
          </div>
          <CardTitle className="text-2xl">{register ? "Create an account" : "Welcome back"}</CardTitle>
          <CardDescription>
            {register ? "Enter your details to join your class workspace." : "Sign in to manage and track your tasks."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form key={String(register)} onSubmit={submit} className="space-y-4">
            {fields.map(([name, label, type, extra]) => (
              <div key={name} className="space-y-2">
                <Label htmlFor={name}>{label}</Label>
                <Input id={name} name={name} type={type} required {...extra} />
              </div>
            ))}
            <Button className="w-full" type="submit" disabled={busy}>
              {busy ? "Please wait..." : register ? "Create account" : "Log in"}
            </Button>
            {!register && (
              <div className="flex justify-end">
                <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" to="/forgot-password">
                  Forgot password?
                </Link>
              </div>
            )}
          </form>
        </CardContent>
        <CardFooter className="flex flex-col items-start gap-2 border-t pt-6 text-sm text-muted-foreground">
          <span>{register ? "Already have an account?" : "New to RemaindU?"}</span>
          <Link className="font-medium text-primary underline-offset-4 hover:underline" to={register ? "/login" : "/register"}>
            {register ? "Log in instead" : "Create an account"}
          </Link>
        </CardFooter>
      </Card>
    </div>
  )
}

export function Verify() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)

  const go = async () => {
    setBusy(true)
    try {
      await api.post("/auth/verify-email", { token: params.get("token") })
      toast.success("Email verified")
      nav("/login")
    } catch {
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <Card className="w-full max-w-md text-center shadow-md">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MailCheck className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">Verify your email</CardTitle>
          <CardDescription>Confirm your email address to activate your RemaindU account.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full" onClick={go} disabled={busy || !params.get("token")}>
            {busy ? "Verifying..." : "Verify my email"}
          </Button>
          {!params.get("token") && <p className="mt-3 text-sm text-destructive">Verification token is missing.</p>}
        </CardContent>
      </Card>
    </div>
  )
}

export function ForgotPassword() {
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.target))
    setBusy(true)
    try {
      await api.post("/auth/forgot-password", { email: body.email })
      setSent(true)
    } catch {
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <Card className="w-full max-w-md shadow-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Mail className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">Reset your password</CardTitle>
          <CardDescription>Enter your registered email and we&apos;ll send you a temporary reset link.</CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <Alert>
              <AlertTitle>Check your email</AlertTitle>
              <AlertDescription>
                If an account exists, a reset link has been sent to the registered email. The link expires soon.
              </AlertDescription>
            </Alert>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Registered email</Label>
                <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
              </div>
              <Button className="w-full" type="submit" disabled={busy}>
                {busy ? "Sending..." : "Send reset link"}
              </Button>
            </form>
          )}
          <div className="mt-4 text-center text-sm">
            <Link className="font-medium text-primary underline-offset-4 hover:underline" to="/login">
              Back to log in
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function ResetPassword() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  const token = params.get("token")

  async function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.target))
    if (body.password !== body.confirmPassword) return toast.error("Passwords do not match")
    setBusy(true)
    try {
      await api.post("/auth/reset-password", { token, password: body.password, confirmPassword: body.confirmPassword })
      toast.success("Password reset. Log in with your new password.")
      nav("/login")
    } catch {
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <Card className="w-full max-w-md shadow-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <KeyRound className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">Choose a new password</CardTitle>
          <CardDescription>Use at least 8 characters for your new password.</CardDescription>
        </CardHeader>
        <CardContent>
          {!token && (
            <Alert variant="destructive" className="mb-4">
              <AlertTitle>Missing reset link</AlertTitle>
              <AlertDescription>Request a new reset link from the login page.</AlertDescription>
            </Alert>
          )}
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm new password</Label>
              <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} placeholder="Re-enter your password" required />
            </div>
            <Button className="w-full" type="submit" disabled={busy || !token}>
              {busy ? "Saving..." : "Reset password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
