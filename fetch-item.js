export async function fetchItem(url, id, signal) {
  const response = await fetch(`${url}/items/${id}`, { signal });
  if (!response.ok) {
    throw new Error(`Request ${id} failed: HTTP ${response.status}`);
  }
  return response.json();
}
