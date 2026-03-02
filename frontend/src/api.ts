import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

// ---- Types ----

export interface User {
  id: string
  email: string
  created_at: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface Todo {
  id: string
  user_id: string
  title: string
  description: string
  category: string
  priority: 'low' | 'medium' | 'high'
  status: 'todo' | 'in_progress' | 'done'
  tags: string[]
  due_date: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface CreateTodoPayload {
  title: string
  description?: string
  priority?: string
  category?: string
  tags?: string[]
  due_date?: string | null
}

export interface UpdateTodoPayload {
  title?: string
  description?: string
  status?: string
  priority?: string
  category?: string
  tags?: string[]
  due_date?: string | null
}

export interface StatsSummary {
  total: number
  completed: number
  pending: number
  overdue: number
  by_status: Record<string, number>
  by_priority: Record<string, number>
  by_category: Record<string, number>
}

export interface TrendPoint {
  date: string
  created: number
  completed: number
}

// ---- Auth API ----

export const loginApi = (email: string, password: string) =>
  api.post<AuthResponse>('/auth/login', { email, password })

export const registerApi = (email: string, password: string) =>
  api.post<AuthResponse>('/auth/register', { email, password })

export const logoutApi = () => api.post('/auth/logout')

// ---- Todo CRUD API ----

export const fetchTodos = (params?: {
  category?: string
  priority?: string
  status?: string
}) => api.get<Todo[]>('/todos', { params })

export const createTodo = (todo: CreateTodoPayload) =>
  api.post<Todo>('/todos', todo)

export const updateTodo = (id: string, todo: UpdateTodoPayload) =>
  api.put<Todo>(`/todos/${id}`, todo)

export const deleteTodo = (id: string) => api.delete(`/todos/${id}`)

export const completeTodo = (id: string) =>
  api.patch<Todo>(`/todos/${id}/complete`)

// ---- AI API ----

export const parseNaturalLanguage = (text: string) =>
  api.post<{ title: string; priority: string; category: string; due_date?: string }>(
    '/ai/parse',
    { text },
  )

// ---- Stats API ----

export const fetchStatsSummary = () => api.get<StatsSummary>('/stats/summary')

export const fetchTrend = (days?: number) =>
  api.get<TrendPoint[]>('/stats/trend', { params: days ? { days } : undefined })

export default api
