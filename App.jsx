import { useEffect, useState } from 'react'
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  Link,
  useNavigate,
} from 'react-router-dom'
import './App.css'

const USERS_KEY = 'auth-demo-users'
const SESSION_KEY = 'auth-demo-session'

const initialUsers = [
  {
    id: 1,
    fullName: 'Avery Chen',
    email: 'avery@example.com',
    password: 'Password123',
  },
]

function getStoredUsers() {
  const stored = localStorage.getItem(USERS_KEY)
  if (stored) {
    try {
      return JSON.parse(stored)
    } catch {
      return initialUsers
    }
  }
  return initialUsers
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function App() {
  const [users, setUsers] = useState(() => getStoredUsers())
  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem(SESSION_KEY)
    return saved ? JSON.parse(saved) : null
  })

  useEffect(() => {
    saveUsers(users)
  }, [users])

  useEffect(() => {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  }, [session])

  const login = (email, password) => {
    const found = users.find(
      (user) => user.email.toLowerCase() === email.toLowerCase() && user.password === password,
    )
    if (!found) {
      return { success: false, message: 'Invalid email or password.' }
    }

    setSession({
      userId: found.id,
      email: found.email,
      fullName: found.fullName,
    })
    return { success: true }
  }

  const signup = ({ fullName, email, password }) => {
    const exists = users.some(
      (user) => user.email.toLowerCase() === email.toLowerCase(),
    )
    if (exists) {
      return { success: false, message: 'An account already exists for that email.' }
    }

    const newUser = {
      id: Date.now(),
      fullName,
      email,
      password,
    }

    setUsers((prev) => [...prev, newUser])
    setSession({
      userId: newUser.id,
      email: newUser.email,
      fullName: newUser.fullName,
    })
    return { success: true }
  }

  const logout = () => setSession(null)

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            session ? <Navigate to="/home" replace /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="/login"
          element={<AuthPage mode="login" login={login} />}
        />
        <Route
          path="/signup"
          element={<AuthPage mode="signup" signup={signup} />}
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage users={users} />} />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage users={users} setUsers={setUsers} />} />
        <Route element={<ProtectedLayout session={session} logout={logout} />}>
          <Route path="/home" element={<HomePage session={session} />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage session={session} />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

function ProtectedLayout({ session, logout }) {
  const navigate = useNavigate()

  if (!session) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div>
          <p className="eyebrow">Workspace</p>
          <h2>Secure Portal</h2>
        </div>
        <nav>
          <Link to="/home">Home</Link>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/profile">Profile</Link>
          <Link to="/settings">Settings</Link>
        </nav>
        <button
          className="logout-btn"
          onClick={() => {
            logout()
            navigate('/login')
          }}
        >
          Logout
        </button>
      </header>
      <main className="content-area">
        <Outlet />
      </main>
    </div>
  )
}

function AuthPage({ mode, login, signup }) {
  const navigate = useNavigate()
  const [form, setForm] = useState(
    mode === 'login'
      ? { email: '', password: '' }
      : { fullName: '', email: '', password: '', confirmPassword: '' },
  )
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (mode === 'login') {
      const result = login(form.email, form.password)
      if (!result.success) {
        setError(result.message)
        return
      }
      navigate('/home')
      return
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    const result = signup({
      fullName: form.fullName,
      email: form.email,
      password: form.password,
    })
    if (!result.success) {
      setError(result.message)
      return
    }
    navigate('/home')
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="auth-subtitle">
          {mode === 'login'
            ? 'Sign in to continue'
            : 'Join the platform in a few steps'}
        </p>
        {mode === 'signup' && (
          <input
            type="text"
            name="fullName"
            placeholder="Full name"
            value={form.fullName}
            onChange={handleChange}
          />
        )}
        <input
          type="email"
          name="email"
          placeholder="Email address"
          value={form.email}
          onChange={handleChange}
        />
        <input
          type="password"
          name="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
        />
        {mode === 'signup' && (
          <input
            type="password"
            name="confirmPassword"
            placeholder="Confirm password"
            value={form.confirmPassword}
            onChange={handleChange}
          />
        )}
        {error && <p className="error-text">{error}</p>}
        <button type="submit">{mode === 'login' ? 'Login' : 'Sign up'}</button>
        <div className="auth-links">
          {mode === 'login' ? (
            <>
              <Link to="/forgot-password">Forgot password?</Link>
              <Link to="/signup">Create account</Link>
            </>
          ) : (
            <Link to="/login">Already have an account?</Link>
          )}
        </div>
      </form>
    </div>
  )
}

