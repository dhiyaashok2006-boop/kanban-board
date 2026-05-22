import { useState, useContext, createContext, useEffect, useRef } from "react";

// ─── Context ────────────────────────────────────────────────────────────────
const KanbanContext = createContext(null);

const COLUMNS = [
  { id: "todo", label: "To Do", color: "#6366f1" },
  { id: "inprogress", label: "In Progress", color: "#f59e0b" },
  { id: "done", label: "Done", color: "#10b981" },
];

const PRIORITIES = ["Low", "Medium", "High"];
const PRIORITY_COLORS = { Low: "#10b981", Medium: "#f59e0b", High: "#ef4444" };
const TAGS_OPTIONS = ["Design", "Dev", "Testing", "Docs", "Bug", "Feature"];

function loadTasks() {
  try {
    const saved = localStorage.getItem("kanban_tasks");
    return saved ? JSON.parse(saved) : getDefaultTasks();
  } catch {
    return getDefaultTasks();
  }
}

function getDefaultTasks() {
  return [
    { id: "1", title: "Set up project structure", description: "Initialize the repo, configure Tailwind and install dependencies.", status: "done", priority: "High", tags: ["Dev"], deadline: "" },
    { id: "2", title: "Design wireframes", description: "Create low-fidelity wireframes for all major screens.", status: "inprogress", priority: "Medium", tags: ["Design"], deadline: "" },
    { id: "3", title: "Implement authentication", description: "Add login and signup flows with JWT token handling.", status: "todo", priority: "High", tags: ["Dev", "Feature"], deadline: "" },
    { id: "4", title: "Write unit tests", description: "Cover all utility functions and context providers.", status: "todo", priority: "Low", tags: ["Testing"], deadline: "" },
  ];
}

// ─── Provider ────────────────────────────────────────────────────────────────
function KanbanProvider({ children }) {
  const [tasks, setTasks] = useState(loadTasks);

  useEffect(() => {
    localStorage.setItem("kanban_tasks", JSON.stringify(tasks));
  }, [tasks]);

  const addTask = (task) =>
    setTasks((prev) => [
      ...prev,
      { ...task, id: Date.now().toString(), status: task.status || "todo" },
    ]);

  const updateTask = (id, updates) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));

  const deleteTask = (id) =>
    setTasks((prev) => prev.filter((t) => t.id !== id));

  const moveTask = (id, newStatus) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t)));

  const reorderTasks = (dragId, hoverId, colId) => {
    setTasks((prev) => {
      const arr = [...prev];
      const dragIdx = arr.findIndex((t) => t.id === dragId);
      const hoverIdx = arr.findIndex((t) => t.id === hoverId);
      const [dragged] = arr.splice(dragIdx, 1);
      dragged.status = colId;
      arr.splice(hoverIdx, 0, dragged);
      return arr;
    });
  };

  return (
    <KanbanContext.Provider value={{ tasks, addTask, updateTask, deleteTask, moveTask, reorderTasks }}>
      {children}
    </KanbanContext.Provider>
  );
}

function useTasks() {
  return useContext(KanbanContext);
}

