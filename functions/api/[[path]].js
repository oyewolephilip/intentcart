export async function onRequest({ request, env }) {
  const apiOrigin = env.API_ORIGIN;

  if (!apiOrigin) {
    return new Response("API_ORIGIN is not configured", {
      status: 500,
    });
  }

  const incomingUrl = new URL(request.url);

  const upstreamUrl = new URL(
    incomingUrl.pathname + incomingUrl.search,
    apiOrigin,
  );

  const headers = new Headers(request.headers);

  // Remove the frontend host header before forwarding.
  headers.delete("host");

  const proxyRequest = new Request(upstreamUrl.toString(), {
    method: request.method,
    headers,
    body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
    redirect: "manual",
  });

  return fetch(proxyRequest);
}
