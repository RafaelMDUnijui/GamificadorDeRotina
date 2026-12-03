// All user-supplied values are bound parameters. Ownership is checked in SQL.
export function createStore(query) {
  const rows = async (sql, params = []) => (await query(sql, params)).rows;
  const first = async (sql, params) => (await rows(sql, params))[0];
  const userFields = 'id, name, email, salt, password_hash AS "passwordHash"';
  const taskFields = 'id, data, checkins';
  const task = r => r && ({...r.data, id:r.id, checkins:r.checkins});
  return {
    health: () => rows('SELECT 1 FROM routine_users LIMIT 1'),
    userByEmail: email => first(`SELECT ${userFields} FROM routine_users WHERE email=$1`, [email]),
    createUser: u => first(`INSERT INTO routine_users(id,name,email,salt,password_hash) VALUES($1,$2,$3,$4,$5) RETURNING ${userFields}`, [u.id,u.name,u.email,u.salt,u.passwordHash]),
    async issue(key,id,expires) { await rows('DELETE FROM routine_sessions WHERE expires_at <= now()'); await rows('INSERT INTO routine_sessions(token_hash,user_id,expires_at) VALUES($1,$2,$3)',[key,id,new Date(expires)]); },
    session: key => first('SELECT user_id AS id FROM routine_sessions WHERE token_hash=$1 AND expires_at>now()', [key]),
    revoke: key => rows('DELETE FROM routine_sessions WHERE token_hash=$1',[key]),
    async list(owner) { return (await rows(`SELECT ${taskFields} FROM routine_tasks WHERE owner_id=$1 ORDER BY data->>'name', id`,[owner])).map(task); },
    async get(owner,id) { return task(await first(`SELECT ${taskFields} FROM routine_tasks WHERE owner_id=$1 AND id=$2`,[owner,id])); },
    async create(owner,id,name,data) { return task(await first(`INSERT INTO routine_tasks(id,owner_id,normalized_name,data) VALUES($1,$2,$3,$4::jsonb) RETURNING ${taskFields}`,[id,owner,name,JSON.stringify(data)])); },
    async update(owner,id,name,data) { return task(await first(`UPDATE routine_tasks SET normalized_name=$3,data=$4::jsonb WHERE owner_id=$1 AND id=$2 RETURNING ${taskFields}`,[owner,id,name,JSON.stringify(data)])); },
    async toggle(owner,id,date) { return task(await first(`UPDATE routine_tasks SET checkins=CASE WHEN checkins ? $3::text THEN checkins - $3::text ELSE checkins || jsonb_build_array($3::text) END WHERE owner_id=$1 AND id=$2 RETURNING ${taskFields}`,[owner,id,date])); },
    async remove(owner,id) { return Boolean(await first('DELETE FROM routine_tasks WHERE owner_id=$1 AND id=$2 RETURNING id',[owner,id])); }
  };
}
