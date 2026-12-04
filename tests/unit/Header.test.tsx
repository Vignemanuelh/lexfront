import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import Header from "@/components/layout/Header";

describe("Header component", () => {
  it("renders LexBénin brand lockup (emblem, wordmark, flag) and Menu button", () => {
    const { container } = render(<Header />);
    expect(screen.getByRole("link", { name: /LexBénin/i })).toBeInTheDocument();
    expect(screen.getByText("Lex")).toBeInTheDocument();
    expect(screen.getByText("Bénin")).toHaveClass("text-[#0066C5]");
    expect(screen.getByRole("img", { name: "Drapeau du Bénin" })).toBeInTheDocument();
    expect(container.querySelector("header svg[viewBox='0 0 40 40']")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();
  });

  it("opens the MenuDrawer when clicking the Menu button", () => {
    render(<Header />);
    const menuBtn = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(menuBtn);

    expect(screen.getByRole("dialog", { name: /Menu principal/i })).toBeInTheDocument();
    expect(screen.getByText("Protection de la vie privée (APDP)")).toBeInTheDocument();
  });
});

