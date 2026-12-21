import React from "react";
import { Mic, Image as ImageIcon } from "lucide-react";
import { formatBeninTime } from "@/lib/formatters";
import VoiceNotePlayer from "./VoiceNotePlayer";

export interface ChatBubbleUserProps {
  content: string;
  mediaType?: "audio" | "image";
  mediaPreviewUrl?: string;
  mediaName?: string;
  createdAt?: string;
}

/**
 * ChatBubbleUser : bulle de message usager sobre conforme à DESIGN.md.
 * Alignée à droite avec fond doux sémantique (surface-subtle / card-elevated).
 */
export default function ChatBubbleUser({
  content,
  mediaType,
  mediaPreviewUrl,
  mediaName,
  createdAt,
}: ChatBubbleUserProps) {
  const formattedTime = createdAt ? formatBeninTime(createdAt) : "";

  return (
    <div className="w-full flex flex-col items-end mb-6 lex-slide-up">
      <div
        data-testid="chat-bubble-user"
        className="max-w-[88%] sm:max-w-[75%] rounded-2xl sm:rounded-3xl rounded-tr-md px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base font-sans font-normal text-ink bg-[#EFECE6] dark:bg-card-elevated border border-transparent dark:border-line shadow-xs flex flex-col gap-2"
      >
        {mediaType === "audio" &&
          (mediaPreviewUrl ? (
            <VoiceNotePlayer
              src={mediaPreviewUrl}
              label={mediaName || "Note vocale"}
            />
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium w-fit">
              <Mic className="w-3.5 h-3.5 text-accent-link" aria-hidden="true" />
              <span>Note vocale usager {mediaName ? `(${mediaName})` : ""}</span>
            </div>
          ))}

        {mediaType === "image" && (
          <div className="flex flex-col gap-1.5">
            {mediaPreviewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={mediaPreviewUrl}
                alt="Capture citoyenne"
                className="max-h-48 rounded-lg object-contain bg-black/10 dark:bg-black/30 border border-line"
              />
            )}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium w-fit">
              <ImageIcon className="w-3.5 h-3.5 text-accent-link" aria-hidden="true" />
              <span className="truncate max-w-[200px]">{mediaName || "Capture d'écran"}</span>
            </div>
          </div>
        )}

        {content && <p className="leading-relaxed whitespace-pre-line">{content}</p>}
      </div>

      {formattedTime && (
        <span className="text-[11px] font-mono tabular-nums text-ink-subtle mt-1 px-1">
          {formattedTime}
        </span>
      )}
    </div>
  );
}
