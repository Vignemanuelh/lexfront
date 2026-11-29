import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import ChatBubbleAssistant from "@/components/chat/ChatBubbleAssistant";

const submitFeedbackMock = vi.fn();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    submitFeedback: (...args: unknown[]) => submitFeedbackMock(...args),
  };
});

describe("Propagation de interaction_token depuis le chat citoyen", () => {
  beforeEach(() => {
    submitFeedbackMock.mockReset();
    submitFeedbackMock.mockResolvedValue({ status: "ok", message: "Merci" });
  });

  it("transmet feedback_token à submitFeedback et token sur le lien /escalade", async () => {
    render(
      <ChatBubbleAssistant
        content="Réponse juridique détaillée"
        userQuestion="Puis-je enregistrer un appel ?"
        legalResponse={{
          interaction_id: "inter-123",
          interaction_token: "sig-tok-abc",
          statut_legal: "zone grise",
          articles_cites: ["Article 566"],
          explication_vulgarisee: "Situation nécessitant analyse.",
          conseil_pratique: "Demandez avis.",
          avertissement_legal: "Information préventive uniquement.",
          necessite_escalade: true,
        }}
      />
    );

    const escaladeLink = screen.getByRole("link", { name: /Parler à un juriste/i });
    const href = escaladeLink.getAttribute("href") || "";
    expect(href).toContain("interaction_id=inter-123");
    expect(href).toContain("token=sig-tok-abc");

    const upButton = screen.getByRole("button", { name: /Réponse utile/i });
    fireEvent.click(upButton);

    await waitFor(() =>
      expect(submitFeedbackMock).toHaveBeenCalledWith({
        interaction_id: "inter-123",
        feedback_token: "sig-tok-abc",
        rating: 1,
      })
    );
  });
});
