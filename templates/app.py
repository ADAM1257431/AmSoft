"""
AM Soft — Portail client & Agenda
Optimisé pour Azure App Service + Azure SQL
"""
import os
import sys
import logging
import sqlite3
import smtplib
import re
import secrets
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta

from flask import Flask, render_template, request, redirect, url_for, session, jsonify, flash

# Configuration logging
logging.basicConfig(stream=sys.stdout, level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("amsoft")

# Flask app
app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "amsoft_secret_key_2026")

# Database
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "appointments.db")
log.info("DB_PATH: %s", DB_PATH)

def get_conn():
    conn = sqlite3.connect(DB_PATH, timeout=20)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON")
    return conn

def init_db():
    conn = get_conn()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            firstname TEXT DEFAULT '',
            lastname TEXT DEFAULT '',
            email TEXT UNIQUE NOT NULL,
            phone TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created TEXT DEFAULT '',
            verified INTEGER DEFAULT 0,
            otp_code TEXT DEFAULT '',
            otp_expires TEXT DEFAULT ''
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            start TEXT NOT NULL,
            end TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'en_attente',
            phone TEXT DEFAULT '',
            color TEXT DEFAULT '#e24c8f',
            user_id INTEGER DEFAULT 0,
            company_name TEXT DEFAULT '',
            problem_desc TEXT DEFAULT '',
            client_name TEXT DEFAULT '',
            client_email TEXT DEFAULT '',
            created TEXT DEFAULT ''
        )
    """)
    
    # Ajouter les colonnes si elles n'existent pas
    try:
        conn.execute("ALTER TABLE users ADD COLUMN firstname TEXT DEFAULT ''")
    except: pass
    try:
        conn.execute("ALTER TABLE users ADD COLUMN lastname TEXT DEFAULT ''")
    except: pass
    try:
        conn.execute("ALTER TABLE users ADD COLUMN verified INTEGER DEFAULT 0")
    except: pass
    try:
        conn.execute("ALTER TABLE users ADD COLUMN otp_code TEXT DEFAULT ''")
    except: pass
    try:
        conn.execute("ALTER TABLE users ADD COLUMN otp_expires TEXT DEFAULT ''")
    except: pass
    try:
        conn.execute("ALTER TABLE appointments ADD COLUMN user_id INTEGER DEFAULT 0")
    except: pass
    try:
        conn.execute("ALTER TABLE appointments ADD COLUMN phone TEXT DEFAULT ''")
    except: pass
    try:
        conn.execute("ALTER TABLE appointments ADD COLUMN color TEXT DEFAULT '#e24c8f'")
    except: pass
    try:
        conn.execute("ALTER TABLE appointments ADD COLUMN company_name TEXT DEFAULT ''")
    except: pass
    try:
        conn.execute("ALTER TABLE appointments ADD COLUMN problem_desc TEXT DEFAULT ''")
    except: pass
    try:
        conn.execute("ALTER TABLE appointments ADD COLUMN client_name TEXT DEFAULT ''")
    except: pass
    try:
        conn.execute("ALTER TABLE appointments ADD COLUMN client_email TEXT DEFAULT ''")
    except: pass
    try:
        conn.execute("ALTER TABLE appointments ADD COLUMN created TEXT DEFAULT ''")
    except: pass
    
    conn.commit()
    conn.close()
    log.info("Database initialized")

init_db()

# Helpers
def now_iso():
    return datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

def is_valid_email(email):
    return re.match(r"[^@]+@[^@]+\.[^@]+", email) is not None

def generate_otp():
    return f"{secrets.randbelow(1000000):06d}"

def send_verification_email(to_email, firstname, otp_code):
    """Envoi email de vérification - mode dev inclus"""
    smtp_user = os.environ.get("SMTP_USER", "")
    
    # Mode développement : affichage dans console
    if not smtp_user:
        print("\n" + "="*60)
        print("CODE DE VERIFICATION (MODE DEV)")
        print(f"Email: {to_email}")
        print(f"Code: {otp_code}")
        print(f"Valable 15 minutes")
        print("="*60 + "\n")
        return True
    
    try:
        smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com")
        smtp_port = int(os.environ.get("SMTP_PORT", 587))
        smtp_pass = os.environ.get("SMTP_PASS", "")
        
        subject = "Verification de votre compte AM Soft"
        body = f"""
