// Shared helpers for the API tests.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { app } from "../app.js";
import { prisma } from "../utils/prisma.js";

// Everything the tests create is named with this prefix and removed afterwards
export const TEST_PREFIX = "zz-test-";
export const PASSWORD = "Test@1234";

let server: Server;
let baseUrl = "";

export async function startApp() {
  server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve)); // port 0 = any free port
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
}

export async function stopApp() {
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
}

// A tiny "browser": remembers the login cookie between requests
export class Session {
  private cookie = "";

  async request(method: string, path: string, body?: unknown) {
    const res = await fetch(baseUrl + path, {
      method,
      headers: { "content-type": "application/json", ...(this.cookie ? { cookie: this.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) this.cookie = set.split(";")[0].startsWith("token=") && set.includes("token=;") ? "" : set.split(";")[0];
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data: data as Record<string, any> };
  }
  get = (path: string) => this.request("GET", path);
  post = (path: string, body: unknown = {}) => this.request("POST", path, body);
  patch = (path: string, body: unknown = {}) => this.request("PATCH", path, body);
}

// A unique e-mail for each test run
let counter = 0;
export const uniqueEmail = (label: string) => `${TEST_PREFIX}${label}-${Date.now()}-${counter++}@example.com`;

export const GOOD_ADDRESS = {
  fullName: "Test Buyer",
  phone: "01712345678",
  line1: "House 1, Road 2",
  city: "Dhaka",
  postalCode: "1207",
};
