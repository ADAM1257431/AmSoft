import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import API from "../../api";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [data, setData] = useState({ firstname: "", lastname: "", email: "", phone: "", password: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const res = await API.post("/auth/register", data);
      localStorage.setItem("amsoft_token", res.data.token);
      localStorage.setItem("amsoft_user", JSON.stringify(res.data.user));
      navigate("/dashboard");
    } catch (e) {
      setErr(e.response?.data?.message || "Erreur d'inscription");
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout>
      <div className="view active">
        <h2>Créer un compte ✨</h2>
        <p>Rejoignez AM Soft aujourd'hui</p>
        
        {err && <div className="alert alert-danger">⚠️ {err}</div>}
        
        <form onSubmit={handleRegister}>
          <div className="form-row">
            <input className="f-input" placeholder="Prénom" value={data.firstname} onChange={e => setData({...data, firstname: e.target.value})} />
            <input className="f-input" placeholder="Nom" value={data.lastname} onChange={e => setData({...data, lastname: e.target.value})} />
          </div>
          <input className="f-input" type="email" placeholder="E-mail" style={{marginTop:12}}
            value={data.email} onChange={e => setData({...data, email: e.target.value})} />
          <input className="f-input" placeholder="Téléphone (06...)" style={{marginTop:12}}
            value={data.phone} onChange={e => setData({...data, phone: e.target.value})} />
          <input className="f-input" type="password" placeholder="Mot de passe" style={{marginTop:12}}
            value={data.password} onChange={e => setData({...data, password: e.target.value})} />
            
          <button type="submit" className="btn btn-primary" style={{marginTop:20}} disabled={loading}>
            {loading ? "Création..." : "S'inscrire →"}
          </button>
        </form>

        <div className="divider">déjà un compte ?</div>
        <Link to="/login" className="btn btn-outline" style={{textAlign:"center", display:"block", textDecoration:"none"}}>
          ← Retour à la connexion
        </Link>
      </div>
    </AuthLayout>
  );
}
