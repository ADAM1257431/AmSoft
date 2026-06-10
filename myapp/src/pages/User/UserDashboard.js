import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import API from "../../api";

export default function UserDashboard() {
  const navigate = useNavigate();
  const calRef = useRef(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState({ show: false, start: "", end: "" });
  const [formData, setFormData] = useState({ client_name: "", client_email: "", company_name: "", problem_desc: "", phone: "" });

  useEffect(() => {
    const stored = localStorage.getItem("amsoft_user");
    if (!stored) return navigate("/login");
    const u = JSON.parse(stored);
    if (u.isAdmin) return navigate("/admin");
    setUser(u);
  }, [navigate]);

  const fetchEvents = async (info, success, failure) => {
    try {
      const res = await API.get("/requests");
      success(res.data);
    } catch (e) { failure(e); }
  };

  const handleSave = async () => {
    if (!formData.client_name || !formData.problem_desc) return alert("Champs requis !");
    setLoading(true);
    try {
      await API.post("/requests", { ...formData, start: modal.start, end: modal.end });
      setModal({ show: false });
      calRef.current.getApi().refetchEvents();
    } catch (e) { 
      alert(e.response?.data?.message || "Erreur lors de l'envoi"); 
    } 
    finally { setLoading(false); }
  };

  if (!user) return null;

  return (
    <div className="dashboard-page">
      {loading && <div className="loading-overlay"><div className="spinner"></div></div>}
      <div className="topbar">
        <div className="topbar-brand">AM Soft <span className="badge-user">Client</span></div>
        <button className="logout-btn" onClick={() => { localStorage.clear(); navigate("/login"); }}>Déconnexion</button>
      </div>

      <div className="subbar">
        <div className="legend-item">
          <span className="dot" style={{ background: "var(--vio)" }}></span> Confirmé
        </div>
        <div className="legend-item">
          <span className="dot" style={{ background: "var(--grey)" }}></span> Annulé
        </div>
        <div className="legend-item">
          <span className="dot" style={{ background: "var(--pk1)" }}></span> En attente
        </div>
      </div>

      <div className="cal-shell">
        <FullCalendar
          ref={calRef}
          plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          locale="fr"
          slotMinTime="08:00:00"
          slotMaxTime="19:00:00"
          selectable={true}
          headerToolbar={{ left: "prev,next today", center: "title", right: "timeGridWeek,dayGridMonth" }}
          events={fetchEvents}
          select={(info) => setModal({ show: true, start: info.startStr, end: info.endStr })}
        />
      </div>

      {modal.show && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header"><h5>Nouvelle Demande</h5></div>
            <div className="modal-body">
              <input className="f-input" placeholder="Votre Nom" onChange={e => setFormData({...formData, client_name: e.target.value})} />
              <input className="f-input" placeholder="Email" style={{marginTop:10}} onChange={e => setFormData({...formData, client_email: e.target.value})} />
              <textarea className="f-textarea" placeholder="Problème..." style={{marginTop:10}} onChange={e => setFormData({...formData, problem_desc: e.target.value})} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setModal({show:false})}>Annuler</button>
              <button className="btn btn-primary" onClick={handleSave}>Envoyer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
