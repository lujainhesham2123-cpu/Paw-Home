import { useEffect, useState } from "react";

const API_BASE = "http://localhost:3000/api";

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [currentUserId, setCurrentUserId] = useState("");
  const [activeTab, setActiveTab] = useState("browse");

  const [filters, setFilters] = useState({
    name: "",
    type: "",
    maxAge: "",
    gender: "",
    city: "",
  });

  const [petForm, setPetForm] = useState({
    name: "",
    type: "cat",
    breed: "",
    age: "",
    gender: "male",
    city: "",
    description: "",
    photoUrl: "",
  });

  const [editingPetId, setEditingPetId] = useState(null);
  const [editPetForm, setEditPetForm] = useState({
    name: "",
    type: "cat",
    breed: "",
    age: "",
    gender: "male",
    city: "",
    description: "",
    photoUrl: "",
  });

  const [availablePets, setAvailablePets] = useState([]);
  const [myPets, setMyPets] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [requestMessages, setRequestMessages] = useState({});

  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const fetchAvailablePets = async (activeFilters = filters) => {
    try {
      const params = new URLSearchParams();
      if (activeFilters.name.trim()) params.set("name", activeFilters.name.trim());
      if (activeFilters.type) params.set("type", activeFilters.type);
      if (activeFilters.maxAge !== "") params.set("maxAge", String(activeFilters.maxAge));
      if (activeFilters.gender) params.set("gender", activeFilters.gender);
      if (activeFilters.city.trim()) params.set("city", activeFilters.city.trim());

      const queryString = params.toString();
      const url = queryString ? `${API_BASE}/pets?${queryString}` : `${API_BASE}/pets`;

      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) setAvailablePets(data);
    } catch {
      // Backend may not be running
    }
  };

  const fetchUserData = async (userId) => {
    if (!userId.trim()) {
      setMyPets([]);
      setMyRequests([]);
      setIncomingRequests([]);
      return;
    }

    const encodedId = encodeURIComponent(userId.trim());
    try {
      const [petsRes, reqsRes, incomingRes] = await Promise.all([
        fetch(`${API_BASE}/pets/mine?owner=${encodedId}`),
        fetch(`${API_BASE}/requests/mine?adopterId=${encodedId}`),
        fetch(`${API_BASE}/requests/incoming?ownerId=${encodedId}`),
      ]);
      if (petsRes.ok) setMyPets(await petsRes.json());
      if (reqsRes.ok) setMyRequests(await reqsRes.json());
      if (incomingRes.ok) setIncomingRequests(await incomingRes.json());
    } catch {
      setError("Could not reach backend server on port 3000.");
    }
  };

  useEffect(() => {
    fetchAvailablePets(filters);
  }, [filters]);

  useEffect(() => {
    fetchUserData(currentUserId);
  }, [currentUserId]);

  const handleResetFilters = () => {
    setFilters({
      name: "",
      type: "",
      maxAge: "",
      gender: "",
      city: "",
    });
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setFeedback("");
    setError("");

    const endpoint = authMode === "register" ? "register" : "login";
    const payload =
      authMode === "register"
        ? { name: authForm.name, email: authForm.email, password: authForm.password }
        : { email: authForm.email, password: authForm.password };

    try {
      const res = await fetch(`${API_BASE}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Authentication failed.");
      } else {
        setCurrentUser(data.user);
        setCurrentUserId(data.user._id || data.user.id || "");
        if (data.token) {
          localStorage.setItem("pawhome_token", data.token);
        }
        setAuthForm({ name: "", email: "", password: "" });
        setFeedback(
          authMode === "register"
            ? `Welcome to PawHome, ${data.user.name}!`
            : `Welcome back, ${data.user.name}!`
        );
      }
    } catch {
      setError("Could not reach backend server on port 3000.");
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentUserId("");
    setEditingPetId(null);
    localStorage.removeItem("pawhome_token");
    setFeedback("You have been logged out.");
    setError("");
  };

  const handlePostPet = async (e) => {
    e.preventDefault();
    setFeedback("");
    setError("");

    if (!currentUserId.trim()) {
      setError("Please log in or enter your User ID at the top first.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/pets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...petForm,
          age: Number(petForm.age),
          owner: currentUserId.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to post pet.");
      } else {
        setFeedback(`${data.name} has been posted for adoption!`);
        setPetForm({
          name: "",
          type: "cat",
          breed: "",
          age: "",
          gender: "male",
          city: "",
          description: "",
          photoUrl: "",
        });
        await fetchAvailablePets(filters);
        await fetchUserData(currentUserId);
        setActiveTab("browse");
      }
    } catch {
      setError("Could not reach backend server on port 3000.");
    }
  };

  const startEditingPet = (pet) => {
    setFeedback("");
    setError("");
    setEditingPetId(pet._id);
    setEditPetForm({
      name: pet.name || "",
      type: pet.type || "cat",
      breed: pet.breed || "",
      age: pet.age ?? "",
      gender: pet.gender || "male",
      city: pet.city || "",
      description: pet.description || "",
      photoUrl: pet.photoUrl || "",
    });
  };

  const handleUpdatePet = async (e, petId) => {
    e.preventDefault();
    setFeedback("");
    setError("");

    if (!currentUserId.trim()) {
      setError("Please log in or enter your User ID first.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/pets/${petId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editPetForm,
          age: Number(editPetForm.age),
          owner: currentUserId.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to update pet post.");
      } else {
        setFeedback(`${data.name} has been updated!`);
        setEditingPetId(null);
        await fetchAvailablePets(filters);
        await fetchUserData(currentUserId);
      }
    } catch {
      setError("Could not reach backend server on port 3000.");
    }
  };

  const handleDeletePet = async (pet) => {
    setFeedback("");
    setError("");

    if (!currentUserId.trim()) {
      setError("Please log in or enter your User ID first.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/pets/${pet._id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner: currentUserId.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to delete pet post.");
      } else {
        setFeedback(`${pet.name} has been deleted.`);
        if (editingPetId === pet._id) setEditingPetId(null);
        setMyPets((prev) => prev.filter((item) => item._id !== pet._id));
        setAvailablePets((prev) => prev.filter((item) => item._id !== pet._id));
      }
    } catch {
      setError("Could not reach backend server on port 3000.");
    }
  };

  const handleSendRequest = async (pet) => {
    setFeedback("");
    setError("");

    if (!currentUserId.trim()) {
      setError("Please log in or enter your User ID at the top before sending a request.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          petId: pet._id,
          adopterId: currentUserId.trim(),
          ownerId: pet.owner,
          message: requestMessages[pet._id] || "",
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Could not send adoption request.");
      } else {
        setFeedback(`Adoption request sent for ${pet.name}!`);
        setRequestMessages((prev) => ({ ...prev, [pet._id]: "" }));
        await fetchUserData(currentUserId);
      }
    } catch {
      setError("Could not reach backend server on port 3000.");
    }
  };

  const handleCancelRequest = async (requestId) => {
    setFeedback("");
    setError("");

    try {
      const res = await fetch(`${API_BASE}/requests/${requestId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adopterId: currentUserId.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Could not cancel adoption request.");
      } else {
        setFeedback("Adoption request cancelled and removed.");
        setMyRequests((prev) => prev.filter((r) => r._id !== requestId));
      }
    } catch {
      setError("Could not reach backend server on port 3000.");
    }
  };

  const handleRequestStatusChange = async (requestId, status) => {
    setFeedback("");
    setError("");

    if (!currentUserId.trim()) {
      setError("Please log in or enter your User ID first.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/requests/${requestId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerId: currentUserId.trim(),
          status,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || `Failed to mark request as ${status}.`);
      } else {
        setFeedback(
          status === "accepted"
            ? "Request accepted! The pet is now marked as adopted and other pending requests were rejected."
            : "Request rejected."
        );
        await Promise.all([
          fetchAvailablePets(filters),
          fetchUserData(currentUserId),
        ]);
      }
    } catch {
      setError("Could not reach backend server on port 3000.");
    }
  };

  return (
    <div style={{ maxWidth: 840, margin: "2rem auto", padding: "0 1rem", fontFamily: "sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
        <div>
          <h1 id="project-name" style={{ marginBottom: "0.25rem" }}>PawHome</h1>
          <p style={{ marginTop: 0 }}>Connect pets with loving homes across Egypt.</p>
        </div>
        {currentUser ? (
          <div style={{ textAlign: "right" }}>
            <div data-testid="header-user-name">
              <strong>Signed in as: {currentUser.name}</strong>
            </div>
            <div style={{ fontSize: "0.85rem", color: "#555" }}>{currentUser.email}</div>
            <button type="button" onClick={handleLogout} style={{ marginTop: "0.35rem" }}>
              Log out
            </button>
          </div>
        ) : (
          <div>
            <span>Not logged in</span>
          </div>
        )}
      </header>

      <div style={{ margin: "1rem 0", padding: "0.75rem", background: "#f5f5f5", borderRadius: 6 }}>
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.75rem" }}>
          <button type="button" onClick={() => setAuthMode("login")}>
            Login
          </button>
          <button type="button" onClick={() => setAuthMode("register")}>
            Register
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} style={{ display: "grid", gap: "0.5rem", maxWidth: 420, marginBottom: "0.75rem" }}>
          {authMode === "register" && (
            <input
              type="text"
              placeholder="Full Name"
              value={authForm.name}
              onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            required
          />
          <button type="submit">{authMode === "register" ? "Create Account" : "Log In"}</button>
        </form>

        <label>
          <strong>Active User ID (ObjectId): </strong>
          <input
            type="text"
            value={currentUserId}
            onChange={(e) => setCurrentUserId(e.target.value)}
            placeholder="Auto-filled on login or paste a 24-character ObjectId"
            style={{ width: "320px", padding: "0.4rem", marginLeft: "0.5rem" }}
          />
        </label>
      </div>

      <nav style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
        <button type="button" onClick={() => setActiveTab("browse")}>Browse Pets</button>
        <button type="button" onClick={() => setActiveTab("post")}>Post a Pet</button>
        <button type="button" onClick={() => setActiveTab("myPets")}>My Pets</button>
        <button type="button" onClick={() => setActiveTab("myRequests")}>My Requests</button>
        <button type="button" onClick={() => setActiveTab("incomingRequests")}>
          Incoming Requests ({incomingRequests.filter((r) => r.status === "pending").length})
        </button>
      </nav>

      {feedback && <p style={{ color: "green" }}>{feedback}</p>}
      {error && <p style={{ color: "crimson" }}>{error}</p>}

      <hr />

      {activeTab === "browse" && (
        <div>
          <h2>Available Pets for Adoption</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "0.5rem",
              padding: "0.75rem",
              background: "#fafafa",
              border: "1px solid #ddd",
              borderRadius: 6,
              marginBottom: "1rem",
            }}
          >
            <input
              type="text"
              placeholder="Search by name..."
              value={filters.name}
              onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
            />
            <select
              value={filters.type}
              onChange={(e) => setFilters((prev) => ({ ...prev, type: e.target.value }))}
            >
              <option value="">All Types</option>
              <option value="cat">Cat</option>
              <option value="dog">Dog</option>
              <option value="bird">Bird</option>
              <option value="rabbit">Rabbit</option>
              <option value="other">Other</option>
            </select>
            <input
              type="number"
              min="0"
              placeholder="Max age (months)"
              value={filters.maxAge}
              onChange={(e) => setFilters((prev) => ({ ...prev, maxAge: e.target.value }))}
            />
            <select
              value={filters.gender}
              onChange={(e) => setFilters((prev) => ({ ...prev, gender: e.target.value }))}
            >
              <option value="">All Genders</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            <input
              type="text"
              placeholder="Filter by city..."
              value={filters.city}
              onChange={(e) => setFilters((prev) => ({ ...prev, city: e.target.value }))}
            />
            <button type="button" onClick={handleResetFilters}>
              Reset Filters
            </button>
          </div>

          {availablePets.length === 0 ? (
            <p>No matching available pets found.</p>
          ) : (
            <div style={{ display: "grid", gap: "1rem" }}>
              {availablePets.map((pet) => {
                const isOwnPet = currentUserId.trim() && pet.owner === currentUserId.trim();
                return (
                  <div key={pet._id} style={{ border: "1px solid #ccc", borderRadius: 6, padding: "1rem" }}>
                    {pet.photoUrl && (
                      <img
                        src={pet.photoUrl}
                        alt={pet.name}
                        style={{ maxWidth: 200, borderRadius: 6, display: "block", marginBottom: "0.5rem" }}
                      />
                    )}
                    <h3>{pet.name} ({pet.type})</h3>
                    <p>
                      <strong>Breed:</strong> {pet.breed || "N/A"} · <strong>Age:</strong> {pet.age} months ·{" "}
                      <strong>Gender:</strong> {pet.gender} · <strong>City:</strong> {pet.city}
                    </p>
                    <p>{pet.description}</p>

                    {!isOwnPet && (
                      <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                        <input
                          type="text"
                          placeholder="Short message about your home..."
                          value={requestMessages[pet._id] || ""}
                          onChange={(e) =>
                            setRequestMessages((prev) => ({ ...prev, [pet._id]: e.target.value }))
                          }
                          style={{ flex: 1, padding: "0.4rem" }}
                        />
                        <button type="button" onClick={() => handleSendRequest(pet)}>
                          Request to adopt
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "post" && (
        <div>
          <h2>Post a Pet for Adoption</h2>
          <form onSubmit={handlePostPet} style={{ display: "grid", gap: "0.75rem", maxWidth: 500 }}>
            <input
              type="text"
              placeholder="Pet Name"
              value={petForm.name}
              onChange={(e) => setPetForm({ ...petForm, name: e.target.value })}
              required
            />
            <select
              value={petForm.type}
              onChange={(e) => setPetForm({ ...petForm, type: e.target.value })}
            >
              <option value="cat">Cat</option>
              <option value="dog">Dog</option>
              <option value="bird">Bird</option>
              <option value="rabbit">Rabbit</option>
              <option value="other">Other</option>
            </select>
            <input
              type="text"
              placeholder="Breed (optional)"
              value={petForm.breed}
              onChange={(e) => setPetForm({ ...petForm, breed: e.target.value })}
            />
            <input
              type="number"
              min="0"
              placeholder="Age (in months)"
              value={petForm.age}
              onChange={(e) => setPetForm({ ...petForm, age: e.target.value })}
              required
            />
            <select
              value={petForm.gender}
              onChange={(e) => setPetForm({ ...petForm, gender: e.target.value })}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            <input
              type="text"
              placeholder="City (e.g. New Cairo)"
              value={petForm.city}
              onChange={(e) => setPetForm({ ...petForm, city: e.target.value })}
              required
            />
            <textarea
              rows={3}
              placeholder="Description"
              value={petForm.description}
              onChange={(e) => setPetForm({ ...petForm, description: e.target.value })}
              required
            />
            <input
              type="url"
              placeholder="Photo URL (optional)"
              value={petForm.photoUrl}
              onChange={(e) => setPetForm({ ...petForm, photoUrl: e.target.value })}
            />
            <button type="submit">Post Pet</button>
          </form>
        </div>
      )}

      {activeTab === "myPets" && (
        <div>
          <h2>My Pets</h2>
          {!currentUserId.trim() ? (
            <p>Log in or enter your User ID above to see your posted pets.</p>
          ) : myPets.length === 0 ? (
            <p>You have not posted any pets yet.</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
              {myPets.map((pet) => (
                <li key={pet._id} style={{ border: "1px solid #ccc", borderRadius: 6, padding: "0.75rem" }}>
                  {editingPetId === pet._id ? (
                    <form onSubmit={(e) => handleUpdatePet(e, pet._id)} style={{ display: "grid", gap: "0.5rem" }}>
                      <strong>Editing {pet.name}</strong>
                      <input
                        type="text"
                        placeholder="Pet Name"
                        value={editPetForm.name}
                        onChange={(e) => setEditPetForm({ ...editPetForm, name: e.target.value })}
                        required
                      />
                      <select
                        value={editPetForm.type}
                        onChange={(e) => setEditPetForm({ ...editPetForm, type: e.target.value })}
                      >
                        <option value="cat">Cat</option>
                        <option value="dog">Dog</option>
                        <option value="bird">Bird</option>
                        <option value="rabbit">Rabbit</option>
                        <option value="other">Other</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Breed (optional)"
                        value={editPetForm.breed}
                        onChange={(e) => setEditPetForm({ ...editPetForm, breed: e.target.value })}
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Age (in months)"
                        value={editPetForm.age}
                        onChange={(e) => setEditPetForm({ ...editPetForm, age: e.target.value })}
                        required
                      />
                      <select
                        value={editPetForm.gender}
                        onChange={(e) => setEditPetForm({ ...editPetForm, gender: e.target.value })}
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      <input
                        type="text"
                        placeholder="City"
                        value={editPetForm.city}
                        onChange={(e) => setEditPetForm({ ...editPetForm, city: e.target.value })}
                        required
                      />
                      <textarea
                        rows={2}
                        placeholder="Description"
                        value={editPetForm.description}
                        onChange={(e) => setEditPetForm({ ...editPetForm, description: e.target.value })}
                        required
                      />
                      <input
                        type="url"
                        placeholder="Photo URL (optional)"
                        value={editPetForm.photoUrl}
                        onChange={(e) => setEditPetForm({ ...editPetForm, photoUrl: e.target.value })}
                      />
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button type="submit">Save Changes</button>
                        <button type="button" onClick={() => setEditingPetId(null)}>Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
                      <div>
                        <strong>{pet.name}</strong> ({pet.type}) — {pet.city} · {pet.age} months ·{" "}
                        <em>{pet.status}</em>
                        <div style={{ fontSize: "0.9rem", color: "#555" }}>{pet.description}</div>
                      </div>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button type="button" onClick={() => startEditingPet(pet)}>Edit</button>
                        <button type="button" onClick={() => handleDeletePet(pet)}>Delete</button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === "myRequests" && (
        <div>
          <h2>My Requests</h2>
          {!currentUserId.trim() ? (
            <p>Log in or enter your User ID above to view your adoption requests.</p>
          ) : myRequests.length === 0 ? (
            <p>No adoption requests found.</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
              {myRequests.map((reqItem) => (
                <li
                  key={reqItem._id}
                  style={{
                    border: "1px solid #ccc",
                    borderRadius: 6,
                    padding: "0.75rem 1rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div>
                      <strong>Pet:</strong>{" "}
                      {reqItem.pet && typeof reqItem.pet === "object"
                        ? `${reqItem.pet.name} (${reqItem.pet.type})`
                        : reqItem.pet}
                    </div>
                    <div>
                      <strong>Status:</strong> {reqItem.status}
                    </div>
                    {reqItem.message && (
                      <div>
                        <strong>Message:</strong> {reqItem.message}
                      </div>
                    )}
                  </div>
                  {reqItem.status === "pending" && (
                    <button type="button" onClick={() => handleCancelRequest(reqItem._id)}>
                      Cancel Request
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === "incomingRequests" && (
        <div>
          <h2>Incoming Requests</h2>
          {!currentUserId.trim() ? (
            <p>Log in or enter your User ID above to review incoming requests for your pets.</p>
          ) : incomingRequests.length === 0 ? (
            <p>No incoming adoption requests yet.</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
              {incomingRequests.map((reqItem) => {
                const petLabel =
                  reqItem.pet && typeof reqItem.pet === "object"
                    ? `${reqItem.pet.name} (${reqItem.pet.type}) — Pet Status: ${reqItem.pet.status}`
                    : reqItem.pet;
                const adopterLabel =
                  reqItem.adopter && typeof reqItem.adopter === "object"
                    ? `${reqItem.adopter.name} (${reqItem.adopter.email})`
                    : reqItem.adopter;

                return (
                  <li
                    key={reqItem._id}
                    style={{
                      border: "1px solid #ccc",
                      borderRadius: 6,
                      padding: "0.75rem 1rem",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "1rem",
                    }}
                  >
                    <div>
                      <div>
                        <strong>Pet:</strong> {petLabel}
                      </div>
                      <div>
                        <strong>Adopter:</strong> {adopterLabel}
                      </div>
                      <div>
                        <strong>Status:</strong> {reqItem.status}
                      </div>
                      {reqItem.message && (
                        <div>
                          <strong>Message:</strong> {reqItem.message}
                        </div>
                      )}
                    </div>
                    {reqItem.status === "pending" && (
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button
                          type="button"
                          onClick={() => handleRequestStatusChange(reqItem._id, "accepted")}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestStatusChange(reqItem._id, "rejected")}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}