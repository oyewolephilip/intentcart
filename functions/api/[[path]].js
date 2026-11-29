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

  const proxyRequest = new Request(upstreamUrl.toString(), request);

  return fetch(proxyRequest);
}
