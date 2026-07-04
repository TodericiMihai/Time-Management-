import { render, screen, fireEvent } from "@testing-library/react";
import RequestsTable from "../employee/RequestsTable";
import { OvertimeRequest } from "@/types/overtime-request";

describe("RequestsTable", () => {
  const mockRequests: OvertimeRequest[] = [
    {
      id: 1,
      requesterId: 1,
      projectId: "PROJ-001",
      projectName: "Test Project",
      userReason: "Testing overtime",
      estimatedHours: 8,
      actualHours: 10,
      status: "Draft",
      requestedAt: "2024-01-15T10:00:00Z",
      lastUpdatedAt: "2024-01-15T12:00:00Z",
      pm: null,
      gm: null,
      pmDecisionAt: null,
      gmDecisionAt: null,
      pmReason: null,
      gmReason: null,
    },
    {
      id: 2,
      requesterId: 1,
      projectId: "PROJ-002",
      projectName: "Another Project",
      userReason: "More overtime",
      estimatedHours: 4,
      actualHours: null,
      status: "PendingPM",
      requestedAt: "2024-01-16T10:00:00Z",
      lastUpdatedAt: "2024-01-16T12:00:00Z",
      pm: { id: 2, displayName: "Jane Smith" },
      gm: null,
      pmDecisionAt: null,
      gmDecisionAt: null,
      pmReason: null,
      gmReason: null,
    },
  ];

  const mockOnViewRequest = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders table with requests", () => {
    render(
      <RequestsTable requests={mockRequests} onViewRequest={mockOnViewRequest} />
    );

    expect(screen.getByText("Test Project")).toBeInTheDocument();
    expect(screen.getByText("Another Project")).toBeInTheDocument();
  });

  it("displays empty state when no requests", () => {
    render(<RequestsTable requests={[]} onViewRequest={mockOnViewRequest} />);

    expect(screen.getByText("noRequests")).toBeInTheDocument();
  });

  it("calls onViewRequest when view button is clicked", () => {
    render(
      <RequestsTable requests={mockRequests} onViewRequest={mockOnViewRequest} />
    );

    const viewButtons = screen.getAllByRole("button", { name: /view/i });
    fireEvent.click(viewButtons[0]);

    expect(mockOnViewRequest).toHaveBeenCalledWith(mockRequests[0]);
  });

  it("displays estimated hours correctly", () => {
    render(
      <RequestsTable requests={mockRequests} onViewRequest={mockOnViewRequest} />
    );

    expect(screen.getByText("8.0")).toBeInTheDocument();
    expect(screen.getByText("4.0")).toBeInTheDocument();
  });

  it("displays actual hours or dash when null", () => {
    render(
      <RequestsTable requests={mockRequests} onViewRequest={mockOnViewRequest} />
    );

    expect(screen.getByText("10.0")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("has proper accessibility attributes on table", () => {
    render(
      <RequestsTable requests={mockRequests} onViewRequest={mockOnViewRequest} />
    );

    const table = screen.getByRole("table");
    expect(table).toHaveAttribute("aria-label", "Overtime requests");
  });

  it("view buttons have descriptive aria-labels", () => {
    render(
      <RequestsTable requests={mockRequests} onViewRequest={mockOnViewRequest} />
    );

    expect(
      screen.getByRole("button", { name: /view request #1/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /view request #2/i })
    ).toBeInTheDocument();
  });
});
