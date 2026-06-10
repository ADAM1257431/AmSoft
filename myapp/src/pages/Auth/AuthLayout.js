import React from "react";

export default function AuthLayout({ children }) {
  return (
    <div className="login-page">
      <div className="panel-left">
        <div className="brand-block">
          <div className="brand-logo">AM<span> Soft</span></div>
          <div className="brand-sub">Réservez en un clic</div>
          <p className="brand-desc">Une plateforme moderne pour gérer vos demandes techniques et vos rendez-vous.</p>
        </div>
      </div>
      <div className="panel-right">
        <div className="card-form">
          {children}
        </div>
      </div>
    </div>
  );
}
