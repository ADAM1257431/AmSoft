import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import API from "../../api";

export default function LoginPage() {
  const navigate = useNavigate();
  const [data, setData] = useState({ identifier: "", password: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const res = await API.post("/auth/login", data);
      localStorage.setItem("amsoft_token", res.data.token);
      localStorage.setItem("amsoft_user", JSON.stringify(res.data.user));
      navigate("/dashboard");
    } catch (e) {
      setErr(e.response?.data?.message || "Erreur de connexion");
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout>
      <div className="view active">
        <h2>Bienvenue 👋</h2>
        <p>Connectez-vous à votre espace client</p>
        
        {err && <div className="alert alert-danger">⚠️ {err}</div>}
        
        <form onSubmit={handleLogin}>
          <div className="f-group">
            <label className="f-label">Email ou Téléphone</label>
            <input className="f-input" type="text" placeholder="votre@email.com"
              value={data.identifier} onChange={e => setData({...data, identifier: e.target.value})} />
          </div>
          <div className="f-group">
            <label className="f-label">Mot de passe</label>
            <input className="f-input" type="password" placeholder="••••••••"
              value={data.password} onChange={e => setData({...data, password: e.target.value})} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Connexion..." : "Se connecter →"}
          </button>
        </form>

        <div className="divider">ou</div>
        <Link to="/register" className="btn btn-outline" style={{textAlign:"center", display:"block", textDecoration:"none"}}>
          Créer un compte
        </Link>
        <div style={{marginTop:20, textAlign:"center"}}>
          <Link to="/admin-login" className="link-btn" style={{fontSize:12}}>🔐 Espace Administration</Link>
        </div>
      </div>
    </AuthLayout>
  );
}
