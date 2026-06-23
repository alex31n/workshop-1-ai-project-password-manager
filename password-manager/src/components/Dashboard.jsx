import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

export default function Dashboard({ onLock }) {
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(null);
  
  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState("create"); // 'create' or 'edit'
  const [formName, setFormName] = useState("");
  const [formUsername, setFormUsername] = useState("");
  const [formSecret, setFormSecret] = useState("");
  const [formNotes, setFormNotes] = useState("");
  
  // Feedback states
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copiedField, setCopiedField] = useState(null); // 'username' or 'password'
  const [showPassword, setShowPassword] = useState(false);

  // Load entries on mount
  const fetchEntries = async () => {
    try {
      const data = await invoke("read_entries");
      setEntries(data);
    } catch (err) {
      setError("Failed to load entries: " + err.toString());
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  // Auto-clear success messages after 3 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  // Filter entries
  const filteredEntries = entries.filter((e) =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.username.toLowerCase().includes(search.toLowerCase())
  );

  // Generate random password
  const generatePassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=";
    let pass = "";
    for (let i = 0; i < 16; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormSecret(pass);
  };

  // Handle save
  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (formMode === "create") {
        await invoke("create_entry", {
          name: formName,
          username: formUsername,
          secret: formSecret,
          notes: formNotes || null,
        });
        setSuccess("Entry created successfully!");
      } else {
        await invoke("update_entry", {
          id: selectedEntry.id,
          name: formName,
          username: formUsername,
          secret: formSecret,
          notes: formNotes || null,
        });
        setSuccess("Entry updated successfully!");
      }
      
      setIsFormOpen(false);
      setSelectedEntry(null);
      fetchEntries();
    } catch (err) {
      setError(err.toString());
    }
  };

  // Handle delete
  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this credential?")) return;
    setError("");
    setSuccess("");

    try {
      await invoke("delete_entry", { id });
      setSuccess("Entry deleted successfully!");
      setSelectedEntry(null);
      fetchEntries();
    } catch (err) {
      setError(err.toString());
    }
  };

  // Copy to clipboard helper
  const copyToClipboard = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Open creation form
  const openCreateForm = () => {
    setFormMode("create");
    setFormName("");
    setFormUsername("");
    setFormSecret("");
    setFormNotes("");
    setIsFormOpen(true);
  };

  // Open edit form
  const openEditForm = (entry) => {
    setFormMode("edit");
    setFormName(entry.name);
    setFormUsername(entry.username);
    setFormSecret(entry.secret);
    setFormNotes(entry.notes || "");
    setIsFormOpen(true);
  };

  return (
    <div className="dashboard-container">
      {/* Top Header */}
      <header className="dashboard-header">
        <div className="brand">
          <div className="header-logo">
            <svg className="logo-icon-small" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2>SecureVault</h2>
        </div>
        <div className="header-actions">
          <button className="btn-secondary-small" onClick={onLock}>
            Lock Vault
          </button>
        </div>
      </header>

      {/* Main Panel grid */}
      <div className="dashboard-body">
        {/* Left column - Search & list */}
        <aside className="entries-sidebar">
          <div className="sidebar-header">
            <div className="search-bar">
              <svg className="search-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search credentials..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button className="btn-add-new" onClick={openCreateForm}>
              + Add New
            </button>
          </div>

          <div className="entries-list">
            {filteredEntries.length === 0 ? (
              <div className="empty-list-state">No entries found</div>
            ) : (
              filteredEntries.map((e) => (
                <div
                  key={e.id}
                  className={`entry-item ${selectedEntry?.id === e.id ? "active" : ""}`}
                  onClick={() => {
                    setSelectedEntry(e);
                    setIsFormOpen(false);
                    setShowPassword(false);
                  }}
                >
                  <div className="entry-avatar">
                    {e.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="entry-meta">
                    <span className="entry-title">{e.name}</span>
                    <span className="entry-subtitle">{e.username}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Right column - details or form */}
        <main className="content-workspace">
          {error && <div className="alert alert-danger" style={{ marginBottom: "16px" }}>{error}</div>}
          {success && <div className="alert alert-success" style={{ marginBottom: "16px" }}>{success}</div>}

          {isFormOpen ? (
            /* Form view */
            <div className="workspace-panel fade-in">
              <h3>{formMode === "create" ? "Add Credential" : "Edit Credential"}</h3>
              <form onSubmit={handleSave} className="credential-form">
                <div className="form-group">
                  <label className="form-label">Website Name / URL</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. google.com"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Username / Email</label>
                  <input
                    type="text"
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    placeholder="e.g. user@example.com"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="password-input-row">
                    <input
                      type="text"
                      value={formSecret}
                      onChange={(e) => setFormSecret(e.target.value)}
                      placeholder="Password"
                      required
                    />
                    <button type="button" className="btn-action-outline" onClick={generatePassword}>
                      Generate
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes (Optional)</label>
                  <textarea
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="Add extra details..."
                    rows={4}
                  />
                </div>
                <div className="form-buttons">
                  <button type="button" className="btn-secondary" onClick={() => setIsFormOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" style={{ marginTop: 0 }}>
                    Save
                  </button>
                </div>
              </form>
            </div>
          ) : selectedEntry ? (
            /* Details view */
            <div className="workspace-panel fade-in">
              <div className="panel-header">
                <div className="panel-logo">
                  {selectedEntry.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3>{selectedEntry.name}</h3>
                  <p className="subtitle" style={{ marginBottom: 0 }}>Added: {new Date(selectedEntry.created_at).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="details-grid">
                <div className="detail-row">
                  <div className="detail-info">
                    <span className="detail-label">Username</span>
                    <span className="detail-value">{selectedEntry.username}</span>
                  </div>
                  <button
                    className="btn-copy"
                    onClick={() => copyToClipboard(selectedEntry.username, "username")}
                  >
                    {copiedField === "username" ? "Copied!" : "Copy"}
                  </button>
                </div>

                <div className="detail-row">
                  <div className="detail-info">
                    <span className="detail-label">Password</span>
                    <span className="detail-value font-mono">
                      {showPassword ? selectedEntry.secret : "••••••••••••••••"}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      className="btn-copy-secondary"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                    <button
                      className="btn-copy"
                      onClick={() => copyToClipboard(selectedEntry.secret, "password")}
                    >
                      {copiedField === "password" ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>

                {selectedEntry.notes && (
                  <div className="detail-notes-card">
                    <span className="detail-label">Notes</span>
                    <p className="notes-content">{selectedEntry.notes}</p>
                  </div>
                )}
              </div>

              <div className="panel-footer">
                <button className="btn-delete" onClick={() => handleDelete(selectedEntry.id)}>
                  Delete
                </button>
                <button className="btn-primary" style={{ marginTop: 0, width: "auto", padding: "10px 24px" }} onClick={() => openEditForm(selectedEntry)}>
                  Edit
                </button>
              </div>
            </div>
          ) : (
            /* Blank state */
            <div className="blank-workspace-state">
              <svg className="blank-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
              </svg>
              <p>Select a credential item to view details, or add a new one.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