// ─── Modal ────────────────────────────────────────────────────────────────────
function Modal({ onClose, children }) {
  useEffect(() => {
    const handler = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.55)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        style={{ fontFamily: "'DM Sans', sans-serif" }}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Task Form ───────────────────────────────────────────────────────────────
function TaskForm({ initial, onSave, onCancel, title }) {
  const [form, setForm] = useState(
    initial || { title: "", description: "", status: "todo", priority: "Medium", tags: [], deadline: "" }
  );
  const [error, setError] = useState("");

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleTag = (tag) =>
    set("tags", form.tags.includes(tag) ? form.tags.filter((t) => t !== tag) : [...form.tags, tag]);

  const submit = () => {
    if (!form.title.trim()) { setError("Task title is required."); return; }
    setError("");
    onSave(form);
  };

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-5 text-gray-800">{title}</h2>

      {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

      <label className="block text-sm font-medium text-gray-600 mb-1">Task Title *</label>
      <input
        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        placeholder="Enter task title"
        value={form.title}
        onChange={(e) => set("title", e.target.value)}
      />

      <label className="block text-sm font-medium text-gray-600 mb-1">Description</label>
      <textarea
        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm mb-4 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400"
        rows={3}
        placeholder="Add a description..."
        value={form.description}
        onChange={(e) => set("description", e.target.value)}
      />

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Status</label>
          <select
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Priority</label>
          <select
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            value={form.priority}
            onChange={(e) => set("priority", e.target.value)}
          >
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
      </div>

      <label className="block text-sm font-medium text-gray-600 mb-1">Deadline</label>
      <input
        type="date"
        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        value={form.deadline}
        onChange={(e) => set("deadline", e.target.value)}
      />

      <label className="block text-sm font-medium text-gray-600 mb-2">Tags</label>
      <div className="flex flex-wrap gap-2 mb-6">
        {TAGS_OPTIONS.map((tag) => (
          <button
            key={tag}
            onClick={() => toggleTag(tag)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              form.tags.includes(tag)
                ? "bg-indigo-100 border-indigo-400 text-indigo-700"
                : "bg-gray-100 border-gray-200 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="flex gap-3">
        <button
          onClick={submit}
          className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
        >
          {initial ? "Save Changes" : "Add Task"}
        </button>
        <button
          onClick={onCancel}
          className="flex-1 border border-gray-200 text-gray-600 hover:bg-gray-50 font-semibold py-2.5 rounded-xl text-sm transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─── Task Detail Modal ────────────────────────────────────────────────────────
function TaskDetailModal({ task, onClose }) {
  const { updateTask, deleteTask } = useTasks();
  const [editing, setEditing] = useState(false);

  const handleSave = (updated) => {
    updateTask(task.id, updated);
    setEditing(false);
    onClose();
  };

  const handleDelete = () => {
    deleteTask(task.id);
    onClose();
  };

  if (editing) {
    return (
      <Modal onClose={onClose}>
        <TaskForm
          initial={task}
          onSave={handleSave}
          onCancel={() => setEditing(false)}
          title="Edit Task"
        />
      </Modal>
    );
  }

  const col = COLUMNS.find((c) => c.id === task.status);

  return (
    <Modal onClose={onClose}>
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-800 leading-tight mb-2">{task.title}</h2>
            <div className="flex flex-wrap gap-2 items-center">
              <span
                className="text-xs font-semibold px-3 py-1 rounded-full text-white"
                style={{ background: col?.color }}
              >
                {col?.label}
              </span>
              <span
                className="text-xs font-semibold px-3 py-1 rounded-full text-white"
                style={{ background: PRIORITY_COLORS[task.priority] }}
              >
                {task.priority} Priority
              </span>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 ml-4 text-xl">✕</button>
        </div>

        {task.description && (
          <div className="bg-gray-50 rounded-xl p-4 mb-4">
            <p className="text-sm text-gray-700 leading-relaxed">{task.description}</p>
          </div>
        )}

        {task.deadline && (
          <p className="text-sm text-gray-500 mb-3">
            📅 Due: <span className="font-medium text-gray-700">{task.deadline}</span>
          </p>
        )}

        {task.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {task.tags.map((tag) => (
              <span key={tag} className="bg-indigo-50 text-indigo-700 text-xs font-medium px-3 py-1 rounded-full border border-indigo-200">
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={() => setEditing(true)}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
          >
            ✏️ Edit Task
          </button>
          <button
            onClick={handleDelete}
            className="flex-1 border border-red-200 text-red-500 hover:bg-red-50 font-semibold py-2.5 rounded-xl text-sm transition-colors"
          >
            🗑 Delete
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Task Card ────────────────────────────────────────────────────────────────
function TaskCard({ task, colId }) {
  const { moveTask, reorderTasks } = useTasks();
  const [detail, setDetail] = useState(false);
  const dragRef = useRef(null);

  const handleDragStart = (e) => {
    e.dataTransfer.setData("taskId", task.id);
    e.dataTransfer.setData("fromCol", task.status);
    e.dataTransfer.effectAllowed = "move";
    setTimeout(() => dragRef.current?.classList.add("opacity-40"), 0);
  };

  const handleDragEnd = () => {
    dragRef.current?.classList.remove("opacity-40");
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const dragId = e.dataTransfer.getData("taskId");
    if (dragId && dragId !== task.id) {
      reorderTasks(dragId, task.id, colId);
    }
  };

  const overdue = task.deadline && new Date(task.deadline) < new Date() && task.status !== "done";

  return (
    <>
      <div
        ref={dragRef}
        draggable
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => setDetail(true)}
        className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md transition-all select-none group"
        style={{ fontFamily: "'DM Sans', sans-serif" }}
      >
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-800 leading-snug flex-1 pr-2 group-hover:text-indigo-700 transition-colors">
            {task.title}
          </h3>
          <span
            className="text-xs font-bold px-2 py-0.5 rounded-full text-white flex-shrink-0"
            style={{ background: PRIORITY_COLORS[task.priority] || "#94a3b8" }}
          >
            {task.priority}
          </span>
        </div>

        {task.description && (
          <p className="text-xs text-gray-500 line-clamp-2 mb-3 leading-relaxed">{task.description}</p>
        )}

        {task.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {task.tags.map((tag) => (
              <span key={tag} className="bg-indigo-50 text-indigo-600 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                {tag}
              </span>
            ))}
          </div>
        )}

        {task.deadline && (
          <p className={`text-[11px] font-medium ${overdue ? "text-red-500" : "text-gray-400"}`}>
            {overdue ? "⚠️" : "📅"} {task.deadline}
          </p>
        )}

        <div className="flex gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
          {COLUMNS.filter((c) => c.id !== task.status).map((col) => (
            <button
              key={col.id}
              onClick={(e) => { e.stopPropagation(); moveTask(task.id, col.id); }}
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white transition-opacity"
              style={{ background: col.color }}
            >
              → {col.label}
            </button>
          ))}
        </div>
      </div>

      {detail && <TaskDetailModal task={task} onClose={() => setDetail(false)} />}
    </>
  );
}

// ─── Column ───────────────────────────────────────────────────────────────────
function Column({ col, tasks }) {
  const { moveTask } = useTasks();
  const [dragOver, setDragOver] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };
  const handleDragLeave = () => setDragOver(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const taskId = e.dataTransfer.getData("taskId");
    if (taskId) moveTask(taskId, col.id);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex flex-col rounded-2xl transition-all ${dragOver ? "ring-2 ring-offset-1" : ""}`}
      style={{
        background: dragOver ? `${col.color}10` : "#f8fafc",
        ringColor: col.color,
        minHeight: "200px",
        flex: "1 1 0",
        minWidth: "260px",
      }}
    >
      {/* Column header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
        <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: col.color }} />
        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">{col.label}</h2>
        <span
          className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full text-white"
          style={{ background: col.color }}
        >
          {tasks.length}
        </span>
      </div>

      {/* Cards */}
      <div className="flex flex-col gap-3 p-3 flex-1">
        {tasks.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-xs text-gray-400 border-2 border-dashed border-gray-200 rounded-xl min-h-24">
            Drop tasks here
          </div>
        ) : (
          tasks.map((task) => <TaskCard key={task.id} task={task} colId={col.id} />)
        )}
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
function App() {
  const { tasks, addTask } = useTasks();
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const [filterPriority, setFilterPriority] = useState("All");

  const filtered = tasks.filter((t) => {
    const matchSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description?.toLowerCase().includes(search.toLowerCase());
    const matchPriority = filterPriority === "All" || t.priority === filterPriority;
    return matchSearch && matchPriority;
  });

  const tasksByCol = (colId) => filtered.filter((t) => t.status === colId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* Google Font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" />

      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-sm font-black">K</span>
            </div>
            <div>
              <h1 className="text-lg font-black text-gray-800 leading-none">KanbanFlow</h1>
              <p className="text-xs text-gray-400">Task Management Board</p>
            </div>
          </div>

          <div className="flex-1 flex items-center gap-3 ml-auto flex-wrap">
            <input
              className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 w-52"
              placeholder="🔍 Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
            >
              <option value="All">All Priorities</option>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
            <button
              onClick={() => setShowAdd(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2 rounded-xl text-sm transition-colors flex items-center gap-2"
            >
              <span className="text-lg leading-none">+</span> Add Task
            </button>
          </div>
        </div>

        {/* Summary bar */}
        <div className="max-w-7xl mx-auto px-6 pb-3 flex gap-6">
          {COLUMNS.map((col) => (
            <div key={col.id} className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ background: col.color }} />
              <span className="text-xs text-gray-500">{col.label}:</span>
              <span className="text-xs font-bold" style={{ color: col.color }}>
                {tasksByCol(col.id).length}
              </span>
            </div>
          ))}
          <div className="ml-auto text-xs text-gray-400">{filtered.length} task{filtered.length !== 1 ? "s" : ""} shown</div>
        </div>
      </header>

      {/* Board */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex gap-5 overflow-x-auto pb-4">
          {COLUMNS.map((col) => (
            <Column key={col.id} col={col} tasks={tasksByCol(col.id)} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-3">📋</div>
            <p className="font-medium">No tasks found. Add one or clear filters.</p>
          </div>
        )}
      </main>

      {/* Add Task Modal */}
      {showAdd && (
        <Modal onClose={() => setShowAdd(false)}>
          <TaskForm
            onSave={(form) => { addTask(form); setShowAdd(false); }}
            onCancel={() => setShowAdd(false)}
            title="Add New Task"
          />
        </Modal>
      )}
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function KanbanBoard() {
  return (
    <KanbanProvider>
      <App />
    </KanbanProvider>
  );
}
