CREATE TABLE auth_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mongo_user_id TEXT UNIQUE NOT NULL, -- link to MongoDB _id
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    token_version INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);