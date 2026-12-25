import { useEffect, useState } from "react";
import "./styles.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";
const STATUSES = ["Scripted", "Shot", "Edited", "Posted"];

export default function App() {
  const [clients, setClients] = useState([]);
  const [videos, setVideos] = useState([]);
  const [clientId, setClientId] = useState("");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");

  async function loadData() {
    const [cRes, vRes] = await Promise.all([
      fetch(`${API}/clients/`),
      fetch(`${API}/videos/`),
    ]);
    const cData = await cRes.json();
    const vData = await vRes.json();
    setClients(cData);
    setVideos(vData);
    if (!clientId && cData.length) setClientId(String(cData[0].id));
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim() || !clientId) return;
    await fetch(`${API}/videos/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client: Number(clientId),
        title: title.trim(),
        status: "Scripted",
        due_date: dueDate || null,
      }),
    });
    setTitle("");
    setDueDate("");
    loadData();
  }

  async function handleStatus(id, status) {
    await fetch(`${API}/videos/${id}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadData();
  }

  async function handleDelete(id) {
    await fetch(`${API}/videos/${id}/`, { method: "DELETE" });
    loadData();
  }

  return (
    <div className="wrap">
      <div className="top">
        <h1>Agency Video Workflow Portal</h1>
        <span>{videos.length} Deliverables</span>
      </div>

      <div className="stats">
        {STATUSES.map((s) => (
          <div className="card" key={s}>
            <span>{s}</span>
            <strong>{videos.filter((v) => v.status === s).length}</strong>
          </div>
        ))}
      </div>

      <form className="form-row" onSubmit={handleAdd}>
        <select value={clientId} onChange={(e) => setClientId(e.target.value)} required>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.niche})
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Video title (e.g., Reel #4: Showroom Walkaround)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        <button type="submit">+ Add Video</button>
      </form>

      <table>
        <thead>
          <tr>
            <th>Client</th>
            <th>Deliverable</th>
            <th>Due Date</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {videos.map((v) => (
            <tr key={v.id}>
              <td>
                <strong>{v.client_name}</strong>
                <div style={{ color: "#94a3b8", fontSize: 12 }}>{v.client_niche}</div>
              </td>
              <td>{v.title}</td>
              <td>{v.due_date || "TBD"}</td>
              <td>
                <select value={v.status} onChange={(e) => handleStatus(v.id, e.target.value)}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </td>
              <td>
                <button className="danger" onClick={() => handleDelete(v.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}