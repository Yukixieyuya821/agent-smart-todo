import { useEffect, useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
} from 'recharts'
import { fetchStatsSummary, fetchTrend } from '../api'
import type { Todo, StatsSummary, TrendPoint } from '../api'

const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4']

const categoryLabels: Record<string, string> = {
  work: '工作',
  personal: '生活',
  study: '学习',
  health: '健康',
}

function getCategoryLabel(cat: string): string {
  return categoryLabels[cat] || cat
}

interface StatsProps {
  todos: Todo[]
}

function Stats({ todos }: StatsProps) {
  const [summary, setSummary] = useState<StatsSummary | null>(null)
  const [trend, setTrend] = useState<TrendPoint[]>([])

  useEffect(() => {
    fetchStatsSummary()
      .then((res) => setSummary(res.data))
      .catch(() => {
        // fallback: keep null, use local computation
      })
    fetchTrend(14)
      .then((res) => setTrend(res.data))
      .catch(() => {
        // ignore
      })
  }, [])

  // Local computation as fallback when API not available
  const localCategoryData = useMemo(() => {
    const map: Record<string, number> = {}
    todos.forEach((t) => {
      const key = t.category || ''
      map[key] = (map[key] || 0) + 1
    })
    return Object.entries(map).map(([name, value]) => ({
      name: getCategoryLabel(name),
      value,
    }))
  }, [todos])

  const localPriorityData = useMemo(() => {
    const map: Record<string, number> = { high: 0, medium: 0, low: 0 }
    todos.forEach((t) => {
      map[t.priority] = (map[t.priority] || 0) + 1
    })
    const labels: Record<string, string> = {
      high: '高优先级',
      medium: '中优先级',
      low: '低优先级',
    }
    return Object.entries(map).map(([key, value]) => ({
      name: labels[key],
      value,
    }))
  }, [todos])

  const localStatusData = useMemo(() => {
    const map: Record<string, number> = { todo: 0, in_progress: 0, done: 0 }
    todos.forEach((t) => {
      map[t.status] = (map[t.status] || 0) + 1
    })
    const labels: Record<string, string> = {
      todo: '待办',
      in_progress: '进行中',
      done: '已完成',
    }
    return Object.entries(map).map(([key, value]) => ({
      name: labels[key],
      value,
    }))
  }, [todos])

  // Use API summary if available, otherwise local
  const categoryData = useMemo(() => {
    if (summary?.by_category && Object.keys(summary.by_category).length > 0) {
      return Object.entries(summary.by_category).map(([name, value]) => ({
        name: getCategoryLabel(name),
        value,
      }))
    }
    return localCategoryData
  }, [summary, localCategoryData])

  const priorityData = useMemo(() => {
    if (summary?.by_priority && Object.keys(summary.by_priority).length > 0) {
      const labels: Record<string, string> = {
        high: '高优先级',
        medium: '中优先级',
        low: '低优先级',
      }
      return Object.entries(summary.by_priority).map(([key, value]) => ({
        name: labels[key] || key,
        value,
      }))
    }
    return localPriorityData
  }, [summary, localPriorityData])

  const statusData = useMemo(() => {
    if (summary?.by_status && Object.keys(summary.by_status).length > 0) {
      const labels: Record<string, string> = {
        todo: '待办',
        in_progress: '进行中',
        done: '已完成',
      }
      return Object.entries(summary.by_status).map(([key, value]) => ({
        name: labels[key] || key,
        value,
      }))
    }
    return localStatusData
  }, [summary, localStatusData])

  const totalTasks = summary?.total ?? todos.length
  const doneTasks = summary?.completed ?? todos.filter((t) => t.status === 'done').length
  const overdueTasks = summary?.overdue ?? todos.filter((t) => {
    if (t.status === 'done' || !t.due_date) return false
    const now = new Date()
    now.setHours(23, 59, 59, 999)
    return new Date(t.due_date) < now
  }).length
  const pendingTasks = summary?.pending ?? todos.filter((t) => t.status !== 'done').length
  const highPriorityPending = todos.filter((t) => t.priority === 'high' && t.status !== 'done').length

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-800 mb-6">任务统计</h2>

      <div className="grid grid-cols-5 gap-4 mb-8">
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center border-t-4 border-t-indigo-500 transition-all duration-200 hover:shadow-md">
          <div className="text-2xl mb-1">{'\uD83D\uDCCB'}</div>
          <p className="text-3xl font-bold text-indigo-600">{totalTasks}</p>
          <p className="text-sm text-gray-500 mt-1">总任务数</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center border-t-4 border-t-green-500 transition-all duration-200 hover:shadow-md">
          <div className="text-2xl mb-1">{'\u2705'}</div>
          <p className="text-3xl font-bold text-green-600">{doneTasks}</p>
          <p className="text-sm text-gray-500 mt-1">已完成</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center border-t-4 border-t-blue-500 transition-all duration-200 hover:shadow-md">
          <div className="text-2xl mb-1">{'\uD83D\uDCC5'}</div>
          <p className="text-3xl font-bold text-blue-600">{pendingTasks}</p>
          <p className="text-sm text-gray-500 mt-1">待完成</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center border-t-4 border-t-red-500 transition-all duration-200 hover:shadow-md">
          <div className="text-2xl mb-1">{'\uD83D\uDD25'}</div>
          <p className="text-3xl font-bold text-red-600">{highPriorityPending}</p>
          <p className="text-sm text-gray-500 mt-1">高优先级未完成</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center border-t-4 border-t-amber-500 transition-all duration-200 hover:shadow-md">
          <div className="text-2xl mb-1">{'\u26A0\uFE0F'}</div>
          <p className="text-3xl font-bold text-amber-600">{overdueTasks}</p>
          <p className="text-sm text-gray-500 mt-1">逾期任务</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Category bar chart */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 transition-all duration-200 hover:shadow-md">
          <h3 className="text-sm font-semibold text-gray-600 mb-4">按分类分布</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Bar dataKey="value" name="任务数" radius={[4, 4, 0, 0]} isAnimationActive={true} animationDuration={800}>
                {categoryData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Priority pie chart */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 transition-all duration-200 hover:shadow-md">
          <h3 className="text-sm font-semibold text-gray-600 mb-4">按优先级分布</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={priorityData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}`}
                isAnimationActive={true}
                animationDuration={800}
              >
                {priorityData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={['#ef4444', '#f59e0b', '#10b981'][index]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Status pie chart */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 transition-all duration-200 hover:shadow-md">
          <h3 className="text-sm font-semibold text-gray-600 mb-4">按状态分布</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}`}
                isAnimationActive={true}
                animationDuration={800}
              >
                {statusData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={['#9ca3af', '#3b82f6', '#10b981'][index]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Trend line chart */}
        {trend.length > 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-4 transition-all duration-200 hover:shadow-md">
            <h3 className="text-sm font-semibold text-gray-600 mb-4">近两周趋势</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="created"
                  name="新建"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="completed"
                  name="完成"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}

export default Stats
