import { useEffect, useState, useCallback } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { api, session } from './api'
import { Auth, Verify } from './Auth'

const TYPES = ['Assignment', 'Homework', 'Seminar', 'Record', 'Project', 'Other']
const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate())
function priority(t) {
  if (t.status === 'COMPLETED') return ['Completed', 'border-slate-400', '']
  const due = new Date(t.dueDate), n = Math.round((day(due) - day(new Date())) / 864e5)
  if (due < new Date()) return ['Overdue', 'border-red-600', 'Deadline passed']
  if (n === 0) return ['Critical', 'border-red-600', 'Due today']
  if (n === 1) return ['Urgent', 'border-orange-500', 'Due tomorrow']
  const left = `${n} days left`
  if (n <= 3) return ['High', 'border-orange-500', left]
  if (n <= 7) return ['Medium', 'border-yellow-500', left]
  return ['Upcoming', 'border-green-600', left]
}
const local = iso => { const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) }
const payload = ({ title, description, subject, taskType, assignedBy, dueDate, status }) => ({ title, description, subject, taskType, assignedBy, dueDate, status })

function TaskForm({ task, done }) {
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setBusy(true)
    const f = Object.fromEntries(new FormData(e.target))
    const body = { ...f, dueDate: new Date(f.dueDate).toISOString(), status: task.status || 'PENDING' }
    try { await (task.id ? api.put(`/tasks/${task.id}`, body) : api.post('/tasks', body)); toast.success('Task saved'); done() }
    catch { } finally { setBusy(false) }
  }
  const input = (name, label, props) => <label className="block text-sm">{label}<input className="field mt-1" name={name} defaultValue={task[name]} {...props} /></label>
  return <form onSubmit={submit} className="mb-6 space-y-3 rounded-lg border border-slate-300 dark:border-slate-700 p-4">
    {input('title', 'Title', { required: true, maxLength: 120 })}
    {input('subject', 'Subject', { required: true, maxLength: 80 })}
    <label className="block text-sm">Type<select className="field mt-1" name="taskType" defaultValue={task.taskType}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
    {input('assignedBy', 'Professor (optional)', { maxLength: 80 })}
    {input('dueDate', 'Deadline', { type: 'datetime-local', required: true, defaultValue: task.dueDate && local(task.dueDate) })}
    <label className="block text-sm">Description<textarea className="field mt-1" name="description" maxLength={2000} defaultValue={task.description} /></label>
    <button className="btn mr-3" disabled={busy || !navigator.onLine}>Save task</button><button type="button" onClick={() => done()}>Cancel</button>
  </form>
}

function Home() {
  const user = session(), nav = useNavigate()
  const [filter, setFilter] = useState({ view: 'PENDING', q: '', type: '', mine: false, page: 0 })
  const [data, setData] = useState(), [edit, setEdit] = useState()
  const load = useCallback(() => api.get('/tasks', { params: filter }).then(r => setData(r.data)).catch(() => setData(d => d || { items: [], total: 0 })), [filter])
  useEffect(() => { load() }, [load])
  const set = patch => setFilter(f => ({ ...f, page: 0, ...patch }))
  const change = async p => { try { await p; load() } catch { } }
  return <>
    <div className="mb-4 flex flex-wrap gap-2">
      <input className="field flex-1" placeholder="Search title or subject" value={filter.q} onChange={e => set({ q: e.target.value })} />
      <select className="field w-auto!" aria-label="Status" value={filter.view} onChange={e => set({ view: e.target.value })}>
        {['PENDING', 'OVERDUE', 'TODAY', 'UPCOMING', 'COMPLETED', 'ALL'].map(v => <option key={v} value={v}>{v[0] + v.slice(1).toLowerCase()}</option>)}</select>
      <select className="field w-auto!" aria-label="Type" value={filter.type} onChange={e => set({ type: e.target.value })}>
        <option value="">All types</option>{TYPES.map(t => <option key={t}>{t}</option>)}</select>
      {user && <label className="flex items-center gap-2"><input type="checkbox" checked={filter.mine} onChange={e => set({ mine: e.target.checked })} />My tasks</label>}
      <button className="btn" onClick={() => user ? setEdit({}) : nav('/login')}>Add task</button>
    </div>
    {edit && <TaskForm key={edit.id || 'new'} task={edit} done={() => { setEdit(); load() }} />}
    {!data ? <p>Loading tasks…</p> : !data.items.length ? <p>No tasks here. Try another filter or add one.</p> :
      <ul className="space-y-3">{data.items.map(t => {
        const [label, color, left] = priority(t); return (
          <li key={t.id} className={`rounded-r-lg border-l-4 ${color} bg-white dark:bg-slate-900 p-4 shadow-sm`}>
            <div className="flex justify-between gap-3"><h2 className="font-semibold">{t.title}</h2><span className="text-sm">{label}</span></div>
            <p className="text-sm text-slate-500">{t.subject}, {t.taskType}{t.assignedBy && `, by ${t.assignedBy}`}</p>
            {t.description && <p className="mt-2 whitespace-pre-wrap wrap-break-word">{t.description}</p>}
            <p className="mt-2 text-sm">{new Date(t.dueDate).toLocaleString()} {left && <strong className="ml-2">{left}</strong>}</p>
            {user && (t.mine || user.role === 'ADMIN') && <div className="mt-2 flex gap-4 text-sm underline">
              <button onClick={() => change(api.put(`/tasks/${t.id}`, { ...payload(t), status: t.status === 'PENDING' ? 'COMPLETED' : 'PENDING' }))}>{t.status === 'PENDING' ? 'Mark completed' : 'Reopen'}</button>
              <button onClick={() => setEdit(t)}>Edit</button>
              <button onClick={() => window.confirm('Delete this task?') && change(api.delete(`/tasks/${t.id}`))}>Delete</button></div>}
          </li>)
      })}</ul>}
    {data?.total > 20 && <div className="mt-4 flex justify-between">
      <button disabled={!filter.page} onClick={() => set({ page: filter.page - 1 })}>Previous</button>
      <button disabled={(filter.page + 1) * 20 >= data.total} onClick={() => set({ page: filter.page + 1 })}>Next</button></div>}
  </>
}

export default function App() {
  const user = session(), nav = useNavigate(), [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const f = () => setOnline(navigator.onLine); addEventListener('online', f); addEventListener('offline', f)
    return () => { removeEventListener('online', f); removeEventListener('offline', f) }
  }, [])
  return <div className="mx-auto max-w-3xl p-4">
    <header className="mb-6 flex justify-between"><Link to="/" className="text-2xl font-bold">RemaindU</Link>
      {user ? <button onClick={() => { sessionStorage.clear(); nav('/login') }}>Log out ({user.name})</button> : <Link to="/login">Log in or register</Link>}</header>
    {!online && <p role="status" className="mb-4 rounded-md bg-yellow-100 p-2 text-slate-900">You are offline. Showing saved tasks; changes are unavailable.</p>}
    <Routes><Route path="/" element={<Home />} /><Route path="/login" element={<Auth />} /><Route path="/register" element={<Auth register />} />
      <Route path="/verify" element={<Verify />} /></Routes>
  </div>
}
