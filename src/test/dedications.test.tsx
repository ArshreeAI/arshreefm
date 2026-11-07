import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FMProvider } from "@/lib/fm-store";
import { Route } from "@/routes/index";

const Home = Route.options.component!;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

function renderHome() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <FMProvider>
        <Home />
      </FMProvider>
    </QueryClientProvider>,
  );
}

describe("Live Dedication Stream", () => {
  it("shows pre-populated placeholder dedications", () => {
    renderHome();
    expect(screen.getByText("Live Dedication Stream")).toBeInTheDocument();
    expect(screen.getByText(/Amit dedicated/)).toBeInTheDocument();
    expect(screen.getByText(/Priya dedicated/)).toBeInTheDocument();
  });

  it("adds a submitted dedication to the top of the stream immediately", () => {
    renderHome();
    fireEvent.change(screen.getByPlaceholderText("Your name"), { target: { value: "Ravi" } });
    fireEvent.change(screen.getByPlaceholderText("Dedicated to"), { target: { value: "Meera" } });
    fireEvent.change(screen.getByPlaceholderText("Personal message"), { target: { value: "All the best!" } });
    fireEvent.change(screen.getByDisplayValue("Choose a song"), { target: { value: "Golden Hour" } });
    fireEvent.click(screen.getByRole("button", { name: "Send Dedication" }));

    const items = screen.getAllByText(/dedicated/);
    expect(items[0]).toHaveTextContent("Ravi dedicated");
    expect(items[0]).toHaveTextContent("Golden Hour");
    expect(items[0]).toHaveTextContent("Meera");
    expect(screen.getByText("Dedication Request Submitted Successfully!")).toBeInTheDocument();
  });
});