Bonjour {firstname},

Merci de vous etre inscrit sur AM Soft.

Voici votre code de verification: {otp_code}

Ce code expire dans 15 minutes.

Cordialement,
L'equipe AM Soft
"""
        msg = MIMEText(body, "plain", "utf-8")
        msg["Subject"] = subject
        msg["From"] = smtp_user
        msg["To"] = to_email
        
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_user, [to_email], msg.as_string())
        
        log.info("Email sent to %s", to_email)
        return True
    except Exception as e:
        log.error("Email error: %s", e)
        return False

def send_notification(to_email, name, company, start, action):
    """Envoi notification rdv"""
    smtp_user = os.environ.get("SMTP_USER", "")
    if not smtp_user:
        print(f"[NOTIFICATION] {action} - {to_email}")
        return
    
    try:
        subject = "Confirmation AM Soft" if action == "confirmed" else "Annulation AM Soft"
        body = f"""
Bonjour {name},

Votre rendez-vous pour {company} du {start} a ete {action}.

Cordialement,
AM Soft
"""
        msg = MIMEText(body, "plain", "utf-8")
        msg["Subject"] = subject
        msg["From"] = smtp_user
        msg["To"] = to_email
        
        smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com")
        smtp_port = int(os.environ.get("SMTP_PORT", 587))
        smtp_pass = os.environ.get("SMTP_PASS", "")
        
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_user, [to_email], msg.as_string())
    except Exception as e:
        log.error("Notification error: %s", e)

# Routes
@app.route("/")
def index():
    if session.get("user_id") or session.get("is_admin"):
        return redirect(url_for("calendar_page"))
    return redirect(url_for("login_page"))

@app.route("/login", methods=["GET", "POST"])
def login_page():
    if session.get("user_id") or session.get("is_admin"):
        return redirect(url_for("calendar_page"))
    
    if request.method == "POST":
        action = request.form.get("action_type")
        
        # Inscription
        if action == "client_register":
            firstname = request.form.get("firstname", "").strip()
            lastname = request.form.get("lastname", "").strip()
            email = request.form.get("email", "").strip()
            phone = request.form.get("phone", "").strip()
            password = request.form.get("password", "").strip()
            
            if not all([firstname, lastname, email, phone, password]):
                flash("Tous les champs sont obligatoires", "danger")
                return render_template("login.html", current_view="register")
            
            if not is_valid_email(email):
                flash("Email invalide", "danger")
                return render_template("login.html", current_view="register")
            
            if len(password) < 6:
                flash("Mot de passe min 6 caracteres", "danger")
                return render_template("login.html", current_view="register")
            
            conn = get_conn()
            existing = conn.execute("SELECT id FROM users WHERE email=? OR phone=?", (email, phone)).fetchone()
            conn.close()
            
            if existing:
                flash("Email ou telephone deja utilise", "danger")
                return render_template("login.html", current_view="register")
            
            otp = generate_otp()
            expires = (datetime.utcnow() + timedelta(minutes=15)).strftime("%Y-%m-%d %H:%M:%S")
            
            session["pending_user"] = {
                "firstname": firstname,
                "lastname": lastname,
                "email": email,
                "phone": phone,
                "password": password,
                "otp": otp,
                "expires": expires
            }
            
            if send_verification_email(email, firstname, otp):
                flash(f"Code envoyé a {email}", "success")
                return render_template("login.html", current_view="verify_code")
            else:
                flash("Erreur envoi email", "danger")
                return render_template("login.html", current_view="register")
        
        # Verification OTP
        elif action == "verify_otp":
            pending = session.get("pending_user")
            if not pending:
                flash("Session expiree", "danger")
                return render_template("login.html", current_view="register")
            
            otp_input = request.form.get("otp_code", "").strip()
            
            if datetime.utcnow() > datetime.strptime(pending["expires"], "%Y-%m-%d %H:%M:%S"):
                session.pop("pending_user", None)
                flash("Code expire", "danger")
                return render_template("login.html", current_view="register")
            
            if otp_input != pending["otp"]:
                flash("Code incorrect", "danger")
                return render_template("login.html", current_view="verify_code")
            
            try:
                conn = get_conn()
                cur = conn.execute(
                    "INSERT INTO users (firstname, lastname, email, phone, password, created, verified) "
                    "VALUES (?, ?, ?, ?, ?, ?, 1)",
                    (pending["firstname"], pending["lastname"], pending["email"], 
                     pending["phone"], pending["password"], now_iso())
                )
                conn.commit()
                user_id = cur.lastrowid
                conn.close()
                
                session.pop("pending_user", None)
                session["user_id"] = user_id
                session["username"] = f"{pending['firstname']} {pending['lastname']}"
                session["is_admin"] = False
                
                flash("Inscription reussie", "success")
                return redirect(url_for("calendar_page"))
            except Exception as e:
                flash("Erreur inscription", "danger")
                return render_template("login.html", current_view="register")
        
        # Connexion
        elif action == "client_login":
            ident = request.form.get("email", "").strip()
            password = request.form.get("password", "").strip()
            
            conn = get_conn()
            user = conn.execute(
                "SELECT * FROM users WHERE (email=? OR phone=?) AND verified=1", 
                (ident, ident)
            ).fetchone()
            conn.close()
            
            if user and user["password"] == password:
                session["user_id"] = user["id"]
                session["username"] = f"{user['firstname']} {user['lastname']}".strip()
                session["is_admin"] = False
                return redirect(url_for("calendar_page"))
            
            flash("Identifiants incorrects", "danger")
            return render_template("login.html", current_view="login")
        
        # Admin login
        elif action == "admin_login":
            admin_user = os.environ.get("ADMIN_USER", "admin")
            admin_pass = os.environ.get("ADMIN_PASS", "admin123")
            
            if request.form.get("admin_user") == admin_user and request.form.get("admin_password") == admin_pass:
                session["user_id"] = 0
                session["username"] = "Administrateur"
                session["is_admin"] = True
                return redirect(url_for("calendar_page"))
            
            flash("Acces admin refuse", "danger")
            return render_template("login.html", current_view="admin")
        
        # Forgot password
        elif action == "forgot_password":
            ident = request.form.get("reset_ident", "").strip()
            new_pass = request.form.get("new_password", "").strip()
            confirm = request.form.get("confirm_password", "").strip()
            
            if not ident or not new_pass or new_pass != confirm or len(new_pass) < 6:
                flash("Donnees invalides", "danger")
                return render_template("login.html", current_view="forgot")
            
            conn = get_conn()
            user = conn.execute(
                "SELECT id FROM users WHERE (email=? OR phone=?) AND verified=1", 
                (ident, ident)
            ).fetchone()
            
            if user:
                conn.execute("UPDATE users SET password=? WHERE id=?", (new_pass, user["id"]))
                conn.commit()
                flash("Mot de passe mis a jour", "success")
            else:
                flash("Compte non trouve", "danger")
            conn.close()
            return render_template("login.html", current_view="login")
    
    return render_template("login.html", current_view="login")

@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login_page"))

@app.route("/calendar")
def calendar_page():
    if not (session.get("user_id") or session.get("is_admin")):
        return redirect(url_for("login_page"))
    return render_template("calendar.html", username=session.get("username"), is_admin=session.get("is_admin"))

@app.route("/get_appointments")
def get_appointments():
    if not (session.get("user_id") or session.get("is_admin")):
        return jsonify([]), 401
    
    conn = get_conn()
    if session.get("is_admin"):
        rows = conn.execute("SELECT * FROM appointments ORDER BY start").fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM appointments WHERE user_id=? ORDER BY start",
            (session["user_id"],)
        ).fetchall()
    conn.close()
    return jsonify([dict(row) for row in rows])

@app.route("/add_appointment", methods=["POST"])
def add_appointment():
    if not (session.get("user_id") or session.get("is_admin")):
        return jsonify({"success": False, "message": "Non autorise"}), 401
    
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "message": "Donnees invalides"}), 400
    
    required = ["client_name", "client_email", "company_name", "problem_desc", "start", "end"]
    for field in required:
        if not data.get(field):
            return jsonify({"success": False, "message": f"Champ {field} obligatoire"}), 400
    
    if not is_valid_email(data["client_email"]):
        return jsonify({"success": False, "message": "Email invalide"}), 400
    
    title = f"{data['company_name']} - Demande"
    is_admin = session.get("is_admin", False)
    status = "valide" if is_admin else "en_attente"
    color = "#8a2be2" if is_admin else "#e24c8f"
    
    conn = get_conn()
    conn.execute(
        "INSERT INTO appointments (title, start, end, status, phone, color, user_id, company_name, problem_desc, client_name, client_email, created) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (title, data["start"], data["end"], status, data.get("phone", ""), color,
         session.get("user_id", 0), data["company_name"], data["problem_desc"],
         data["client_name"], data["client_email"], now_iso())
    )
    conn.commit()
    conn.close()
    
    return jsonify({"success": True, "message": "Demande envoyee"})

@app.route("/confirm_appointment/<int:app_id>", methods=["POST"])
def confirm_appointment(app_id):
    if not session.get("is_admin"):
        return jsonify({"success": False, "message": "Admin requis"}), 403
    
    conn = get_conn()
    appt = conn.execute(
        "SELECT client_email, client_name, company_name, start FROM appointments WHERE id=?", 
        (app_id,)
    ).fetchone()
    conn.execute("UPDATE appointments SET status='valide', color='#8a2be2' WHERE id=?", (app_id,))
    conn.commit()
    conn.close()
    
    if appt and appt["client_email"]:
        send_notification(appt["client_email"], appt["client_name"], appt["company_name"], appt["start"], "confirmed")
    
    return jsonify({"success": True, "message": "Rendez-vous confirme"})

@app.route("/refuse_appointment/<int:app_id>", methods=["POST"])
def refuse_appointment(app_id):
    if not session.get("is_admin"):
        return jsonify({"success": False, "message": "Admin requis"}), 403
    
    conn = get_conn()
    appt = conn.execute(
        "SELECT client_email, client_name, company_name, start FROM appointments WHERE id=?", 
        (app_id,)
    ).fetchone()
    conn.execute("UPDATE appointments SET status='refuse', color='#9e9e9e' WHERE id=?", (app_id,))
    conn.commit()
    conn.close()
    
    if appt and appt["client_email"]:
        send_notification(appt["client_email"], appt["client_name"], appt["company_name"], appt["start"], "cancelled")
    
    return jsonify({"success": True, "message": "Rendez-vous refuse"})

@app.route("/delete_appointment/<int:app_id>", methods=["POST"])
def delete_appointment(app_id):
    if not (session.get("user_id") or session.get("is_admin")):
        return jsonify({"success": False, "message": "Non autorise"}), 401
    
    conn = get_conn()
    if session.get("is_admin"):
        conn.execute("DELETE FROM appointments WHERE id=?", (app_id,))
    else:
        conn.execute("DELETE FROM appointments WHERE id=? AND user_id=?", (app_id, session["user_id"]))
    conn.commit()
    conn.close()
    
    return jsonify({"success": True, "message": "Supprime"})

@app.route("/resend_code", methods=["POST"])
def resend_code():
    pending = session.get("pending_user")
    if not pending:
        return jsonify({"success": False, "message": "Session expiree"}), 400
    
    new_otp = generate_otp()
    new_expires = (datetime.utcnow() + timedelta(minutes=15)).strftime("%Y-%m-%d %H:%M:%S")
    
    pending["otp"] = new_otp
    pending["expires"] = new_expires
    session["pending_user"] = pending
    
    if send_verification_email(pending["email"], pending["firstname"], new_otp):
        return jsonify({"success": True, "message": "Nouveau code envoye"})
    return jsonify({"success": False, "message": "Erreur envoi"}), 500

@app.route("/health")
def health():
    return jsonify({"status": "ok", "time": now_iso()})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(debug=True, host="0.0.0.0", port=port)