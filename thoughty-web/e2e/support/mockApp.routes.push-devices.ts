import { createHash } from "node:crypto";
import type { components } from "../../src/generated/openapi";
import type { MockAppState } from "./mockApp.shared";
import { fulfillApiError, fulfillJson, type RouteContext } from "./mockApp.route-utils";

type PushDevice = components["schemas"]["PushDeviceDto"];
type PushSubscriptionPayload = components["schemas"]["PushSubscriptionDto"];

/** A VAPID public key in the API's format (base64url, 65 bytes): browsers subscribe with it. */
export const MOCK_VAPID_PUBLIC_KEY = "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U";
const DEVICE_LIMIT = 10;
/** The push services the API takes an endpoint on, as its `isKnownPushService` does. */
const KNOWN_HOST = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[^/]+\.notify\.windows\.com|[^/]+\.push\.apple\.com)$/;

/** A device as the mock keeps it: what the API lists, and the endpoint it would post to. */
export interface MockPushDevice extends Omit<PushDevice, "endpointHash"> {
  endpoint: string;
}

interface MockPushState {
  available: boolean;
  devices: MockPushDevice[];
}

const pushByState = new WeakMap<MockAppState, MockPushState>();

/** The writer's devices with the writing reminder on, kept beside the mock app's state; none, with the server's keys set, by default. */
export function mockPushDevices(state: MockAppState): MockPushState {
  let push = pushByState.get(state);
  if (!push) {
    push = { available: true, devices: [] };
    pushByState.set(state, push);
  }
  return push;
}

const hash = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex");

function answer(push: MockPushState) {
  return {
    available: push.available,
    publicKey: push.available ? MOCK_VAPID_PUBLIC_KEY : null,
    devices: push.devices.map(({ endpoint, ...device }) => ({ ...device, endpointHash: hash(endpoint) })),
  };
}

function isSubscription(body: Partial<PushSubscriptionPayload>): body is PushSubscriptionPayload {
  return typeof body.endpoint === "string" && body.endpoint.startsWith("https://")
    && typeof body.keys?.p256dh === "string" && typeof body.keys.auth === "string";
}

/** The browser and system of the page's user agent, by name only, as the API keeps them. */
function software(userAgent: string): Pick<PushDevice, "browser" | "system"> {
  const browser = /Edg\//.test(userAgent) ? "Edge" : /Firefox\//.test(userAgent) ? "Firefox" : /Chrome\//.test(userAgent) ? "Chrome" : null;
  const system = /Android/.test(userAgent) ? "Android" : /Windows/.test(userAgent) ? "Windows" : /Mac OS X/.test(userAgent) ? "macOS" : /Linux/.test(userAgent) ? "Linux" : null;
  return { browser, system };
}

/** `/api/push-subscriptions`: the writer's devices with the writing reminder on, added and removed as the API does. */
export async function handlePushDeviceRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const push = mockPushDevices(state);
  if (pathname === "/api/push-subscriptions" && request.method() === "GET") {
    await fulfillJson(route, answer(push));
    return true;
  }

  if (pathname === "/api/push-subscriptions" && request.method() === "POST") {
    const body = request.postDataJSON() as Partial<PushSubscriptionPayload>;
    if (!push.available) {
      await fulfillApiError(route, 503, "PUSH_NOT_CONFIGURED", "Reminders on devices are not available on this server");
    } else if (!isSubscription(body)) {
      await fulfillApiError(route, 400, "VALIDATION_FAILED", "The request is invalid");
    } else if (!KNOWN_HOST.test(new URL(body.endpoint).hostname)) {
      await fulfillApiError(route, 400, "PUSH_SERVICE_UNSUPPORTED", "This browser’s push service is not supported");
    } else if (!push.devices.some((device) => device.endpoint === body.endpoint) && push.devices.length >= DEVICE_LIMIT) {
      await fulfillApiError(route, 400, "PUSH_DEVICE_LIMIT_REACHED", "Too many devices have reminders on; remove one first");
    } else {
      if (!push.devices.some((device) => device.endpoint === body.endpoint)) {
        push.devices.push({
          id: Math.max(0, ...push.devices.map((device) => device.id)) + 1,
          endpoint: body.endpoint,
          // Date.now, which a help screenshot sets to the demo's day (`atDemoTime`)
          createdAt: new Date(Date.now()).toISOString(),
          ...software(await request.headerValue("user-agent") ?? ""),
        });
      }
      await fulfillJson(route, answer(push));
    }
    return true;
  }

  const removed = /^\/api\/push-subscriptions\/(\d+)$/.exec(pathname);
  if (removed && request.method() === "DELETE") {
    const index = push.devices.findIndex((device) => device.id === Number(removed[1]));
    if (index === -1) {
      await fulfillApiError(route, 404, "PUSH_DEVICE_NOT_FOUND", "Device not found");
      return true;
    }
    push.devices.splice(index, 1);
    await fulfillJson(route, answer(push));
    return true;
  }
  return false;
}
