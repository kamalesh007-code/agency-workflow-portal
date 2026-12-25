import { useEffect, useState } from "react";
import "./styles.css";

const API = "https://agency-workflow-portal.onrender.com/api";
const STATUSES = ["Scripted", "Shot", "Edited", "Posted"];

export default function App() {
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem("agency_auth");
    return saved ? JSON.parse(saved) : null;
  });

  // Login state
  const [loginId, setLoginId] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [error, setError] = useState("");

  // Data
  const [clients, setClients] = useState([]);
  const [team, setTeam] = useState([]);
  const [videos, setVideos] = useState([]);
  const [filterMember, setFilterMember] = useState("all");

  // Owner forms
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberUser, setNewMemberUser] = useState("");
  const [newMemberPass, setNewMemberPass] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("Member");

  const [newClientName, setNewClientName] = useState("");
  const [newClientNiche, setNewClientNiche] = useState("");

  const [clientId, setClientId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");

  const isOwner = auth?.role === "Owner";

  function authHeaders() {
    return {
      "Content-Type": "application/json",
      Authorization: `Token ${auth?.token}`,
    };
  }

  async function loadData(tokenOverride) {
    const token = tokenOverride || auth?.token;
    if (!token) return;
    try {
      const headers = { Authorization: `Token ${token}` };
      const [cRes, tRes, vRes] = await Promise.all([
        fetch(`${API}/clients/`, { headers }),
        fetch(`${API}/team/`, { headers }),
        fetch(`${API}/videos/`, { headers }),
      ]);
      if (cRes.status === 401) {
        handleLogout();
        return;
      }
      const [cData, tData, vData] = await Promise.all([
        cRes.json(),
        tRes.json(),
        vRes.json(),
      ]);
      setClients(cData);
      setTeam(tData);
      setVideos(vData);
      setClientId((prev) => {
        if (prev && cData.some((c) => String(c.id) === String(prev))) return prev;
        return cData.length ? String(cData[0].id) : "";
      });
    } catch (err) {
      setError(`Could not load data: ${err.message}`);
    }
  }

  useEffect(() => {
    if (auth?.token) loadData(auth.token);
  }, [auth?.token]);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    const res = await fetch(`${API}/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: loginId.trim(), password: loginPass }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.detail || "Login failed.");
      return;
    }
    localStorage.setItem("agency_auth", JSON.stringify(data));
    setAuth(data);
    setLoginId("");
    setLoginPass("");
  }

  async function handleLogout() {
    if (auth?.token) {
      await fetch(`${API}/logout/`, { method: "POST", headers: authHeaders() }).catch(() => {});
    }
    localStorage.removeItem("agency_auth");
    setAuth(null);
    setClients([]);
    setTeam([]);
    setVideos([]);
  }

  async function handleAddMember(e) {
    e.preventDefault();
    setError("");
    const res = await fetch(`${API}/team/`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        name: newMemberName.trim(),
        username: newMemberUser.trim(),
        password: newMemberPass,
        role: newMemberRole,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.detail || `Failed to add member (${res.status}).`);
      return;
    }
    setNewMemberName("");
    setNewMemberUser("");
    setNewMemberPass("");
    loadData();
  }

  async function handleRemoveMember(id) {
    setError("");
    const res = await fetch(`${API}/team/${id}/`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    if (!res.ok) {
      setError(`Failed to remove member (${res.status}).`);
      return;
    }
    if (String(assignedTo) === String(id)) setAssignedTo("");
    if (String(filterMember) === String(id)) setFilterMember("all");
    loadData();
  }

  async function handleAddClient(e) {
    e.preventDefault();
    setError("");
    const res = await fetch(`${API}/clients/`, {
      method: "POST",
      headers: authHeaders(),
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

  async function handleDeleteClient(id, name) {
    if (!window.confirm(`Delete "${name}" and all its videos?`)) return;
    setError("");
    const res = await fetch(`${API}/clients/${id}/`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    if (!res.ok) {
      setError(`Failed to delete client (${res.status}).`);
      return;
    }
    if (String(clientId) === String(id)) {
      setClientId("");
    }
    loadData();
  }

  async function handleAddVideo(e) {
    e.preventDefault();
    setError("");
    const res = await fetch(`${API}/videos/`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        client: Number(clientId),
        title: title.trim(),
        status: "Scripted",
        due_date: dueDate || null,
        assigned_to: assignedTo ? Number(assignedTo) : null,
        updated_by: auth.name,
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
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    loadData();
  }

  async function handleAssign(id, memberId) {
    await fetch(`${API}/videos/${id}/`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({ assigned_to: memberId ? Number(memberId) : null }),
    });
    loadData();
  }

  async function handleDelete(id) {
    await fetch(`${API}/videos/${id}/`, { method: "DELETE", headers: authHeaders() });
    loadData();
  }

  // Login screen
  if (!auth) {
    return (
      <div className="wrap" style={{ maxWidth: 420, marginTop: 80 }}>
        <h1 style={{ marginBottom: 8 }}>Agency Video Workflow Portal</h1>
        <p style={{ color: "#94a3b8", marginBottom: 20, fontSize: 14 }}>
          Sign in with your User ID and password.
        </p>
        {error && <p style={{ color: "#f87171", marginBottom: 12, fontSize: 14 }}>{error}</p>}
        <form className="form-row" style={{ flexDirection: "column" }} onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="User ID"
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={loginPass}
            onChange={(e) => setLoginPass(e.target.value)}
            required
          />
          <button type="submit">Sign In</button>
        </form>
      </div>
    );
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
            {auth.name} ({auth.role}) • {visibleVideos.length} Deliverables
          </span>
        </div>
        <button className="danger" onClick={handleLogout}>Log Out</button>
      </div>

      {error && <p style={{ color: "#f87171", marginBottom: 12, fontSize: 14 }}>{error}</p>}

      <div className="stats">
        {STATUSES.map((s) => (
          <div className="card" key={s}>
            <span>{s}</span>
            <strong>{visibleVideos.filter((v) => v.status === s).length}</strong>
          </div>
        ))}
      </div>

      {isOwner && (
        <>
          <form className="form-row" onSubmit={handleAddMember}>
            <input
              type="text"
              placeholder="Name"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="User ID"
              value={newMemberUser}
              onChange={(e) => setNewMemberUser(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={newMemberPass}
              onChange={(e) => setNewMemberPass(e.target.value)}
              required
            />
            <select value={newMemberRole} onChange={(e) => setNewMemberRole(e.target.value)}>
              <option value="Member">Member</option>
              <option value="Owner">Owner</option>
            </select>
            <button type="submit">+ Add Member</button>
          </form>

          {team.length > 0 && (
            <div className="table-wrap" style={{ marginBottom: 18 }}>
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>User ID</th>
                    <th>Role</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {team.map((m) => (
                    <tr key={m.id}>
                      <td>{m.name}</td>
                      <td>{m.username}</td>
                      <td>{m.role}</td>
                      <td>
                        <button className="danger" onClick={() => handleRemoveMember(m.id)}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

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
              placeholder="Niche"
              value={newClientNiche}
              onChange={(e) => setNewClientNiche(e.target.value)}
            />
            <button type="submit">+ Add Client</button>
          </form>

          {clients.length > 0 && (
            <div className="table-wrap" style={{ marginBottom: 18 }}>
              <table>
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Niche</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c) => (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{c.niche}</td>
                      <td>
                        <button
                          className="danger"
                          onClick={() => handleDeleteClient(c.id, c.name)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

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
                  {m.name}
                </option>
              ))}
            </select>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            <button type="submit">+ Add Video</button>
          </form>
        </>
      )}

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
              {isOwner && <th>Action</th>}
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
                  {isOwner ? (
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
                  ) : (
                    v.assigned_name || "Unassigned"
                  )}
                </td>
                <td>{v.due_date || "TBD"}</td>
                <td>
                  <select value={v.status} onChange={(e) => handleStatus(v.id, e.target.value)}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td style={{ color: "#94a3b8", fontSize: 13 }}>{v.updated_by || "—"}</td>
                {isOwner && (
                  <td>
                    <button className="danger" onClick={() => handleDelete(v.id)}>
                      Delete
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}