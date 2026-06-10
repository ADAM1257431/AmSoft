import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import API from "../../api";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [data, setData] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const res = await API.post("/auth/admin-login", data);
      localStorage.setItem("amsoft_token", res.data.token);
      localStorage.setItem("amsoft_user", JSON.stringify(res.data.user));
      navigate("/admin");
    } catch (e) {
      setErr(e.response?.data?.message || "Accès refusé");
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout>
      <div className="view active">
        <h2>Admin Portal 🛡️</h2>
        <p>Espace de gestion AM Soft</p>
        
        {err && <div className="alert alert-danger">⚠️ {err}</div>}
        
        <form onSubmit={handleAdminLogin}>
          <div className="f-group">
            <label className="f-label">Email Administrateur</label>
            <input className="f-input" type="email" placeholder="admin@example.com"
              value={data.email} onChange={e => setData({...data, email: e.target.value})} />
          </div>
          <div className="f-group">
            <label className="f-label">Mot de passe</label>
            <input className="f-input" type="password" placeholder="••••••••"
              value={data.password} onChange={e => setData({...data, password: e.target.value})} />
          </div>
          <button type="submit" className="btn btn-admin" disabled={loading}>
            {loading ? "Vérification..." : "Connexion Sécurisée →"}
          </button>
        </form>

        <div className="divider"></div>
        <Link to="/login" className="btn btn-outline" style={{textAlign:"center", display:"block", textDecoration:"none"}}>
          ← Retour au portail client
        </Link>
      </div>
    </AuthLayout>
  );
}
