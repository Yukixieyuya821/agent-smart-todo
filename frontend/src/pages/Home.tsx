import { useMemo, useState } from 'react'
import {
  parseNaturalLanguage,
  createTodo,
  deleteTodo as deleteTodoApi,
  updateTodo,
} from '../api'
import type { Todo } from '../api'

interface HomeProps {
  todos: Todo[]
  setTodos: React.Dispatch<React.SetStateAction<Todo[]>>
  onRefresh: () => Promise<void>
}

const priorityColors: Record<string, string> = {
  high: 'bg-red-100 text-red-700 border border-red-200',
  medium: 'bg-orange-100 text-orange-700 border border-orange-200',
  low: 'bg-green-100 text-green-700 border border-green-200',
}

const priorityLabels: Record<string, string> = {
  high: '高',
  medium: '中',
  low: '低',
}

const statusLabels: Record<string, string> = {
  todo: '待办',
  in_progress: '进行中',
  done: '已完成',
}

const statusColors: Record<string, string> = {
  todo: 'bg-gray-100 text-gray-700',
  in_progress: 'bg-blue-100 text-blue-700',
  done: 'bg-green-100 text-green-700',
}

const statusIcons: Record<string, string> = {
  todo: '\u25CB',
  in_progress: '\u25D4',
  done: '\u25CF',
}

const categoryLabels: Record<string, string> = {
  work: '工作',
  personal: '生活',
  study: '学习',
  health: '健康',
  '': '未分类',
}

const categoryIcons: Record<string, string> = {
  work: '\uD83D\uDCBC',
  personal: '\uD83C\uDFE0',
  study: '\uD83D\uDCDA',
  health: '\uD83C\uDFCB\uFE0F',
  '': '\uD83D\uDCCC',
}

function getCategoryLabel(cat: string): string {
  return categoryLabels[cat] || cat
}

function getCategoryIcon(cat: string): string {
  return categoryIcons[cat] || '\uD83D\uDCCB'
}

function Home({ todos, setTodos, onRefresh }: HomeProps) {
  const [nlInput, setNlInput] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [submitting, setSubmitting] = useState(false)

  const categories = useMemo(() => {
    const cats = Array.from(new Set(todos.map((t) => t.category).filter(Boolean)))
    return ['all', ...cats]
  }, [todos])

  const filteredTodos = useMemo(() => {
    if (selectedCategory === 'all') return todos
    return todos.filter((t) => t.category === selectedCategory)
  }, [todos, selectedCategory])

  const handleNlSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nlInput.trim() || submitting) return

    setSubmitting(true)
    let title = nlInput.trim()
    let priority = 'medium'
    let category = ''

    try {
      const res = await parseNaturalLanguage(nlInput.trim())
      const parsed = res.data
      if (parsed.title) title = parsed.title
      if (parsed.priority && ['low', 'medium', 'high'].includes(parsed.priority)) {
        priority = parsed.priority
      }
      if (parsed.category) category = parsed.category
    } catch {
      // fallback: use raw input as title
    }

    try {
      const res = await createTodo({ title, priority, category })
      setTodos((prev) => [res.data, ...prev])
      setNlInput('')
    } catch {
      await onRefresh()
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteTodoApi(id)
      setTodos((prev) => prev.filter((t) => t.id !== id))
    } catch {
      await onRefresh()
    }
  }

  const handleToggleStatus = async (todo: Todo) => {
    const nextStatus =
      todo.status === 'todo'
        ? 'in_progress'
        : todo.status === 'in_progress'
          ? 'done'
          : 'todo'

    try {
      const res = await updateTodo(todo.id, { status: nextStatus })
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? res.data : t)))
    } catch {
      await onRefresh()
    }
  }

  return (
    <div className="flex gap-6">
      {/* Left sidebar - category filter */}
      <aside className="w-48 flex-shrink-0">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          分类筛选
        </h2>
        <ul className="space-y-1">
          {categories.map((cat) => (
            <li key={cat}>
              <button
                onClick={() => setSelectedCategory(cat)}
                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-all duration-200 ${
                  selectedCategory === cat
                    ? 'bg-indigo-100 text-indigo-700 font-medium shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100 hover:translate-x-0.5'
                }`}
              >
                <span className="mr-1.5">{getCategoryIcon(cat)}</span>
                {cat === 'all' ? '全部' : getCategoryLabel(cat)}
                <span className="ml-2 text-xs text-gray-400">
                  (
                  {cat === 'all'
                    ? todos.length
                    : todos.filter((t) => t.category === cat).length}
                  )
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* Right main content */}
      <div className="flex-1">
        {/* Natural language input */}
        <form onSubmit={handleNlSubmit} className="mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={nlInput}
              onChange={(e) => setNlInput(e.target.value)}
              placeholder="用自然语言添加任务，如：明天下午3点提醒我开会..."
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg shadow-sm text-sm transition-all duration-300 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:border-indigo-500 focus:shadow-lg focus:shadow-indigo-100 outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-200 active:scale-95 transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? '...' : '添加'}
            </button>
          </div>
        </form>

        {/* Task list */}
        <div className="space-y-3">
          {filteredTodos.length === 0 && (
            <div className="text-center py-16">
              <div className="text-6xl mb-4">{'\uD83D\uDCED'}</div>
              <p className="text-gray-400 text-lg mb-2">暂无任务</p>
              <p className="text-gray-300 text-sm">试试在上方输入框用自然语言添加一个任务吧</p>
            </div>
          )}
          {filteredTodos.map((todo) => (
            <div
              key={todo.id}
              className={`bg-white rounded-lg border border-gray-200 p-4 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${
                todo.status === 'done' ? 'opacity-60' : 'shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3
                      className={`text-base font-medium ${
                        todo.status === 'done'
                          ? 'line-through text-gray-400'
                          : 'text-gray-900'
                      }`}
                    >
                      {todo.title}
                    </h3>
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        priorityColors[todo.priority]
                      }`}
                    >
                      {priorityLabels[todo.priority]}
                    </span>
                    <button
                      onClick={() => handleToggleStatus(todo)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium cursor-pointer transition-all duration-200 hover:shadow-sm ${
                        statusColors[todo.status]
                      }`}
                      title="点击切换状态"
                    >
                      <span>{statusIcons[todo.status]}</span>
                      {statusLabels[todo.status]}
                    </button>
                  </div>
                  {todo.description && (
                    <p className={`text-sm mb-1 ${todo.status === 'done' ? 'text-gray-300' : 'text-gray-500'}`}>
                      {todo.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    <span>
                      {getCategoryIcon(todo.category)} {getCategoryLabel(todo.category)}
                    </span>
                    {todo.due_date && <span>截止: {todo.due_date}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => handleDelete(todo.id)}
                    className="px-3 py-1 text-xs rounded border border-red-300 text-red-600 hover:bg-red-50 hover:shadow-sm active:scale-95 transition-all duration-200"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Home
