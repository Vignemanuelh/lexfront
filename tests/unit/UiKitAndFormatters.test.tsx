import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import React, { useState } from "react";
import {
  CivicNumberStepper,
  CivicSelect,
  ConfirmDialog,
  PaginationBar,
  PasswordInput,
  ToastProvider,
  useToast,
} from "@/components/ui";
import {
  AUDIT_EVENT_LABELS,
  ESCALATION_REASON_LABELS,
  formatBeninDateTime,
  formatCountdown,
  formatUserAgent,
  getHumanLabel,
} from "@/lib/formatters";

function SelectHarness({ options }: { options: { value: string; label: string }[] }) {
  const [val, setVal] = useState(options[0]?.value ?? "");
  return (
    <CivicSelect
      id="test-select"
      label="Motif du dossier"
      options={options}
      value={val}
      onChange={setVal}
    />
  );
}

function ToastHarness() {
  const { notify } = useToast();
  return (
    <button type="button" onClick={() => notify("Action enregistrée", "success")}>
      Notifier
    </button>
  );
}

describe("UI Kit & Formatters (Lot 6)", () => {
  it("CivicSelect téléporte le menu, trie 'Autre' en dernier, recherche sans accents et gère le clavier", async () => {
    const options = [
      { value: "AUTRE", label: "Autre motif" },
      { value: "ECOLE", label: "École & Université" },
      { value: "BANQUE", label: "Banque & Mobile Money" },
      { value: "SANTE", label: "Santé numérique" },
      { value: "PRESSE", label: "Presse en ligne" },
      { value: "ETAT", label: "État & Administration" },
      { value: "IMAGE", label: "Droit à l'image" },
      { value: "DONNEES", label: "Données personnelles" },
    ];

    render(<SelectHarness options={options} />);
    const trigger = screen.getByLabelText(/Motif du dossier/i);
    expect(trigger.tagName).toBe("BUTTON");

    fireEvent.click(trigger);
    const renderedOptions = await screen.findAllByRole("option");
    expect(renderedOptions[renderedOptions.length - 1]).toHaveTextContent("Autre motif");

    const searchInput = screen.getByPlaceholderText(/Rechercher/i);
    fireEvent.change(searchInput, { target: { value: "ecole" } });
    const filtered = await screen.findAllByRole("option");
    expect(filtered).toHaveLength(1);
    expect(filtered[0]).toHaveTextContent("École & Université");

    fireEvent.click(filtered[0]);
    expect(trigger).toHaveTextContent("École & Université");

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement ?? trigger, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
  });

  it("PasswordInput active preventAutofill et bascule aria-pressed pour afficher/masquer", () => {
    render(
      <PasswordInput
        id="pw-test"
        label="Nouveau mot de passe"
        preventAutofill
        value=""
        onChange={() => {}}
      />
    );
    const input = screen.getByLabelText(/Nouveau mot de passe/i, {
      selector: "input",
    }) as HTMLInputElement;
    expect(input.type).toBe("password");
    expect(input.readOnly).toBe(true);

    fireEvent.pointerDown(input);
    expect(input.readOnly).toBe(false);

    const toggle = screen.getByRole("button", { name: /Afficher le mot de passe/i });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toggle);
    expect(input.type).toBe("text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  it("ConfirmDialog gère Annuler et Confirmer", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open={true}
        title="Supprimer ?"
        description="Action définitive."
        confirmLabel="Oui, supprimer"
        cancelLabel="Non, annuler"
        danger
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(screen.getByText("Supprimer ?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Non, annuler" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Oui, supprimer" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("ToastProvider affiche et ferme une notification", async () => {
    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifier" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Action enregistrée");

    fireEvent.click(screen.getByRole("button", { name: /Fermer la notification/i }));
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
  });

  it("CivicNumberStepper borne la valeur entre min et max avec les boutons − et +", () => {
    const Wrapper = () => {
      const [val, setVal] = useState(5);
      return (
        <CivicNumberStepper
          id="num-test"
          label="Essais max"
          value={val}
          onChange={setVal}
          min={3}
          max={6}
          step={1}
        />
      );
    };
    render(<Wrapper />);
    const input = screen.getByLabelText(/Essais max/i, { selector: "input" }) as HTMLInputElement;
    expect(input.value).toBe("5");

    fireEvent.click(screen.getByRole("button", { name: /Augmenter Essais max/i }));
    expect(input.value).toBe("6");
    fireEvent.click(screen.getByRole("button", { name: /Augmenter Essais max/i }));
    expect(input.value).toBe("6");

    fireEvent.change(input, { target: { value: "1" } });
    fireEvent.blur(input);
    expect(input.value).toBe("3");
  });

  it("PaginationBar affiche la plage sans tiret demi-cadratin et déclenche onPageChange", () => {
    const onPageChange = vi.fn();
    render(
      <PaginationBar
        page={1}
        pageSize={10}
        totalItems={25}
        onPageChange={onPageChange}
      />
    );
    expect(screen.getByText("1-10 sur 25")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Page suivante/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("formatters formate les dates dans Africa/Porto-Novo, les libellés humains et les User-Agents", () => {
    expect(formatBeninDateTime("2026-11-09T14:15:00Z")).toContain("09/11/2026");
    expect(formatBeninDateTime("2026-11-09T14:15:00Z")).toContain("15:15");
    expect(formatCountdown(75)).toBe("01:15");
    expect(getHumanLabel(ESCALATION_REASON_LABELS, "ZONE_GRISE")).toMatch(/Zone grise/i);
    expect(getHumanLabel(AUDIT_EVENT_LABELS, "login_success")).toBe("Connexion réussie");
    expect(
      formatUserAgent(
        "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36"
      )
    ).toBe("Google Chrome sur Android");
  });
});
