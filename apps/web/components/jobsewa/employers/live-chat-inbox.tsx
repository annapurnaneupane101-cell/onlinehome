"use client";

import React, { useState } from "react";
import {
  MessageSquare,
  Phone,
  Send,
  User,
  Headset,
  ShieldCheck,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { Input } from "@/components/jobsewa/ui/input";
import { Button } from "@/components/jobsewa/ui/button";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import {
  getSupportChatSessionsAction,
  replyToSupportChatAction,
  type DashboardChatSessionDTO,
} from "@/actions/chat";

interface LiveChatInboxProps {
  initialSessions: DashboardChatSessionDTO[];
  initialSelectedId?: number | null;
}

export function LiveChatInbox({
  initialSessions,
  initialSelectedId = null,
}: LiveChatInboxProps) {
  const [sessions, setSessions] =
    useState<DashboardChatSessionDTO[]>(initialSessions);
  const [selectedId, setSelectedId] = useState<number | null>(
    initialSelectedId ?? initialSessions[0]?.id ?? null
  );
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const selectedSession =
    sessions.find((s) => s.id === selectedId) || sessions[0] || null;

  const refreshInbox = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const latest = await getSupportChatSessionsAction(35);
      setSessions(latest);
      if (latest.length > 0 && !selectedId) {
        setSelectedId(latest[0].id);
      }
    } finally {
      if (showSpinner) setRefreshing(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSession || !replyText.trim() || sending) return;

    const cleanReply = replyText.trim();
    setSending(true);
    try {
      const res = await replyToSupportChatAction(
        selectedSession.id,
        cleanReply
      );
      if (!res.success) {
        toast.error(res.message || "Failed to send reply.");
        return;
      }
      setReplyText("");
      toast.success(`Replied to ${selectedSession.name}`);
      await refreshInbox(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      id="live-chat-inbox"
      className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#075E54] text-white">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Website Live Chat Inbox
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Reply directly to visitors chatting on Job Sewa, or open their
              number in WhatsApp
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            {sessions.length}{" "}
            {sessions.length === 1 ? "Conversation" : "Conversations"}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshInbox(true)}
            disabled={refreshing}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-8 px-4 text-center text-sm text-slate-500">
          No live chat conversations yet. When visitors click the floating{" "}
          <strong>Chat Now</strong> button and enter their Name &amp; Phone,
          their messages will appear here.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Conversation List */}
          <div className="lg:col-span-4 border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[380px] overflow-y-auto bg-slate-50/40">
            {sessions.map((chat) => {
              const lastMsg = chat.messages[chat.messages.length - 1];
              const isSelected = selectedSession?.id === chat.id;
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => setSelectedId(chat.id)}
                  className={`w-full text-left p-3 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-emerald-50/90 border-l-4 border-l-[#075E54]"
                      : "hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900 truncate flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {chat.name}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatDistanceToNow(new Date(chat.updatedAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                    {chat.phoneNumber}
                  </p>
                  {lastMsg && (
                    <p className="text-xs text-slate-500 line-clamp-1 mt-1">
                      {lastMsg.content}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Thread */}
          {selectedSession && (
            <div className="lg:col-span-8 border border-slate-200 rounded-xl flex flex-col overflow-hidden bg-[#efeae2]">
              <div className="bg-white px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-extrabold text-sm text-slate-900">
                    {selectedSession.name}
                  </p>
                  <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {selectedSession.phoneNumber}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${selectedSession.phoneNumber}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 px-3 py-1.5 text-xs font-bold transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>
                  <a
                    href={`https://wa.me/${
                      selectedSession.phoneNumber.replace(/\D/g, "").startsWith("977")
                        ? selectedSession.phoneNumber.replace(/\D/g, "")
                        : `977${selectedSession.phoneNumber.replace(/\D/g, "")}`
                    }`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-wa-bypass="true"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white px-3 py-1.5 text-xs font-bold shadow-xs transition-colors"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 fill-current" />
                    <span>Reply on WhatsApp</span>
                  </a>
                </div>
              </div>

              <div className="p-3.5 space-y-2.5 max-h-[270px] overflow-y-auto flex-1">
                {selectedSession.messages.map((msg) => {
                  const isAdmin = msg.sender === "admin";
                  const isBot = msg.sender === "bot";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isAdmin ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-xl px-3 py-2 text-xs sm:text-sm shadow-xs ${
                          isAdmin
                            ? "bg-[#d9fdd3] text-slate-900 border border-emerald-200"
                            : "bg-white text-slate-800 border border-slate-200/80"
                        }`}
                      >
                        <div
                          className={`text-[10px] font-bold uppercase tracking-wide flex items-center gap-1 mb-0.5 ${
                            isAdmin
                              ? "text-emerald-800"
                              : isBot
                                ? "text-slate-500"
                                : "text-blue-700"
                          }`}
                        >
                          {isAdmin ? (
                            <>
                              <ShieldCheck className="w-3 h-3" />
                              <span>Your Reply</span>
                            </>
                          ) : isBot ? (
                            <>
                              <Headset className="w-3 h-3" />
                              <span>Job Sewa Welcome</span>
                            </>
                          ) : (
                            <>
                              <User className="w-3 h-3" />
                              <span>{selectedSession.name}</span>
                            </>
                          )}
                        </div>
                        <p className="whitespace-pre-line break-words">
                          {msg.content}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleReply}
                className="bg-white border-t border-slate-200 p-2.5 flex items-center gap-2"
              >
                <Input
                  type="text"
                  placeholder={`Reply to ${selectedSession.name} live...`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  disabled={sending}
                  className="flex-1 h-9 text-sm"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={sending || !replyText.trim()}
                  className="h-9 bg-[#075E54] hover:bg-[#064d45] text-white font-bold gap-1.5 cursor-pointer"
                >
                  {sending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Send</span>
                </Button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
