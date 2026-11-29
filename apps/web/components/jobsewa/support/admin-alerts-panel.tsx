"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Loader2,
  Mail,
  Send,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/jobsewa/ui/button";
import {
  removeAdminPushSubscriptionAction,
  saveAdminPushSubscriptionAction,
  sendTestAdminAlertAction,
} from "@/actions/notifications";

interface AdminAlertsPanelProps {
  vapidPublicKey: string;
  smtpConfigured: boolean;
  initialSubscriptionCount: number;
  adminPhones: string[];
  alertEmails: string[];
}

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer;
}

export function AdminAlertsPanel({
  vapidPublicKey,
  smtpConfigured,
  initialSubscriptionCount,
  adminPhones,
  alertEmails,
}: AdminAlertsPanelProps) {
  const [pushSupported, setPushSupported] = useState(false);
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const [subCount, setSubCount] = useState(initialSubscriptionCount);
  const [busyPush, setBusyPush] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    const checkSubscription = async () => {
      if (
        typeof window === "undefined" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        setPushSupported(false);
        return;
      }

      setPushSupported(true);
      try {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        if (!reg) return;
        const existing = await reg.pushManager.getSubscription();
        setDeviceSubscribed(Boolean(existing));
      } catch {
        // Ignore registration query failures
      }
    };

    void checkSubscription();
  }, []);

  const handleEnablePush = async () => {
    if (!pushSupported || busyPush) return;
    if (!vapidPublicKey) {
      toast.error("VAPID public key is not configured on the server.");
      return;
    }

    setBusyPush(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        toast.error(
          "Browser notification permission was blocked. Please allow notifications in browser site settings."
        );
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      await navigator.serviceWorker.ready;

      let sub = await registration.pushManager.getSubscription();
      if (!sub) {
        sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const subJson = sub.toJSON();
      const p256dh = subJson.keys?.p256dh || "";
      const auth = subJson.keys?.auth || "";

      const res = await saveAdminPushSubscriptionAction({
        endpoint: sub.endpoint,
        p256dh,
        auth,
        userAgent: navigator.userAgent,
      });

      if (!res.success) {
        toast.error(res.message || "Failed to save device push alert.");
        return;
      }

      setDeviceSubscribed(true);
      setSubCount((c) => Math.max(1, c + 1));
      toast.success("Chrome / Android push alerts enabled on this device!");
    } catch (err) {
      console.error("[AdminAlertsPanel] enable push error:", err);
      toast.error("Could not register browser push notifications.");
    } finally {
      setBusyPush(false);
    }
  };

  const handleDisablePush = async () => {
    if (!pushSupported || busyPush) return;
    setBusyPush(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removeAdminPushSubscriptionAction(sub.endpoint);
        await sub.unsubscribe();
      }
      setDeviceSubscribed(false);
      setSubCount((c) => Math.max(0, c - 1));
      toast.success("Push alerts turned off on this device.");
    } finally {
      setBusyPush(false);
    }
  };

  const handleSendTest = async () => {
    if (testing) return;
    setTesting(true);
    try {
      const res = await sendTestAdminAlertAction();
      if (!res.success) {
        toast.error(res.message || "Failed to send test alert.");
        return;
      }
      toast.success(
        `Test sent — Push notifications: ${res.pushSent}, Email alerts: ${res.emailSent}`
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0d3056] text-white">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Free Instant Admin Alerts (Chrome / Android &amp; Email)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Authorized admin phones:{" "}
              <span className="font-bold text-slate-900">
                {adminPhones.map((p) => `+977${p}`).join(", ")}
              </span>
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={testing}
          onClick={() => void handleSendTest()}
          className="gap-1.5 text-xs font-bold cursor-pointer shrink-0"
        >
          {testing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>Send Test Alert</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Channel 1: Chrome / Android Web Push */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-900">
                <Smartphone className="w-4 h-4 text-emerald-700" />
                <span>Chrome / Android Push Alerts</span>
              </span>
              {deviceSubscribed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  Active ({subCount} device{subCount === 1 ? "" : "s"})
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[11px] font-bold">
                  Not enabled on this device
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tap Enable on both your phone and your partner&apos;s phone to
              receive $0 pop-up notifications when a visitor messages.
            </p>
          </div>

          {!pushSupported ? (
            <p className="text-xs font-semibold text-amber-700">
              Web Push is unavailable in this browser context (requires HTTPS or
              localhost).
            </p>
          ) : deviceSubscribed ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busyPush}
              onClick={() => void handleDisablePush()}
              className="w-full sm:w-fit text-xs font-bold gap-1.5 cursor-pointer"
            >
              {busyPush ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <BellOff className="w-3.5 h-3.5" />
              )}
              <span>Disable on This Device</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={busyPush}
              onClick={() => void handleEnablePush()}
              className="w-full sm:w-fit bg-[#075E54] hover:bg-[#064d45] text-white text-xs font-bold gap-1.5 cursor-pointer"
            >
              {busyPush ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Bell className="w-3.5 h-3.5" />
              )}
              <span>Enable Browser Push Alerts</span>
            </Button>
          )}
        </div>

        {/* Channel 2: Free Email Alerts */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-900">
                <Mail className="w-4 h-4 text-blue-700" />
                <span>Free Email Alerts (Gmail SMTP)</span>
              </span>
              {smtpConfigured ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  Configured
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-slate-200 text-slate-700 px-2.5 py-0.5 text-[11px] font-bold">
                  Setup Pending in .env
                </span>
              )}
            </div>
            {smtpConfigured ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                Emails go automatically to{" "}
                {alertEmails.length > 0
                  ? alertEmails.join(", ")
                  : "both admin users matching +9779851331644 and +9779823144917"}
                .
              </p>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                Add a free Gmail 16-char App Password to{" "}
                <code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">
                  SMTP_USER
                </code>
                ,{" "}
                <code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">
                  SMTP_PASS
                </code>{" "}
                &amp;{" "}
                <code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">
                  ADMIN_ALERT_EMAILS
                </code>{" "}
                in <code className="font-mono">.env</code>.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
