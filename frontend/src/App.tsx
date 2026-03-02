import { useCallback, useEffect, useState } from 'react'
import { Routes, Route, NavLink, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Kanban from './pages/Kanban'
import Stats from './pages/Stats'
import Auth from './pages/Auth'
import { fetchTodos, logoutApi } from './api'
import type { Todo } from './api'

const navItems = [
  { to: '/', label: '任务列表' },
  { to: '/kanban', label: '看板' },
  { to: '/stats', label: '统计' },
]

function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'))
  const [todos, setTodos] = useState<Todo[]>([])
  const [loading, setLoading] = useState(false)

  const loadTodos = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchTodos()
      setTodos(res.data)
    } catch {
      // 401 is handled by the interceptor
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (token) {
      loadTodos()
    }
  }, [token, loadTodos])

  const handleLogin = (newToken: string) => {
    setToken(newToken)
  }

  const handleLogout = async () => {
    try {
      await logoutApi()
    } catch {
      // ignore
    }
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setTodos([])
  }

  if (!token) {
    return (
      <Routes>
        <Route path="/login" element={<Auth onLogin={handleLogin} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Smart Todo
            </h1>
            <div className="flex items-center space-x-4">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <button
                onClick={handleLogout}
                className="px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              >
                退出
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading && todos.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-400 text-lg">加载中...</p>
          </div>
        ) : (
          <Routes>
            <Route
              path="/"
              element={<Home todos={todos} setTodos={setTodos} onRefresh={loadTodos} />}
            />
            <Route
              path="/kanban"
              element={<Kanban todos={todos} setTodos={setTodos} onRefresh={loadTodos} />}
            />
            <Route path="/stats" element={<Stats todos={todos} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
    </div>
  )
}

export default App
