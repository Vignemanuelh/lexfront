"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ChatBubbleUser from "@/components/chat/ChatBubbleUser";
import ChatBubbleAssistant from "@/components/chat/ChatBubbleAssistant";
import ChatInputBar from "@/components/chat/ChatInputBar";
import ChatEmptyState from "@/components/chat/ChatEmptyState";
import { ConfirmDialog, useToast } from "@/components/ui";
import {
  askLegalQuestion,
  askLegalQuestionStream,
  askLegalQuestionMultimodal,
  resetCitizenSessionId,
} from "@/lib/api";
import { ConversationHistoryMessage, LegalQuestionResponse } from "@/lib/types";
import { createPersistedImageThumbnail } from "@/lib/mediaUtils";
import { formatBeninRelativeDay, getBeninDayKey } from "@/lib/formatters";
import { Loader2, RotateCcw } from "lucide-react";

const CHAT_STORAGE_KEY = "lexbenin_chat_messages";
const PENDING_MEDIA_KEY = "lexbenin_pending_media";

interface MessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
  isError?: boolean;
  retryText?: string;
  mediaType?: "audio" | "image";
  mediaPreviewUrl?: string;
  mediaName?: string;
  legalResponse?: LegalQuestionResponse;
}

function buildConversationHistory(items: MessageItem[]): ConversationHistoryMessage[] {
  return items
    .filter((m) => !m.id.startsWith("error-") && !m.isError)
    .map((m) => {
      const resolvedText =
        m.content.trim() ||
        m.legalResponse?.extracted_content?.trim() ||
        m.mediaName ||
        "";
      return {
        role: m.role,
        content: resolvedText.slice(0, 1800),
        articles_cites:
          m.role === "assistant" && m.legalResponse?.articles_cites
            ? m.legalResponse.articles_cites.slice(0, 10)
            : [],
      };
    })
    .filter((m) => m.content.length > 0)
    .slice(-12);
}

function dataUrlToFile(dataUrl: string, name: string, mimeType: string): File {
  const parts = dataUrl.split(",");
  const byteStr = atob(parts[1] || "");
  const bytes = new Uint8Array(byteStr.length);
  for (let i = 0; i < byteStr.length; i++) {
    bytes[i] = byteStr.charCodeAt(i);
  }
  return new File([bytes], name, { type: mimeType });
}

