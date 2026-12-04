import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import React from "react";
import ChatBubbleUser from "@/components/chat/ChatBubbleUser";
import ChatBubbleAssistant from "@/components/chat/ChatBubbleAssistant";
import ChatInputBar from "@/components/chat/ChatInputBar";
import ChatEmptyState from "@/components/chat/ChatEmptyState";
import Footer from "@/components/layout/Footer";
import { LegalQuestionResponse } from "@/lib/types";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/chat"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  useRouter: vi.fn(() => ({ push: vi.fn() })),
}));

const mockLegalResponse: LegalQuestionResponse = {
  interaction_id: "test-123",
  statut_legal: "interdit",
  articles_cites: ["Article 567 du Code du numérique"],
  explication_vulgarisee:
    "La diffusion de la photo d'un tiers sans son accord écrit préalable est punie par la loi.",
  conseil_pratique: "Demandez toujours un accord écrit.",
  avertissement_legal: "Ne remplace pas un avocat.",
  necessite_escalade: false,
};

describe("Chat components (America.gov style)", () => {
  describe("ChatBubbleUser", () => {
    it("renders user message in right-aligned bubble", () => {
      render(<ChatBubbleUser content="Est-ce légal de publier cette photo ?" />);
      const bubble = screen.getByTestId("chat-bubble-user");
      expect(bubble).toBeInTheDocument();
      expect(bubble.textContent).toContain("Est-ce légal de publier cette photo ?");
    });

    it("renders playable VoiceNotePlayer for user audio notes and toggles Play/Pause", async () => {
      const playSpy = vi
        .spyOn(window.HTMLMediaElement.prototype, "play")
        .mockResolvedValue(undefined);
      const pauseSpy = vi
        .spyOn(window.HTMLMediaElement.prototype, "pause")
        .mockImplementation(() => {});

      render(
        <ChatBubbleUser
          content=""
          mediaType="audio"
          mediaPreviewUrl="blob:http://localhost/voice-note"
          mediaName="Note vocale"
        />
      );

      expect(screen.getByTestId("voice-note-player")).toBeInTheDocument();
      const playBtn = screen.getByRole("button", { name: /Lire la note vocale/i });
      fireEvent.click(playBtn);

      expect(playSpy).toHaveBeenCalledTimes(1);
      const pauseBtn = await screen.findByRole("button", {
        name: /Mettre en pause la note vocale/i,
      });
      fireEvent.click(pauseBtn);
      expect(pauseSpy).toHaveBeenCalledTimes(1);

      playSpy.mockRestore();
      pauseSpy.mockRestore();
    });
  });

  describe("ChatBubbleAssistant", () => {
    it("renders explanation text and action buttons", () => {
      render(
        <ChatBubbleAssistant
          content={mockLegalResponse.explication_vulgarisee}
          legalResponse={mockLegalResponse}
        />
      );

      const assistantBubble = screen.getByTestId("chat-bubble-assistant");
      expect(assistantBubble).toBeInTheDocument();
      expect(
        screen.getByText(/La diffusion de la photo d'un tiers sans son accord/i)
      ).toBeInTheDocument();

      // Action buttons
      expect(screen.getByRole("button", { name: /Réponse utile/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Réponse peu claire/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Copier la réponse/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Écouter la réponse/i })).toBeInTheDocument();
    });

    it("renders legal status badge and article box", () => {
      render(
        <ChatBubbleAssistant
          content={mockLegalResponse.explication_vulgarisee}
          legalResponse={mockLegalResponse}
        />
      );

      expect(screen.getByTestId("verdict-badge")).toHaveTextContent(/Interdit/i);
      expect(screen.getByTestId("law-article-box")).toBeInTheDocument();
      expect(screen.getByTestId("legal-disclaimer")).toHaveTextContent(
        "Ne remplace pas un avocat."
      );
    });

    it("passes original userQuestion in escalation link rather than explanation body", () => {
      const userQuestion = "Est-ce légal de publier une capture WhatsApp ?";
      render(
        <ChatBubbleAssistant
          content={mockLegalResponse.explication_vulgarisee}
          userQuestion={userQuestion}
          legalResponse={{ ...mockLegalResponse, necessite_escalade: true }}
        />
      );

      const escalationLink = screen.getByRole("link", { name: /Parler à un juriste/i });
      expect(escalationLink).toHaveAttribute(
        "href",
        `/escalade?interaction_id=test-123&q=${encodeURIComponent(userQuestion)}`
      );
    });

    it("renders matched official source excerpt, extra cited articles, and practical advice even when articles_cites is empty", () => {
      const responseWithSources: LegalQuestionResponse = {
        ...mockLegalResponse,
        articles_cites: ["Article 491", "Article 627"],
        sources: [
          {
            article_number: "Article 491",
            structure_title: "Livre IV — Cryptologie",
            content: "La fourniture ou l'utilisation de moyens de cryptologie est encadrée.",
            relevance_score: 0.92,
          },
        ],
      };

      const { rerender } = render(
        <ChatBubbleAssistant
          content={responseWithSources.explication_vulgarisee}
          legalResponse={responseWithSources}
        />
      );

      expect(screen.getByTestId("law-article-box")).toHaveTextContent(
        "La fourniture ou l'utilisation de moyens de cryptologie est encadrée."
      );
      expect(screen.getByText("Article 627")).toBeInTheDocument();
      expect(screen.getByTestId("practical-advice")).toHaveTextContent(
        "Demandez toujours un accord écrit."
      );

      rerender(
        <ChatBubbleAssistant
          content="Cas ambigu."
          legalResponse={{
            ...mockLegalResponse,
            statut_legal: "zone grise",
            articles_cites: [],
            necessite_escalade: true,
            extracted_content: "Transcription vocale sur un litige SaaS",
          }}
        />
      );

      expect(screen.queryByTestId("law-article-box")).not.toBeInTheDocument();
      expect(screen.getByTestId("practical-advice")).toHaveTextContent(
        "Demandez toujours un accord écrit."
      );
      expect(screen.getByRole("link", { name: /Parler à un juriste/i })).toHaveAttribute(
        "href",
        `/escalade?interaction_id=test-123&q=${encodeURIComponent("Transcription vocale sur un litige SaaS")}`
      );
    });

    it("renders conversational greeting without verdict badge, escalation card or disclaimer, and handles suggestion click", () => {
      const handleSelectSuggestion = vi.fn();
      const convResponse: LegalQuestionResponse = {
        interaction_id: "conv-123",
        response_kind: "conversational",
        statut_legal: null,
        articles_cites: [],
        explication_vulgarisee: "Bonjour ! Je suis LexBénin, votre assistant juridique.",
        conseil_pratique: "",
        avertissement_legal: "",
        necessite_escalade: false,
        sources: [],
        suggestions: [
          "Puis-je publier une photo sans accord ?",
          "Est-il légal d'enregistrer un appel ?",
        ],
      };

      render(
        <ChatBubbleAssistant
          content={convResponse.explication_vulgarisee}
          legalResponse={convResponse}
          onSelectSuggestion={handleSelectSuggestion}
        />
      );

      expect(
        screen.getByText(/Bonjour ! Je suis LexBénin, votre assistant juridique\./i)
      ).toBeInTheDocument();
      expect(screen.queryByTestId("verdict-badge")).not.toBeInTheDocument();
      expect(screen.queryByTestId("law-article-box")).not.toBeInTheDocument();
      expect(screen.queryByTestId("practical-advice")).not.toBeInTheDocument();
      expect(screen.queryByTestId("legal-disclaimer")).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /Parler à un juriste/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Réponse utile/i })).not.toBeInTheDocument();

      const suggestionsBox = screen.getByTestId("conversational-suggestions");
      expect(suggestionsBox).toBeInTheDocument();
      const suggestionBtn = screen.getByRole("button", {
        name: /Puis-je publier une photo sans accord \?/i,
      });
      fireEvent.click(suggestionBtn);
      expect(handleSelectSuggestion).toHaveBeenCalledWith(
        "Puis-je publier une photo sans accord ?"
      );
    });

    it("renders cited articles collapsed by default and toggles expand/collapse independently", () => {
      const multiArticleResp: LegalQuestionResponse = {
        ...mockLegalResponse,
        articles_cites: ["Article 390", "Article 391", "Article 627"],
        sources: [
          {
            article_number: "Article 390",
            structure_title: "Livre V — Consentement",
            content: "Dans les cas où le traitement repose sur le consentement...",
            relevance_score: 0.96,
          },
          {
            article_number: "Article 391",
            structure_title: "Livre V — Retrait",
            content: "La personne concernée a le droit de retirer son consentement.",
            relevance_score: 0.89,
          },
        ],
      };

      render(
        <ChatBubbleAssistant
          content="Le consentement doit être explicite."
          legalResponse={multiArticleResp}
        />
      );

      const primaryBox = screen.getByTestId("law-article-box");
      const extraBox = screen.getByTestId("law-article-box-extra-1");
      expect(primaryBox).not.toHaveAttribute("open");
      expect(extraBox).not.toHaveAttribute("open");
      expect(screen.getByText("Article 627")).toBeInTheDocument();

      const primarySummary = primaryBox.querySelector("summary");
      expect(primarySummary).not.toBeNull();
      fireEvent.click(primarySummary!);

      expect(primaryBox).toHaveAttribute("open");
      expect(extraBox).not.toHaveAttribute("open");

      const extraSummary = extraBox.querySelector("summary");
      fireEvent.click(extraSummary!);
      expect(extraBox).toHaveAttribute("open");

      fireEvent.click(primarySummary!);
      expect(primaryBox).not.toHaveAttribute("open");
      expect(extraBox).toHaveAttribute("open");
    });
  });

  describe("ChatInputBar", () => {
    it("renders input field, micro-privacy link, sticky bottom dock, and submits query", () => {
      const handleSend = vi.fn();
      render(<ChatInputBar onSend={handleSend} />);

      expect(screen.getByTestId("chat-input-bar-dock")).toHaveClass("sticky", "bottom-0");
      expect(
        screen.getByPlaceholderText(/Posez votre question sur le Code du numérique\.\.\./i)
      ).toBeInTheDocument();
      expect(screen.getByText(/Vie privée protégée \(APDP\)/i)).toBeInTheDocument();

      const input = screen.getByPlaceholderText(/Posez votre question sur le Code du numérique\.\.\./i);
      fireEvent.change(input, { target: { value: "Quels sont mes droits ?" } });

      const sendBtn = screen.getByRole("button", { name: /Envoyer/i });
      fireEvent.click(sendBtn);

      expect(handleSend).toHaveBeenCalledWith("Quels sont mes droits ?");
    });
  });

  describe("ChatEmptyState", () => {
    it("renders welcoming greeting and starter prompts", () => {
      const handleSelect = vi.fn();
      render(<ChatEmptyState onSelectPrompt={handleSelect} />);

      expect(screen.getByText(/Bonjour\. Je suis LexBénin\./i)).toBeInTheDocument();

      const promptBtn = screen.getByRole("button", {
        name: /Est-ce légal d'enregistrer une conversation téléphonique au Bénin \?/i,
      });
      fireEvent.click(promptBtn);

      expect(handleSelect).toHaveBeenCalledWith(
        "Est-ce légal d'enregistrer une conversation téléphonique au Bénin ?"
      );
    });
  });

  describe("Footer on /chat", () => {
    it("returns null on /chat route", () => {
      const { container } = render(<Footer />);
      expect(container.firstChild).toBeNull();
    });
  });
});
