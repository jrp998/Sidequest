import webPush from "npm:web-push@3.6.7";
import { grindPushSubscription } from "./push-subscription.js";

const rest = Deno.env.get("SUPABASE_URL") + "/rest/v1/rpc/";
const role = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

async function rpc(name: string, body: object) {
  return fetch(rest + name, {
    method: "POST",
    headers: {
      apikey: role ?? "",
      Authorization: "Bearer " + role,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(6000),
  });
}

type Delivery = { id: number; attempt: number; date: string; subscription: unknown };
type Vapid = { publicKey: string; privateKey: string; subject: string };

async function deliver(delivery: Delivery, vapid: Vapid): Promise<boolean> {
  const subscription = grindPushSubscription(delivery.subscription);
  let expired = !subscription;
  if (subscription) {
    const request = webPush.generateRequestDetails(subscription, JSON.stringify({ date: delivery.date }), {
      TTL: 3600,
      topic: "jayly-" + delivery.date,
      vapidDetails: vapid,
    });
    const response = await fetch(request.endpoint, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    expired = response.status === 404 || response.status === 410;
    if (!response.ok && !expired) return false;
  }
  const completion = await rpc("sidequest_push_finish", {
    delivery_id: delivery.id, attempt_number: delivery.attempt, expired,
  });
  return completion.ok;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const hook = request.headers.get("x-sidequest-hook");
  if (!hook || hook.length !== 72) return new Response(null, { status: 403 });
  if (!role) return new Response(null, { status: 503 });
  const result = await rpc("sidequest_push_claim", { hook });
  if (result.status === 401 || result.status === 403) return new Response(null, { status: 403 });
  if (!result.ok) return new Response(null, { status: 503 });
  const claimed = await result.json();
  if (!claimed) return new Response(null, { status: 503 });
  const outcomes = await Promise.allSettled(
    claimed.deliveries.map((delivery: Delivery) => deliver(delivery, claimed.vapid)),
  );
  return Response.json({ processed: outcomes.length,
    completed: outcomes.filter(outcome => outcome.status === "fulfilled" && outcome.value).length });
});
