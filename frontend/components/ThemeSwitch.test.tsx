import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ThemeSwitch, { THEME_KEY } from "./ThemeSwitch";

afterEach(() => {
  delete document.documentElement.dataset.theme;
  window.localStorage.clear();
});

describe("ThemeSwitch", () => {
  it("shows an icon and an accessible name", () => {
    const { container } = render(<ThemeSwitch />);
    expect(
      screen.getByRole("button", { name: "Switch to dark mode" })
    ).toBeInTheDocument();
    expect(container.querySelector('svg[data-icon="moon"]')).not.toBeNull();
  });

  it("switches both ways and remembers the choice", () => {
    const { container } = render(<ThemeSwitch />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(container.querySelector('svg[data-icon="sun"]')).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("light");
  });

  it("starts from the theme already applied to the page", () => {
    document.documentElement.dataset.theme = "dark";
    render(<ThemeSwitch />);
    expect(
      screen.getByRole("button", { name: "Switch to light mode" })
    ).toBeInTheDocument();
  });
});
