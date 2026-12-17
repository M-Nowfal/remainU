import axios from 'axios'
import { toast } from 'sonner'
const configured = import.meta.env.VITE_API_URL
const localHost = ["localhost", "127.0.0.1"].includes(location.hostname)
const base = (configured ?? (localHost ? "" : "https://remaindu.onrender.com")).replace(/\/+$/, "")
export const api = axios.create({ baseURL: `${base}/api` })
export const session = () => JSON.parse(sessionStorage.getItem('user') || 'null')
api.interceptors.request.use(c => {
  const u = session()
  if (u && navigator.onLine) c.headers.Authorization = `Bearer ${u.token}`
  return c
})
api.interceptors.response.use(r => r, e => {
  if (e.response?.status === 401 && session()) { sessionStorage.clear(); location.assign('/login') }
  toast.error(e.response?.data?.message || 'Request failed. Check your connection.')
  return Promise.reject(e)
})
