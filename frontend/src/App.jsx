import MindMap from "./mindmap.jsx";
import React, { useState } from "react";
import "./App.css";

function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [search, setSearch] = useState("");
  const [editorTitle, setEditorTitle] = useState("");

  
const [maps, setMaps] = useState(() => {
  const savedMaps = localStorage.getItem("mindspaceMaps");

  return savedMaps
    ? JSON.parse(savedMaps)
    : [
        {
          id: 1,
          title: "Cyber Security",
          category: "Education",
          date: "Today"
        },
        {
          id: 2,
          title: "Artificial Intelligence",
          category: "Technology",
          date: "Yesterday"
        },
        {
          id: 3,
          title: "Data Science",
          category: "Learning",
          date: "Last week"
        },
        {
          id: 4,
          title: "Web Development",
          category: "Programming",
          date: "Last week"
        }
      ];
});


  // Register function
  const handleRegister = (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    if (password.length < 6) {
      alert("Password must contain at least 6 characters.");
      return;
    }

    const account = { name, email, password };

    localStorage.setItem("mindmapUser", JSON.stringify(account));

    alert("Registration successful! Please login.");

    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setPage("login");
  };

  // Login function
  const handleLogin = (e) => {
    e.preventDefault();

    const savedUser = JSON.parse(
      localStorage.getItem("mindmapUser") || "null"
    );

    if (
      savedUser &&
      savedUser.email === email &&
      savedUser.password === password
    ) {
      setUser(savedUser);
      setPage("dashboard");
      setEmail("");
      setPassword("");
    } else {
      alert("Invalid email or password. Please register first.");
    }
  };

  const createMap = () => {
  const title = prompt("Enter your mind map title:");

  if (title && title.trim()) {
    setEditorTitle(title.trim());
    setPage("editor");
  }
};
  const handleSaveMap = (title, nodes) => {
  const newMap = {
    id: Date.now(),
    title: title,
    category: "Personal",
    date: "Just now",
    nodes: nodes
  };

  setMaps((previous) => {
    const updatedMaps = [...previous, newMap];

    localStorage.setItem(
      "mindspaceMaps",
      JSON.stringify(updatedMaps)
    );

    return updatedMaps;
  });

  setPage("dashboard");
};

  // Logout function
  const handleLogout = () => {
    setUser(null);
    setPage("login");
  };

  // Filter mind maps
  const filteredMaps = maps.filter((map) =>
    map.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="app">

      {/* LOGIN PAGE */}
      {page === "login" && (
        <div className="auth-container">
          <div className="auth-card">

            <div className="logo">✦ MindSpace</div>

            <h1>Welcome Back!</h1>
            <p className="subtitle">
              Login to continue your creative journey.
            </p>

            <form onSubmit={handleLogin}>

              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button type="submit" className="primary-btn">
                Login
              </button>

            </form>

            <p className="switch-text">
              Don't have an account?
              <span onClick={() => setPage("register")}>
                {" "}Register
              </span>
            </p>

          </div>
        </div>
      )}

      {/* REGISTER PAGE */}
      {page === "register" && (
        <div className="auth-container">
          <div className="auth-card">

            <div className="logo">✦ MindSpace</div>

            <h1>Create Account</h1>
            <p className="subtitle">
              Start organizing your ideas visually.
            </p>

            <form onSubmit={handleRegister}>

              <label>Full Name</label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>Password</label>
              <input
                type="password"
                placeholder="Create password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <label>Confirm Password</label>
              <input
                type="password"
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <button type="submit" className="primary-btn">
                Create Account
              </button>

            </form>

            <p className="switch-text">
              Already have an account?
              <span onClick={() => setPage("login")}>
                {" "}Login
              </span>
            </p>

          </div>
        </div>
      )}
            
  
      {/* MIND MAP EDITOR PAGE */}
     {page === "editor" && user && (
     <MindMap
      title={editorTitle}
       onBack={() => setPage("dashboard")}
      onSave={handleSaveMap}
       />
     )}

     
      {/* DASHBOARD PAGE */}
      {page === "dashboard" && user && (
        <div className="dashboard">

          <aside className="sidebar">

            <div className="logo">✦ MindSpace</div>

            <nav>
              <p className="nav-heading">MENU</p>

              <div className="nav-item active">
                ◈ Dashboard
              </div>

              <div className="nav-item">
                ◉ My Mind Maps
              </div>

              <div className="nav-item">
                ☆ Favorites
              </div>

              <div className="nav-item">
                ⚙ Settings
              </div>
            </nav>

            <button className="logout-btn" onClick={handleLogout}>
              ↪ Logout
            </button>

          </aside>

          <main className="main-content">

            <header className="topbar">
              <div>
                <h2>Dashboard</h2>
                <p>Organize your thoughts. Explore your creativity.</p>
              </div>

              <div className="profile">
                <div className="avatar">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span>{user.name}</span>
              </div>
            </header>

            <section className="welcome-section">
              <div>
                <h1>Hello, {user.name}! 👋</h1>
                <p>
                  Turn your ideas into beautiful mind maps.
                  Start thinking visually today!
                </p>
              </div>

              <button className="create-btn" onClick={createMap}>
                + Create New Mind Map
              </button>
            </section>

            <section className="stats">

              <div className="stat-card">
                <span>📚</span>
                <h2>{maps.length}</h2>
                <p>Total Mind Maps</p>
              </div>

              <div className="stat-card">
                <span>💡</span>
                <h2>Ideas</h2>
                <p>Think creatively</p>
              </div>

              <div className="stat-card">
                <span>🚀</span>
                <h2>Explore</h2>
                <p>Learn something new</p>
              </div>

            </section>

            <section className="maps-section">

              <div className="section-header">
                <div>
                  <h2>My Mind Maps</h2>
                  <p>Your recently created mind maps</p>
                </div>

                <input
                  className="search-box"
                  type="text"
                  placeholder="Search mind maps..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="map-grid">

                {filteredMaps.map((map) => (
                  <div className="map-card" key={map.id}>

                    <div className="map-icon">🧠</div>

                    <h3>{map.title}</h3>

                    <p>{map.category}</p>

                    <div className="map-footer">
                      <span>{map.date}</span>
                      <span>→</span>
                    </div>

                  </div>
                ))}

                {filteredMaps.length === 0 && (
                  <p>No mind maps found.</p>
                )}

              </div>

            </section>

            <section className="idea-section">
              <h2>Why Mind Mapping?</h2>
              <p>
                Mind mapping helps you connect ideas, improve memory,
                organize information and understand complex topics
                in a simple visual way.
              </p>
            </section>

          </main>
        </div>
      )}

    </div>
  );
}

export default App;
