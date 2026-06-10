import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import API from "../../api";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const calRef = useRef(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState({ show: false, event: null });

  useEffect(() => {
    const stored = localStorage.getItem("amsoft_user");
    if (!stored) return navigate("/admin-login");
    const u = JSON.parse(stored);
    if (!u.isAdmin) return navigate("/dashboard");
    setUser(u);
  }, [navigate]);

  const fetchEvents = async (info, success, failure) => {
    try {
      const res = await API.get("/requests");
      success(res.data);
    } catch (e) { failure(e); }
  };

  const handleStatus = async (id, status) => {
    setLoading(true);
    try {
      await API.patch(`/requests/${id}/status`, { status });
      setModal({ show: false });
      calRef.current.getApi().refetchEvents();
    } catch (e) { alert("Erreur"); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ?")) return;
    setLoading(true);
    try {
      await API.delete(`/requests/${id}`);
      setModal({ show: false });
      calRef.current.getApi().refetchEvents();
    } catch (e) { alert("Erreur"); }
    finally { setLoading(false); }
  };

  if (!user) return null;

  return (
    <div className="dashboard-page admin-theme">
      {loading && <div className="loading-overlay"><div className="spinner"></div></div>}
      <div className="topbar bg-dark">
        <div className="topbar-brand">AM Soft Dashboard <span className="badge-admin">Admin</span></div>
        <button className="logout-btn" onClick={() => { localStorage.clear(); navigate("/admin-login"); }}>Sortie</button>
      </div>

      <div className="cal-shell">
        <FullCalendar
          ref={calRef}
          plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          locale="fr"
          headerToolbar={{ left: "prev,next today", center: "title", right: "timeGridWeek,dayGridMonth" }}
          events={fetchEvents}
          eventClick={(info) => setModal({ show: true, event: info.event })}
        />
      </div>

      {modal.show && modal.event && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header hdr-dark"><h5>Détails de la demande</h5></div>
            <div className="modal-body">
              <p><b>Client:</b> {modal.event.extendedProps.client_name}</p>
              <p><b>Problème:</b> {modal.event.extendedProps.problem_desc}</p>
              <p><b>Statut:</b> {modal.event.extendedProps.status}</p>
            </div>
            <div className="modal-footer" style={{flexWrap:"wrap", gap:8}}>
              <button className="btn btn-primary" onClick={() => handleStatus(modal.event.id, "accepted")}>Accepter</button>
              <button className="btn btn-admin" onClick={() => handleStatus(modal.event.id, "rejected")}>Rejeter</button>
              <button className="btn btn-danger" onClick={() => handleDelete(modal.event.id)}>Supprimer</button>
              <button className="btn btn-ghost" onClick={() => setModal({show:false})}>Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
