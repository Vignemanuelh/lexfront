import { describe, it, expect, vi, afterEach } from "vitest";
import { askLegalQuestionMultimodal, askLegalQuestionStream } from "@/lib/api";

describe("askLegalQuestionMultimodal error and prompt fallback", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("throws backend error detail instead of returning fake mock when media analysis fails without textPrompt", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 503,
        json: async () => ({
          detail: "Le service d'analyse multimodale est temporairement surchargé.",
        }),
      })) as unknown as typeof fetch
    );

    const file = new File(["png"], "capture.png", { type: "image/png" });
    await expect(askLegalQuestionMultimodal(file, "", "WEB")).rejects.toThrow(
      /temporairement surchargé/i
    );
  });

  it("falls back to asking the user's actual textPrompt rather than fabricated OCR text", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({ detail: "OCR indisponible" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          interaction_id: "int-1",
          statut_legal: "interdit",
          articles_cites: ["Article 552"],
          explication_vulgarisee: "Réponse basée sur la question écrite.",
          conseil_pratique: "Conservez les captures.",
          avertissement_legal: "Outil informatif.",
          necessite_escalade: false,
        }),
      });

    vi.stubGlobal("fetch", fetchMock as unknown as typeof fetch);

    const file = new File(["png"], "capture.png", { type: "image/png" });
    const res = await askLegalQuestionMultimodal(file, "Est-ce du chantage ?", "WEB");

    expect(res.explication_vulgarisee).toBe("Réponse basée sur la question écrite.");
    const secondBody = JSON.parse(fetchMock.mock.calls[1][1].body as string);
    expect(secondBody.question).toBe("Est-ce du chantage ?");
    expect(secondBody.question).not.toContain("150.000 FCFA");
  });

  it("surfaces HTTP 429 rate-limit errors directly without triggering extra fallback calls", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({
        detail: "Trop de requêtes. Veuillez patienter avant de réessayer.",
      }),
    });
    vi.stubGlobal("fetch", fetchMock as unknown as typeof fetch);

    const file = new File(["png"], "capture.png", { type: "image/png" });
    await expect(askLegalQuestionMultimodal(file, "Est-ce légal ?", "WEB")).rejects.toThrow(
      /Trop de requêtes/i
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const onError = vi.fn();
    await askLegalQuestionStream({ question: "Bonjour", channel: "WEB" }, { onError });
    expect(onError).toHaveBeenCalledWith("Trop de requêtes. Veuillez patienter avant de réessayer.");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("forwards conversation history on streaming and multimodal requests", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(
              new TextEncoder().encode(
                'data: {"type":"complete","response":{"interaction_id":"i2","response_kind":"legal_analysis","statut_legal":"interdit","articles_cites":["Article 552"],"explication_vulgarisee":"Oui.","conseil_pratique":"Stop.","avertissement_legal":"Info.","necessite_escalade":false}}\n\n'
              )
            );
            controller.close();
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          interaction_id: "i3",
          statut_legal: "interdit",
          articles_cites: ["Article 552"],
          explication_vulgarisee: "Analyse multimodale.",
          conseil_pratique: "Prudence.",
          avertissement_legal: "Info.",
          necessite_escalade: false,
          detected_media_type: "image",
        }),
      });
    vi.stubGlobal("fetch", fetchMock as unknown as typeof fetch);

    const history = [
      { role: "user" as const, content: "Puis-je poster sa photo ?", articles_cites: [] },
      {
        role: "assistant" as const,
        content: "Non, sans accord c'est interdit.",
        articles_cites: ["Article 552"],
      },
    ];

    const onComplete = vi.fn();
    await askLegalQuestionStream(
      { question: "Et si je la supprime après ?", channel: "WEB", history },
      { onComplete }
    );
    const streamBody = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(streamBody.history).toEqual(history);
    expect(onComplete).toHaveBeenCalledTimes(1);

    const file = new File(["png"], "capture.png", { type: "image/png" });
    await askLegalQuestionMultimodal(file, "Et ceci ?", "WEB", history);
    const formData = fetchMock.mock.calls[1][1].body as FormData;
    expect(JSON.parse(String(formData.get("history_json")))).toEqual(history);
  });
});
