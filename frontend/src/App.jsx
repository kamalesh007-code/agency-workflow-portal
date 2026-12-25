import { useEffect, useState } from "react";
import "./styles.css";

const API = "https://agency-workflow-portal.onrender.com/api";
const STATUSES = ["Scripted", "Shot", "Edited", "Posted"];

export default function App() {
  const [clients, setClients] = useState([]);
  const [team, setTeam] = useState([]);
  const [videos, setVideos] = useState([]);

  const [currentUser, setCurrentUser] = useState(
    () => localStorage.getItem("agency_user") || ""
  );
  const [filterMember, setFilterMember] = useState("all");

  const [newClientName, setNewClientName] = useState("");
  const [newClientNiche, setNewClientNiche] = useState("");
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("Member");

  const [clientId, setClientId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    try {
      const [cRes, tRes, vRes] = await Promise.all([
        fetch(`${API}/clients/`),
        fetch(`${API}/team/`),
        fetch(`${API}/videos/`),
      ]);
      const [cData, tData, vData] = await Promise.all([
        cRes.json(),
        tRes.json(),
        vRes.json(),
      ]);
      setClients(cData);
      setTeam(tData);
      setVideos(vData);
      if (!clientId && cData.length) setClientId(String(cData[0].id));
      if (!currentUser && tData.length) {
        setCurrentUser(tData[0].name);
        localStorage.setItem("agency_user", tData[0].name);
      }
    } catch (err) {
      setError(`Could not load data: ${err.message}`);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleUserChange(name) {
    setCurrentUser(name);
    localStorage.setItem("agency_user", name);
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    setError("");
    const res = await fetch(`${API}/team/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newMemberName.trim(), role: newMemberRole }),
    });
    if (!res.ok) {
      setError(`Failed to add team member (${res.status}).`);
      return;
    }
    const created = await res.json();
    setNewMemberName("");
    handleUserChange(created.name);
    loadData();
  }

  async function handleAddClient(e) {
    e.preventDefault();
    if (!newClientName.trim()) return;
    setError("");
    const res = await fetch(`${API}/clients/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newClientName.trim(),
        niche: newClientNiche.trim() || "General",
      }),
    });
    if (!res.ok) {
      setError(`Failed to add client (${res.status}).`);
      return;
    }
    const created = await res.json();
    setNewClientName("");
    setNewClientNiche("");
    setClientId(String(created.id));
    loadData();
  }

  async function handleAddVideo(e) {
    e.preventDefault();
    if (!title.trim() || !clientId) return;
    setError("");
    const res = await fetch(`${API}/videos/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client: Number(clientId),
        title: title.trim(),
        status: "Scripted",
        due_date: dueDate || null,
        assigned_to: assignedTo ? Number(assignedTo) : null,
        updated_by: currentUser || "Team",
      }),
    });
    if (!res.ok) {
      setError(`Failed to add video (${res.status}).`);
      return;
    }
    setTitle("");
    setDueDate("");
    loadData();
  }

  async function handleStatus(id, status) {
    await fetch(`${API}/videos/${id}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        updated_by: currentUser || "Team",
      }),
    });
    loadData();
  }

  async function handleAssign(id, memberId) {
    await fetch(`${API}/videos/${id}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        assigned_to: memberId ? Number(memberId) : null,
        updated_by: currentUser || "Team",
      }),
    });
    loadData();
  }

  async function handleDelete(id) {
    await fetch(`${API}/videos/${id}/`, { method: "DELETE" });
    loadData();
  }

  const visibleVideos =
    filterMember === "all"
      ? videos
      : videos.filter((v) => String(v.assigned_to) === filterMember);

  return (
    <div className="wrap">
      <div className="top">
        <div>
          <h1>Agency Video Workflow Portal</h1>
          <span>
            {visibleVideos.length} Deliverables • {team.length} Team Members
          </span>
        </div>

        <select
          value={currentUser}
          onChange={(e) => handleUserChange(e.target.value)}
          aria-label="Active team member"
        >
          {team.length === 0 ? (
            <option value="">Add team members first</option>
          ) : (
            team.map((m) => (
              <option key={m.id} value={m.name}>
                Acting as: {m.name} ({m.role})
              </option>
            ))
          )}
        </select>
      </div>

      {error && (
        <p style={{ color: "#f87171", marginBottom: 12, fontSize: 14 }}>
          {error}
        </p>
      )}

      <div className="stats">
        {STATUSES.map((s) => (
          <div className="card" key={s}>
            <span>{s}</span>
            <strong>{visibleVideos.filter((v) => v.status === s).length}</strong>
          </div>
        ))}
      </div>

      <form className="form-row" onSubmit={handleAddMember}>
        <input
          type="text"
          placeholder="Team member name (e.g., Kamalesh)"
          value={newMemberName}
          onChange={(e) => setNewMemberName(e.target.value)}
          required
        />
        <select
          value={newMemberRole}
          onChange={(e) => setNewMemberRole(e.target.value)}
        >
          <option value="Owner">Owner</option>
          <option value="Member">Member</option>
        </select>
        <button type="submit">+ Add Member</button>
      </form>

      <form className="form-row" onSubmit={handleAddClient}>
        <input
          type="text"
          placeholder="New client name"
          value={newClientName}
          onChange={(e) => setNewClientName(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Niche (e.g., Bakery)"
          value={newClientNiche}
          onChange={(e) => setNewClientNiche(e.target.value)}
        />
        <button type="submit">+ Add Client</button>
      </form>

      <form className="form-row" onSubmit={handleAddVideo}>
        <select value={clientId} onChange={(e) => setClientId(e.target.value)} required>
          {clients.length === 0 ? (
            <option value="">Add a client first...</option>
          ) : (
            clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.niche})
              </option>
            ))
          )}
        </select>
        <input
          type="text"
          placeholder="Video title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
          <option value="">Unassigned</option>
          {team.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.role})
            </option>
          ))}
        </select>
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        <button type="submit">+ Add Video</button>
      </form>

      <div className="form-row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ color: "#94a3b8", fontSize: 14 }}>Filter by Team Member:</span>
        <select value={filterMember} onChange={(e) => setFilterMember(e.target.value)}>
          <option value="all">All Team ({videos.length})</option>
          {team.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.role})
            </option>
          ))}
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Client</th>
              <th>Deliverable</th>
              <th>Assigned To</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Updated By</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleVideos.map((v) => (
              <tr key={v.id}>
                <td>
                  <strong>{v.client_name}</strong>
                  <div style={{ color: "#94a3b8", fontSize: 12 }}>{v.client_niche}</div>
                </td>
                <td>{v.title}</td>
                <td>
                  <select
                    value={v.assigned_to || ""}
                    onChange={(e) => handleAssign(v.id, e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {team.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{v.due_date || "TBD"}</td>
                <td>
                  <select
                    value={v.status}
                    onChange={(e) => handleStatus(v.id, e.target.value)}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td style={{ color: "#94a3b8", fontSize: 13 }}>
                  {v.updated_by || "—"}
                </td>
                <td>
                  <button className="danger" onClick={() => handleDelete(v.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}