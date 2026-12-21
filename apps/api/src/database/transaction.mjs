export async function transaction(pool, write) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await write(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
