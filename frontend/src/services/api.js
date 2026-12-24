let token,
  renewal,
  generation = 0;
export function forget() {
  generation++;
  token = null;
  renewal = null;
}
export async function refresh() {
  if (!renewal)
    renewal = request("auth/refresh", "POST", undefined, false)
      .then((session) => {
        token = session.accessToken;
        return session.user;
      })
      .finally(() => {
        renewal = null;
      });
  return renewal;
}
export async function request(
  path,
  method = "GET",
  body,
  retry = true,
  signal,
) {
  const previous = token,
    epoch = generation;
  const res = await fetch("/api/v1/" + path, {
    method,
    signal,
    cache: "no-store",
    headers: {
      "X-FinTrack-CSRF": "1",
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: JSON.stringify(body),
  });
  if (epoch !== generation)
    throw new DOMException("Sesi berubah", "AbortError");
  if (
    res.status === 401 &&
    retry &&
    token &&
    !["auth/login", "auth/register", "auth/logout"].includes(path)
  ) {
    try {
      if (previous === token) await refresh();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        token = null;
        window.dispatchEvent(new Event("expired"));
      }
      throw err;
    }
    if (generation !== epoch)
      throw new DOMException("Sesi berubah", "AbortError");
    return request(path, method, body, false, signal);
  }
  const r = await res
    .json()
    .catch(() => ({ message: "Server tidak dapat dihubungi." }));
  if (epoch !== generation)
    throw new DOMException("Sesi berubah", "AbortError");
  if (!res.ok)
    throw Object.assign(
      new Error(
        r.message + (r.errors?.length ? " (" + r.errors.join(", ") + ")" : ""),
      ),
      { status: res.status },
    );
  if (path === "auth/login") token = r.data.accessToken;
  if (path === "auth/logout") token = null;
  return r.data;
}
export async function options(path, signal) {
  const rows = [];
  for (let page = 1; ; page++) {
    const data = await request(
      path + "?limit=100&page=" + page,
      "GET",
      undefined,
      true,
      signal,
    );
    rows.push(...data.items);
    if (page >= data.pagination.totalPages) return rows;
  }
}
