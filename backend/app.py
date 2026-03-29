from flask import Flask, jsonify, request
from flask_cors import CORS
import sqlite3
import hashlib
import os

app = Flask(__name__)
CORS(app)

DB_PATH = "database.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT DEFAULT '',
            status TEXT DEFAULT 'todo',
            priority TEXT DEFAULT 'medium',
            user_id INTEGER,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );
    """)
    conn.commit()
    conn.close()

init_db()

# ─── AUTH ───────────────────────────────────────────

@app.route("/register", methods=["POST"])
def register():
    data = request.get_json()
    username = data.get("username")
    password = hashlib.sha256(data.get("password").encode()).hexdigest()
    try:
        conn = get_db()
        conn.execute("INSERT INTO users (username, password) VALUES (?, ?)", (username, password))
        conn.commit()
        conn.close()
        return jsonify({"message": "Compte créé avec succès"}), 201
    except:
        return jsonify({"error": "Nom d'utilisateur déjà pris"}), 400

@app.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    username = data.get("username")
    password = hashlib.sha256(data.get("password").encode()).hexdigest()
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE username=? AND password=?", (username, password)).fetchone()
    conn.close()
    if user:
        return jsonify({"message": "Connexion réussie", "user_id": user["id"], "username": user["username"]})
    return jsonify({"error": "Identifiants incorrects"}), 401

# ─── TASKS ──────────────────────────────────────────

@app.route("/tasks", methods=["GET"])
def get_tasks():
    user_id = request.args.get("user_id")
    conn = get_db()
    tasks = conn.execute("SELECT * FROM tasks WHERE user_id=?", (user_id,)).fetchall()
    conn.close()
    return jsonify([dict(t) for t in tasks])

@app.route("/tasks", methods=["POST"])
def add_task():
    data = request.get_json()
    conn = get_db()
    cursor = conn.execute(
        "INSERT INTO tasks (title, description, status, priority, user_id) VALUES (?, ?, ?, ?, ?)",
        (data["title"], data.get("description", ""), data.get("status", "todo"), data.get("priority", "medium"), data["user_id"])
    )
    conn.commit()
    task_id = cursor.lastrowid
    conn.close()
    return jsonify({"id": task_id, **data}), 201

@app.route("/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    data = request.get_json()
    conn = get_db()
    conn.execute(
        "UPDATE tasks SET title=?, description=?, status=?, priority=? WHERE id=?",
        (data["title"], data.get("description", ""), data["status"], data.get("priority", "medium"), task_id)
    )
    conn.commit()
    conn.close()
    return jsonify({"message": "Tâche mise à jour"})

@app.route("/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    conn = get_db()
    conn.execute("DELETE FROM tasks WHERE id=?", (task_id,))
    conn.commit()
    conn.close()
    return jsonify({"message": "Tâche supprimée"})

# ─── STATS ──────────────────────────────────────────

@app.route("/stats", methods=["GET"])
def get_stats():
    user_id = request.args.get("user_id")
    conn = get_db()
    todo = conn.execute("SELECT COUNT(*) FROM tasks WHERE user_id=? AND status='todo'", (user_id,)).fetchone()[0]
    inprogress = conn.execute("SELECT COUNT(*) FROM tasks WHERE user_id=? AND status='inprogress'", (user_id,)).fetchone()[0]
    done = conn.execute("SELECT COUNT(*) FROM tasks WHERE user_id=? AND status='done'", (user_id,)).fetchone()[0]
    conn.close()
    return jsonify({"todo": todo, "inprogress": inprogress, "done": done})

if __name__ == "__main__":
    app.run(debug=True)