function ChatContent() {
  const searchParams = useSearchParams();
  const { notify } = useToast();
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    "LexBénin consulte le Code du numérique..."
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasInitializedFromUrl = useRef(false);
  const hasHydratedStorage = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, statusMessage]);

  useEffect(() => {
    if (!hasHydratedStorage.current) return;
    try {
      const serializable = messages.map((msg) => ({
        ...msg,
        mediaPreviewUrl:
          msg.mediaPreviewUrl && msg.mediaPreviewUrl.startsWith("blob:")
            ? undefined
            : msg.mediaPreviewUrl,
      }));
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignorer les erreurs de quota sessionStorage
    }
  }, [messages]);

  const executeResetConversation = () => {
    setConfirmResetOpen(false);
    if (isLoading) return;
    setMessages([]);
    resetCitizenSessionId();
    try {
      sessionStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // Ignorer
    }
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState(null, "", "/chat");
    }
    notify("Nouvelle discussion démarrée.", "info");
  };

  const handleSendMessage = async (
    text: string,
    file?: File | Blob,
    historyOverride?: ConversationHistoryMessage[]
  ) => {
    const trimmed = text.trim();
    if (!trimmed && !file) return;
    if (isLoading) return;

    const nowIso = new Date().toISOString();
    const conversationHistory = historyOverride ?? buildConversationHistory(messages);
    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `assistant-${Date.now()}`;

    // Cas 1 : Requête multimodale (Note vocale ou capture d'écran)
    if (file) {
      const isAudio =
        file.type.startsWith("audio/") ||
        (file instanceof File && /\.(ogg|mp3|wav|m4a|webm)$/i.test(file.name));

      const mediaPreviewUrl: string = URL.createObjectURL(file);
      let mediaName: string = isAudio ? "Note vocale" : "Capture d'écran";

      if (file instanceof File) {
        mediaName = file.name;
      }

      const userMsg: MessageItem = {
        id: userMsgId,
        role: "user",
        content: trimmed,
        createdAt: nowIso,
        mediaType: isAudio ? "audio" : "image",
        mediaPreviewUrl,
        mediaName,
      };

      setMessages((prev) => [...prev, userMsg]);
      if (isAudio && file.size <= 1.5 * 1024 * 1024 && typeof FileReader !== "undefined") {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            const audioDataUrl = reader.result;
            setMessages((prev) =>
              prev.map((m) => (m.id === userMsgId ? { ...m, mediaPreviewUrl: audioDataUrl } : m))
            );
          }
        };
        reader.readAsDataURL(file);
      } else if (!isAudio) {
        void createPersistedImageThumbnail(file).then((thumbnailUrl) => {
          if (thumbnailUrl) {
            setMessages((prev) =>
              prev.map((m) => (m.id === userMsgId ? { ...m, mediaPreviewUrl: thumbnailUrl } : m))
            );
          }
        });
      }
      setIsLoading(true);
      setStatusMessage(
        isAudio
          ? "Transcription de la note vocale et analyse juridique..."
          : "Analyse visuelle et extraction OCR des articles applicables..."
      );

      const progressTimer = setTimeout(() => {
        setStatusMessage(
          isAudio
            ? "Analyse approfondie de votre note vocale et vérification du Code du numérique... Merci de patienter."
            : "Analyse approfondie de votre capture et vérification du Code du numérique... Merci de patienter."
        );
      }, 10000);

      try {
        const response = await askLegalQuestionMultimodal(
          file,
          trimmed,
          "WEB",
          conversationHistory
        );
        setMessages((prev) => [
          ...prev,
          {
            id: assistantMsgId,
            role: "assistant",
            content: response.explication_vulgarisee,
            createdAt: new Date().toISOString(),
            legalResponse: response,
          },
        ]);
      } catch (err) {
        const errorText =
          err instanceof Error && err.message
            ? err.message
            : "Désolé, une difficulté est survenue lors de l'analyse de votre média. Vous pouvez réessayer ou reformuler votre question sous forme de texte.";
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            content: errorText,
            createdAt: new Date().toISOString(),
            isError: true,
          },
        ]);
      } finally {
        clearTimeout(progressTimer);
        setIsLoading(false);
      }
      return;
    }

    // Cas 2 : Requête textuelle classique avec flux streaming SSE
    const userMsg: MessageItem = {
      id: userMsgId,
      role: "user",
      content: trimmed,
      createdAt: nowIso,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    setStatusMessage("Analyse de votre message...");

    let streamedContent = "";
    let isStreamStarted = false;

    try {
      await askLegalQuestionStream(
        {
          question: trimmed,
          channel: "WEB",
          ...(conversationHistory.length > 0 ? { history: conversationHistory } : {}),
        },
        {
          onStatus: (msg) => {
            setStatusMessage(msg);
          },
          onSources: (articles) => {
            if (articles && articles.length > 0) {
              setStatusMessage(`Articles trouvés : ${articles.join(", ")}`);
            }
          },
          onToken: (token) => {
            streamedContent += token;
            if (!isStreamStarted) {
              isStreamStarted = true;
              setMessages((prev) => [
                ...prev,
                {
                  id: assistantMsgId,
                  role: "assistant",
                  content: streamedContent,
                  createdAt: new Date().toISOString(),
                },
              ]);
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: streamedContent } : m
                )
              );
            }
          },
          onComplete: (response) => {
            setMessages((prev) => {
              const exists = prev.some((m) => m.id === assistantMsgId);
              if (exists) {
                return prev.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        content: response.explication_vulgarisee,
                        legalResponse: response,
                      }
                    : m
                );
              }
              return [
                ...prev,
                {
                  id: assistantMsgId,
                  role: "assistant",
                  content: response.explication_vulgarisee,
                  createdAt: new Date().toISOString(),
                  legalResponse: response,
                },
              ];
            });
            setIsLoading(false);
          },
          onError: (errMsg) => {
            if (/trop de requêtes|patienter|429/i.test(errMsg)) {
              setMessages((prev) => [
                ...prev.filter((m) => m.id !== assistantMsgId),
                {
                  id: `error-${Date.now()}`,
                  role: "assistant",
                  content: errMsg,
                  createdAt: new Date().toISOString(),
                  isError: true,
                  retryText: trimmed,
                },
              ]);
              setIsLoading(false);
              return;
            }
            askLegalQuestion({
              question: trimmed,
              channel: "WEB",
              ...(conversationHistory.length > 0 ? { history: conversationHistory } : {}),
            })
              .then((fallbackRes) => {
                setMessages((prev) => [
                  ...prev.filter((m) => m.id !== assistantMsgId),
                  {
                    id: assistantMsgId,
                    role: "assistant",
                    content: fallbackRes.explication_vulgarisee,
                    createdAt: new Date().toISOString(),
                    legalResponse: fallbackRes,
                  },
                ]);
              })
              .catch((fallbackErr) => {
                const msg =
                  fallbackErr instanceof Error &&
                  /trop de requêtes|patienter|429/i.test(fallbackErr.message)
                    ? fallbackErr.message
                    : "Désolé, une difficulté temporaire est survenue lors de la consultation du Code du numérique. Veuillez réessayer dans quelques instants.";
                setMessages((prev) => [
                  ...prev.filter((m) => m.id !== assistantMsgId),
                  {
                    id: `error-${Date.now()}`,
                    role: "assistant",
                    content: msg,
                    createdAt: new Date().toISOString(),
                    isError: true,
                    retryText: trimmed,
                  },
                ]);
              })
              .finally(() => {
                setIsLoading(false);
              });
          },
        }
      );
    } catch {
      setIsLoading(false);
    }
  };

  // Restauration de session + traitement de la requête initiale (?media=pending ou ?q=...)
  useEffect(() => {
    if (hasInitializedFromUrl.current) return;
    hasInitializedFromUrl.current = true;

    let restored: MessageItem[] = [];
    try {
      const rawHistory = sessionStorage.getItem(CHAT_STORAGE_KEY);
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory) as MessageItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          restored = parsed;
          setMessages(restored);
        }
      }
    } catch {
      // Ignorer JSON corrompu
    }
    hasHydratedStorage.current = true;
    const restoredHistory = buildConversationHistory(restored);

    const mediaFlag = searchParams.get("media");
    if (mediaFlag === "pending") {
      try {
        const rawPending = sessionStorage.getItem(PENDING_MEDIA_KEY);
        sessionStorage.removeItem(PENDING_MEDIA_KEY);
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", "/chat");
        }
        if (rawPending) {
          const pending = JSON.parse(rawPending) as {
            name: string;
            type: string;
            dataUrl: string;
            prompt?: string;
          };
          if (pending?.dataUrl) {
            const mediaFile = dataUrlToFile(
              pending.dataUrl,
              pending.name || "capture.png",
              pending.type || "image/png"
            );
            void handleSendMessage(pending.prompt || "", mediaFile, restoredHistory);
            return;
          }
        }
      } catch {
        // Ignorer erreur décodage média
      }
    }

    const initialQuery = searchParams.get("q");
    const trimmedQ = initialQuery?.trim();
    if (trimmedQ) {
      const alreadyInHistory = restored.some(
        (m) => m.role === "user" && m.content.trim() === trimmedQ
      );
      if (!alreadyInHistory) {
        void handleSendMessage(trimmedQ, undefined, restoredHistory);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  let lastRenderedDayKey = "";

  return (
    <div className="w-full flex-1 flex flex-col justify-between items-center max-w-3xl mx-auto px-4 sm:px-6 min-h-[calc(100dvh-84px)]">
      {/* Flux de messages ou écran d'accueil */}
      <div className="w-full flex-1 flex flex-col justify-start pt-4 sm:pt-6 pb-8 sm:pb-10">
        {messages.length === 0 && !isLoading ? (
          <ChatEmptyState onSelectPrompt={(prompt) => void handleSendMessage(prompt)} />
        ) : (
          <div className="w-full flex flex-col">
            <h1 className="sr-only">Conversation avec l&apos;assistant juridique LexBénin</h1>

            {messages.length > 0 && !isLoading && (
              <div className="w-full flex justify-end mb-4">
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-full text-xs font-sans font-medium text-ink-muted hover:text-ink bg-surface-subtle border border-line transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Nouvelle discussion</span>
                </button>
              </div>
            )}

            {messages.map((msg, idx) => {
              const dayKey = msg.createdAt ? getBeninDayKey(msg.createdAt) : "";
              const showDaySeparator = Boolean(dayKey && dayKey !== lastRenderedDayKey);
              if (dayKey) lastRenderedDayKey = dayKey;

              const dayLabel = showDaySeparator ? formatBeninRelativeDay(msg.createdAt) : "";

              const precedingUser = messages
                .slice(0, idx)
                .reverse()
                .find((m) => m.role === "user");

              return (
                <React.Fragment key={msg.id}>
                  {showDaySeparator && dayLabel && (
                    <div
                      className="w-full flex items-center justify-center my-4"
                      aria-label={`Messages de ${dayLabel}`}
                    >
                      <span className="px-3 py-1 rounded-full text-[11px] font-mono bg-surface-subtle border border-line text-ink-muted">
                        {dayLabel}
                      </span>
                    </div>
                  )}

                  {msg.role === "user" ? (
                    <ChatBubbleUser
                      content={msg.content}
                      mediaType={msg.mediaType}
                      mediaPreviewUrl={msg.mediaPreviewUrl}
                      mediaName={msg.mediaName}
                      createdAt={msg.createdAt}
                    />
                  ) : (
                    <ChatBubbleAssistant
                      content={msg.content}
                      userQuestion={precedingUser?.content}
                      legalResponse={msg.legalResponse}
                      createdAt={msg.createdAt}
                      isError={msg.isError || msg.id.startsWith("error-")}
                      onRetry={
                        msg.retryText
                          ? () => void handleSendMessage(msg.retryText!)
                          : undefined
                      }
                      onSelectSuggestion={(suggestion) =>
                        void handleSendMessage(suggestion)
                      }
                    />
                  )}
                </React.Fragment>
              );
            })}

            {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
              <div
                role="status"
                className="flex items-center gap-2.5 text-sm text-ink-muted mb-6 py-2 lex-fade-in"
              >
                <Loader2
                  className="w-4 h-4 animate-spin text-accent-link shrink-0"
                  aria-hidden="true"
                />
                <span className="font-sans">{statusMessage}</span>
              </div>
            )}
            <div ref={messagesEndRef} className="scroll-mb-40" />
          </div>
        )}
      </div>

      {/* Dock de saisie bas arrondi avec liens APDP */}
      <ChatInputBar onSend={(text, file) => void handleSendMessage(text, file)} isLoading={isLoading} />

      <ConfirmDialog
        open={confirmResetOpen}
        title="Démarrer une nouvelle discussion ?"
        description="L'historique affiché dans cette session sera effacé de votre navigateur."
        confirmLabel="Nouvelle discussion"
        cancelLabel="Annuler"
        danger
        onConfirm={executeResetConversation}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full flex-1 flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-6 h-6 animate-spin text-accent-link" aria-hidden="true" />
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
