import { updateTodo } from '../api'
import type { Todo } from '../api'

interface KanbanProps {
  todos: Todo[]
  setTodos: React.Dispatch<React.SetStateAction<Todo[]>>
  onRefresh: () => Promise<void>
}

const columns: { key: Todo['status']; label: string; dotColor: string; bgColor: string }[] = [
  { key: 'todo', label: '待办', dotColor: 'bg-gray-500', bgColor: 'bg-gray-50' },
  { key: 'in_progress', label: '进行中', dotColor: 'bg-blue-500', bgColor: 'bg-blue-50' },
  { key: 'done', label: '已完成', dotColor: 'bg-green-500', bgColor: 'bg-green-50' },
]

const priorityBorder: Record<string, string> = {
  high: 'border-l-red-500',
  medium: 'border-l-orange-400',
  low: 'border-l-green-400',
}

const priorityDot: Record<string, string> = {
  high: 'bg-red-500',
  medium: 'bg-orange-400',
  low: 'bg-green-400',
}

const categoryLabels: Record<string, string> = {
  work: '工作',
  personal: '生活',
  study: '学习',
  health: '健康',
  '': '未分类',
}

function getCategoryLabel(cat: string): string {
  return categoryLabels[cat] || cat
}

function Kanban({ todos, setTodos, onRefresh }: KanbanProps) {
  const moveTask = async (id: string, newStatus: Todo['status']) => {
    try {
      const res = await updateTodo(id, { status: newStatus })
      setTodos((prev) => prev.map((t) => (t.id === id ? res.data : t)))
    } catch {
      await onRefresh()
    }
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-800 mb-4">任务看板</h2>
      <div className="grid grid-cols-3 gap-4">
        {columns.map((col) => {
          const items = todos.filter((t) => t.status === col.key)
          return (
            <div key={col.key} className={`${col.bgColor} rounded-lg p-4 min-h-[400px] transition-colors duration-200`}>
              <div className="flex items-center gap-2 mb-4">
                <span className={`w-3 h-3 rounded-full ${col.dotColor}`} />
                <h3 className="font-medium text-gray-700">{col.label}</h3>
                <span className="ml-auto inline-flex items-center justify-center w-6 h-6 rounded-full bg-white text-xs font-semibold text-gray-600 shadow-sm">
                  {items.length}
                </span>
              </div>
              <div className="space-y-3">
                {items.map((todo) => (
                  <div
                    key={todo.id}
                    className={`bg-white rounded-md border border-gray-200 border-l-4 ${
                      priorityBorder[todo.priority]
                    } p-3 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}
                  >
                    <div className="flex items-start gap-2 mb-1">
                      <h4 className={`text-sm font-medium flex-1 ${col.key === 'done' ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                        {todo.title}
                      </h4>
                      <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${priorityDot[todo.priority]}`} />
                    </div>
                    {todo.description && (
                      <p className="text-xs text-gray-500 mb-2">{todo.description}</p>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">{getCategoryLabel(todo.category)}</span>
                      <div className="flex gap-1">
                        {col.key !== 'todo' && (
                          <button
                            onClick={() => {
                              const prev =
                                col.key === 'in_progress' ? 'todo' : 'in_progress'
                              moveTask(todo.id, prev as Todo['status'])
                            }}
                            className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600 hover:bg-gray-200 active:scale-95 transition-all duration-150"
                          >
                            &larr;
                          </button>
                        )}
                        {col.key !== 'done' && (
                          <button
                            onClick={() => {
                              const next =
                                col.key === 'todo' ? 'in_progress' : 'done'
                              moveTask(todo.id, next as Todo['status'])
                            }}
                            className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600 hover:bg-gray-200 active:scale-95 transition-all duration-150"
                          >
                            &rarr;
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {items.length === 0 && (
                  <div className="text-center py-8">
                    <div className="text-3xl mb-2">{col.key === 'done' ? '\uD83C\uDF89' : '\uD83D\uDCED'}</div>
                    <p className="text-sm text-gray-400">{col.key === 'done' ? '还没有完成的任务' : '无任务'}</p>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Kanban
