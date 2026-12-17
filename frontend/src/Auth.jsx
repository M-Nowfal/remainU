import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { toast } from 'sonner'
import { api } from './api'

export function Auth({ register }) {
  const nav = useNavigate(), [busy, setBusy] = useState(false)
  const fields = register
    ? [['name','Full name'],['phone','Phone number','tel'],['email','Email','email'],['password','Password','password'],['confirmPassword','Confirm password','password']]
    : [['email','Email','email'],['password','Password','password']]
  async function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.target))
    if (register && body.password !== body.confirmPassword) return toast.error('Passwords do not match')
    setBusy(true)
    try {
      const { data } = await api.post(register ? '/auth/register' : '/auth/login', body)
      if (register) toast.success('Check your email for the verification link')
      else sessionStorage.setItem('user', JSON.stringify(data))
      nav(register ? '/login' : '/')
    } catch {} finally { setBusy(false) }
  }
  return <form key={String(register)} onSubmit={submit} className="mx-auto max-w-sm space-y-3">
    <h1 className="text-xl font-semibold">{register ? 'Create your account' : 'Log in'}</h1>
    {fields.map(([n, label, type = 'text']) => <label key={n} className="block text-sm">{label}
      <input className="field mt-1" name={n} type={type} required minLength={type === 'password' && register ? 8 : undefined} /></label>)}
    <button className="btn w-full" disabled={busy}>{register ? 'Register' : 'Log in'}</button>
    <Link className="block text-sm underline" to={register ? '/login' : '/register'}>{register ? 'I already have an account' : 'Create an account'}</Link>
  </form>
}

export function Verify() {
  const [params] = useSearchParams(), nav = useNavigate()
  const go = () => api.post('/auth/verify-email', { token: params.get('token') })
    .then(() => { toast.success('Email verified'); nav('/login') }).catch(() => {})
  return <button className="btn" onClick={go}>Verify my email</button>
}