function ForgotPasswordPage({ users }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const found = users.some((user) => user.email.toLowerCase() === email.toLowerCase())

    if (!found) {
      setMessage('No account found for this email.')
      return
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    localStorage.setItem('reset-otp', otp)
    localStorage.setItem('reset-email', email)
    setMessage(`OTP sent to ${email}. For demo, use ${otp}`)
    navigate('/verify-otp')
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Forgot password</h1>
        <p className="auth-subtitle">We'll send you a one-time code</p>
        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {message && <p className="info-text">{message}</p>}
        <button type="submit">Send OTP</button>
        <div className="auth-links">
          <Link to="/login">Back to login</Link>
        </div>
      </form>
    </div>
  )
}

function VerifyOtpPage() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const expected = localStorage.getItem('reset-otp')
    if (code === expected) {
      navigate('/reset-password')
      return
    }
    setError('Invalid OTP. Please try again.')
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Verify OTP</h1>
        <p className="auth-subtitle">Enter the code sent to your email</p>
        <input
          type="text"
          inputMode="numeric"
          placeholder="6-digit OTP"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        {error && <p className="error-text">{error}</p>}
        <button type="submit">Verify</button>
        <div className="auth-links">
          <Link to="/forgot-password">Resend OTP</Link>
          <Link to="/login">Back to login</Link>
        </div>
      </form>
    </div>
  )
}

function ResetPasswordPage({ users, setUsers }) {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.')
      return
    }
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    const email = localStorage.getItem('reset-email')
    if (!email) {
      navigate('/forgot-password')
      return
    }

    setUsers((prev) =>
      prev.map((user) =>
        user.email.toLowerCase() === email.toLowerCase()
          ? { ...user, password }
          : user,
      ),
    )

    localStorage.removeItem('reset-otp')
    localStorage.removeItem('reset-email')
    setMessage('Password updated successfully.')
    navigate('/login')
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Set new password</h1>
        <p className="auth-subtitle">Choose a new password</p>
        <input
          type="password"
          placeholder="New password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <input
          type="password"
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        {message && <p className="info-text">{message}</p>}
        <button type="submit">Update password</button>
      </form>
    </div>
  )
}

function HomePage({ session }) {
  return (
    <section className="page-panel">
      <div>
        <p className="eyebrow">Overview</p>
        <h1>Hello, {session?.fullName || 'there'} 👋</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent">
          <span>Today</span>
          <strong>12 Tasks</strong>
        </div>
        <div className="stat-card">
          <span>Revenue</span>
          <strong>$8,420</strong>
        </div>
        <div className="stat-card">
          <span>Customers</span>
          <strong>184</strong>
        </div>
      </div>
    </section>
  )
}

function DashboardPage() {
  return (
    <section className="page-panel">
      <p className="eyebrow">Dashboard</p>
      <h2>Performance</h2>
      <div className="dashboard-cards">
        <div className="mini-card">Sales <strong>+18.4%</strong></div>
        <div className="mini-card">Conversion <strong>5.8%</strong></div>
        <div className="mini-card">Growth <strong>9.1%</strong></div>
      </div>
    </section>
  )
}

function ProfilePage({ session }) {
  return (
    <section className="page-panel">
      <p className="eyebrow">Profile</p>
      <h2>{session?.fullName}</h2>
      <p>{session?.email}</p>
    </section>
  )
}

function SettingsPage() {
  return (
    <section className="page-panel">
      <p className="eyebrow">Settings</p>
      <h2>Preferences</h2>
      <div className="settings-list">
        <span>Notifications</span>
        <button>Enabled</button>
      </div>
      <div className="settings-list">
        <span>Dark mode</span>
        <button>On</button>
      </div>
    </section>
  )
}

export default App
