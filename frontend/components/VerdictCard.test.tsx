import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import VerdictCard from "./VerdictCard";

describe("VerdictCard", () => {
  it("renders safe text for a safe verdict", () => {
    render(<VerdictCard verdict="safe" riskScore={10} />);
    expect(screen.getByText("Looks safe so far")).toBeInTheDocument();
    expect(screen.getByText("Risk score 10 out of 100")).toBeInTheDocument();
  });

  it("renders careful text for a suspicious verdict", () => {
    render(<VerdictCard verdict="suspicious" riskScore={45} />);
    expect(screen.getByText("Be careful")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Risk score" });
    expect(bar).toHaveAttribute("aria-valuenow", "45");
  });

  it("renders scam text for a dangerous verdict", () => {
    render(<VerdictCard verdict="dangerous" riskScore={85} />);
    expect(screen.getByText("Likely a scam")).toBeInTheDocument();
    expect(screen.getByText("Risk score 85 out of 100")).toBeInTheDocument();
  });

  it("shows no score for a link that could not be checked", () => {
    render(<VerdictCard verdict="unknown" riskScore={0} />);
    expect(screen.getByText("Could not check this link")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.queryByText(/out of 100/)).not.toBeInTheDocument();
  });

  it("does not rely on color alone: icon and text are always present", () => {
    const { container } = render(
      <VerdictCard verdict="dangerous" riskScore={85} />
    );
    // Icon glyph plus heading text plus an accessible progressbar label.
    expect(container.querySelector(".verdict-icon svg path")).not.toBeNull();
    expect(screen.getByText("Likely a scam")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Risk score" })
    ).toHaveAccessibleName();
  });
});
