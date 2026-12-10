import { useEffect, useRef, useState } from "react";
import { apiFetch } from "./api";

async function readError(response, fallback) {
  const contentType = response.headers.get("Content-Type") || "";
  if (contentType.includes("application/json")) {
    const data = await response.json().catch(() => null);
    return typeof data?.message === "string" && data.message ? data.message : fallback;
  }

  const message = (await response.text().catch(() => "")).trim();
  return message && !message.startsWith("<") ? message : fallback;
}

export function getAccountSession(data, loginName) {
  if (typeof data?.token !== "string" || !data.token) {
    throw new Error("Missing session token");
  }
  return {
    loginName: typeof data.loginName === "string" && data.loginName ? data.loginName : loginName,
    token: data.token,
  };
}

export default function useAccountRequest() {
  const activeRequest = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => activeRequest.current?.abort(), []);

  async function submit({ path, method, body, fallback, onSuccess }) {
    if (activeRequest.current) return;

    const controller = new AbortController();
    activeRequest.current = controller;
    setError("");
    setPending(true);

    try {
      let response;
      try {
        response = await apiFetch(path, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
      } catch {
        if (!controller.signal.aborted) {
          setError("Couldn’t reach the server. Please try again.");
        }
        return;
      }

      if (!response.ok) {
        const message = await readError(response, fallback);
        if (!controller.signal.aborted) setError(message);
      } else if (!controller.signal.aborted) {
        await onSuccess(response, controller.signal);
      }
    } catch {
      if (!controller.signal.aborted) setError(fallback);
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return { error, pending, submit };
}
