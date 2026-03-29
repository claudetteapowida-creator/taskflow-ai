import { useState } from "react"
import { Doughnut, Bar } from "react-chartjs-2"
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement, Title
} from "chart.js"

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title)

const API = "http://127.0.0.1:5000"

function Login({ onLogin }) {
  const [form, setForm] = useState({ username: "", password: "" })
  const [isRegister, setIsRegister] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async () => {
    const url = isRegister ? `${API}/register` : `${API}/login`
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    })
    const data = await res.json()
    if (data.error) return setError(data.error)
    if (!isRegister) onLogin(data)
    else { setIsRegister(false); setError("Compte créé ! Connecte-toi.") }
  }

  return (
    <div style={styles.authContainer}>
      <div style={styles.authBox}>
        <h1 style={styles.logo}>⚡ TaskFlow AI</h1>
        <h2 style={styles.authTitle}>{isRegister ? "Créer un compte" : "Connexion"}</h2>
        {error && <p style={styles.error}>{error}</p>}
        <input style={styles.input} placeholder="Nom d'utilisateur"
          value={form.username} onChange={e => setForm({...form, username: e.target.value})} />
        <input style={styles.input} placeholder="Mot de passe" type="password"
          value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
        <button style={styles.btnPrimary} onClick={handleSubmit}>
          {isRegister ? "S'inscrire" : "Se connecter"}
        </button>
        <p style={styles.switchText} onClick={() => setIsRegister(!isRegister)}>
          {isRegister ? "Déjà un compte ? Connecte-toi" : "Pas de compte ? Inscris-toi"}
        </p>
      </div>
    </div>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [tasks, setTasks] = useState([])
  const [newTask, setNewTask] = useState({ title: "", description: "", priority: "medium" })
  const [stats, setStats] = useState({ todo: 0, inprogress: 0, done: 0 })
  const [showChart, setShowChart] = useState(false)

  const loadTasks = async (userId) => {
    const res = await fetch(`${API}/tasks?user_id=${userId}`)
    const data = await res.json()
    setTasks(data)
  }

  const loadStats = async (userId) => {
    const res = await fetch(`${API}/stats?user_id=${userId}`)
    const data = await res.json()
    setStats(data)
  }

  const handleLogin = (userData) => {
    setUser(userData)
    loadTasks(userData.user_id)
    loadStats(userData.user_id)
  }

  const addTask = async () => {
    if (!newTask.title) return
    await fetch(`${API}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newTask, status: "todo", user_id: user.user_id })
    })
    setNewTask({ title: "", description: "", priority: "medium" })
    loadTasks(user.user_id)
    loadStats(user.user_id)
  }

  const moveTask = async (task, newStatus) => {
    await fetch(`${API}/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...task, status: newStatus })
    })
    loadTasks(user.user_id)
    loadStats(user.user_id)
  }

  const deleteTask = async (taskId) => {
    await fetch(`${API}/tasks/${taskId}`, { method: "DELETE" })
    loadTasks(user.user_id)
    loadStats(user.user_id)
  }

  const columns = [
    { key: "todo", label: "📋 À faire", color: "#6366f1" },
    { key: "inprogress", label: "⚡ En cours", color: "#f59e0b" },
    { key: "done", label: "✅ Terminé", color: "#10b981" },
  ]

  const priorityColor = { low: "#10b981", medium: "#f59e0b", high: "#ef4444" }

  const doughnutData = {
    labels: ["À faire", "En cours", "Terminé"],
    datasets: [{
      data: [stats.todo, stats.inprogress, stats.done],
      backgroundColor: ["#6366f1", "#f59e0b", "#10b981"],
      borderWidth: 0,
    }]
  }

  const barData = {
    labels: ["À faire", "En cours", "Terminé"],
    datasets: [{
      label: "Nombre de tâches",
      data: [stats.todo, stats.inprogress, stats.done],
      backgroundColor: ["#6366f1", "#f59e0b", "#10b981"],
      borderRadius: 8,
    }]
  }

  const barOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: "#e2e8f0" } },
      title: { display: true, text: "Progression par statut", color: "#e2e8f0" }
    },
    scales: {
      x: { ticks: { color: "#94a3b8" }, grid: { color: "#1e293b" } },
      y: { ticks: { color: "#94a3b8" }, grid: { color: "#334155" }, beginAtZero: true }
    }
  }

  const doughnutOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: "#e2e8f0" } },
      title: { display: true, text: "Répartition des tâches", color: "#e2e8f0" }
    }
  }

  if (!user) return <Login onLogin={handleLogin} />

  const total = stats.todo + stats.inprogress + stats.done
  const percent = total > 0 ? Math.round((stats.done / total) * 100) : 0

  return (
    <div style={styles.app}>
      <div style={styles.header}>
        <h1 style={styles.logo}>⚡ TaskFlow AI</h1>
        <div style={styles.headerRight}>
          <button style={showChart ? styles.btnActive : styles.btnOutline}
            onClick={() => setShowChart(!showChart)}>
            {showChart ? "📋 Kanban" : "📊 Graphiques"}
          </button>
          <span style={styles.welcome}>👋 {user.username}</span>
          <button style={styles.btnLogout} onClick={() => setUser(null)}>Déconnexion</button>
        </div>
      </div>

      <div style={styles.statsRow}>
        {columns.map(col => (
          <div key={col.key} style={{...styles.statCard, borderTop: `3px solid ${col.color}`}}>
            <span style={{...styles.statNumber, color: col.color}}>{stats[col.key]}</span>
            <span style={styles.statLabel}>{col.label}</span>
          </div>
        ))}
        <div style={{...styles.statCard, borderTop: "3px solid #8b5cf6"}}>
          <span style={{...styles.statNumber, color: "#8b5cf6"}}>{percent}%</span>
          <span style={styles.statLabel}>✨ Complété</span>
        </div>
      </div>

      {showChart ? (
        <div style={styles.chartsContainer}>
          <div style={styles.chartBox}>
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>
          <div style={styles.chartBox}>
            <Bar data={barData} options={barOptions} />
          </div>
        </div>
      ) : (
        <>
          <div style={styles.addTaskBox}>
            <input style={styles.input} placeholder="Titre de la tâche..."
              value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})}
              onKeyDown={e => e.key === "Enter" && addTask()} />
            <input style={styles.input} placeholder="Description (optionnel)"
              value={newTask.description} onChange={e => setNewTask({...newTask, description: e.target.value})} />
            <select style={styles.select} value={newTask.priority}
              onChange={e => setNewTask({...newTask, priority: e.target.value})}>
              <option value="low">🟢 Faible</option>
              <option value="medium">🟡 Moyen</option>
              <option value="high">🔴 Urgent</option>
            </select>
            <button style={styles.btnPrimary} onClick={addTask}>+ Ajouter</button>
          </div>

          <div style={styles.kanban}>
            {columns.map(col => (
              <div key={col.key} style={styles.column}>
                <h3 style={{...styles.colTitle, color: col.color}}>{col.label}</h3>
                {tasks.filter(t => t.status === col.key).map(task => (
                  <div key={task.id} style={styles.card}>
                    <div style={styles.cardHeader}>
                      <span style={styles.cardTitle}>{task.title}</span>
                      <span style={{...styles.priority, background: priorityColor[task.priority]}}>
                        {task.priority}
                      </span>
                    </div>
                    {task.description && <p style={styles.cardDesc}>{task.description}</p>}
                    <div style={styles.cardActions}>
                      {col.key !== "todo" && (
                        <button style={styles.btnMove} onClick={() => moveTask(task, col.key === "inprogress" ? "todo" : "inprogress")}>◀</button>
                      )}
                      {col.key !== "done" && (
                        <button style={styles.btnMove} onClick={() => moveTask(task, col.key === "todo" ? "inprogress" : "done")}>▶</button>
                      )}
                      <button style={styles.btnDelete} onClick={() => deleteTask(task.id)}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

const styles = {
  app: { minHeight: "100vh", background: "#0f172a", color: "#e2e8f0", fontFamily: "sans-serif", padding: "0 0 40px" },
  authContainer: { minHeight: "100vh", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center" },
  authBox: { background: "#1e293b", padding: "40px", borderRadius: "16px", width: "340px", display: "flex", flexDirection: "column", gap: "12px" },
  logo: { color: "#6366f1", margin: 0, fontSize: "24px" },
  authTitle: { color: "#e2e8f0", margin: 0 },
  error: { color: "#f87171", fontSize: "14px", margin: 0 },
  input: { padding: "10px 14px", borderRadius: "8px", border: "1px solid #334155", background: "#0f172a", color: "#e2e8f0", fontSize: "14px", width: "100%", boxSizing: "border-box" },
  select: { padding: "10px 14px", borderRadius: "8px", border: "1px solid #334155", background: "#0f172a", color: "#e2e8f0", fontSize: "14px" },
  btnPrimary: { padding: "10px 20px", background: "#6366f1", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold", fontSize: "14px" },
  btnOutline: { padding: "8px 16px", background: "transparent", color: "#6366f1", border: "1px solid #6366f1", borderRadius: "8px", cursor: "pointer", fontSize: "14px" },
  btnActive: { padding: "8px 16px", background: "#6366f1", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "14px" },
  btnLogout: { padding: "6px 14px", background: "#334155", color: "#e2e8f0", border: "none", borderRadius: "8px", cursor: "pointer" },
  switchText: { color: "#6366f1", cursor: "pointer", fontSize: "14px", textAlign: "center" },
  header: { background: "#1e293b", padding: "16px 32px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #334155" },
  headerRight: { display: "flex", alignItems: "center", gap: "16px" },
  welcome: { color: "#94a3b8", fontSize: "14px" },
  statsRow: { display: "flex", gap: "16px", padding: "24px 32px 0", flexWrap: "wrap" },
  statCard: { background: "#1e293b", borderRadius: "12px", padding: "20px 24px", flex: 1, display: "flex", flexDirection: "column", gap: "4px" },
  statNumber: { fontSize: "32px", fontWeight: "bold" },
  statLabel: { color: "#94a3b8", fontSize: "14px" },
  addTaskBox: { display: "flex", gap: "12px", padding: "24px 32px", flexWrap: "wrap", background: "#1e293b", margin: "24px 32px", borderRadius: "12px" },
  kanban: { display: "flex", gap: "16px", padding: "0 32px" },
  column: { flex: 1, background: "#1e293b", borderRadius: "12px", padding: "16px", minHeight: "300px" },
  colTitle: { margin: "0 0 16px", fontSize: "15px", fontWeight: "bold" },
  card: { background: "#0f172a", borderRadius: "10px", padding: "14px", marginBottom: "10px" },
  cardHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" },
  cardTitle: { fontWeight: "bold", fontSize: "14px" },
  priority: { fontSize: "11px", padding: "2px 8px", borderRadius: "20px", color: "#fff" },
  cardDesc: { color: "#94a3b8", fontSize: "13px", margin: "0 0 10px" },
  cardActions: { display: "flex", gap: "8px", justifyContent: "flex-end" },
  btnMove: { padding: "4px 10px", background: "#334155", color: "#e2e8f0", border: "none", borderRadius: "6px", cursor: "pointer" },
  btnDelete: { padding: "4px 8px", background: "transparent", border: "none", cursor: "pointer" },
  chartsContainer: { display: "flex", gap: "24px", padding: "24px 32px", flexWrap: "wrap" },
  chartBox: { background: "#1e293b", borderRadius: "12px", padding: "24px", flex: 1, minWidth: "300px" },
}

export default App