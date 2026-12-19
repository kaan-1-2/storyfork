export function userRepository(pool) {
  return {
    async findById(id) {
      const { rows } = await pool.query(
        'SELECT id, display_name, email, role FROM users WHERE id=$1',
        [id],
      );
      return rows[0] || null;
    },
    async findByEmail(email) {
      const { rows } = await pool.query(
        'SELECT id, display_name, email, role, password_hash FROM users WHERE email=$1',
        [email],
      );
      return rows[0] || null;
    },
    async create({ displayName, email, passwordHash }) {
      const { rows } = await pool.query(
        "INSERT INTO users (display_name,email,password_hash,role) VALUES ($1,$2,$3,'member') RETURNING id,display_name,email,role",
        [displayName, email, passwordHash],
      );
      return rows[0];
    },
  };
}

export function privateUser(row) {
  return { id: row.id, displayName: row.display_name, email: row.email, role: row.role };
}
