import { render, screen, fireEvent } from "@testing-library/react";
import { UserProfileMenu } from "../UserProfileMenu";

// Mock the auth context
jest.mock("@/lib/auth/AuthContext", () => ({
  useAuth: () => ({
    logout: jest.fn(),
  }),
}));

describe("UserProfileMenu", () => {
  const mockUser = {
    displayName: "John Doe",
  };

  it("renders user display name", () => {
    render(<UserProfileMenu currentUser={mockUser} />);
    expect(screen.getByText("John Doe")).toBeInTheDocument();
  });

  it("renders user initials in avatar", () => {
    render(<UserProfileMenu currentUser={mockUser} />);
    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("shows dropdown menu when clicked", () => {
    render(<UserProfileMenu currentUser={mockUser} />);

    const menuButton = screen.getByRole("button", { name: /user menu/i });
    fireEvent.click(menuButton);

    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("has correct aria-expanded attribute", () => {
    render(<UserProfileMenu currentUser={mockUser} />);

    const menuButton = screen.getByRole("button", { name: /user menu/i });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
  });

  it("renders fallback when user is null", () => {
    render(<UserProfileMenu currentUser={null} />);
    expect(screen.getByText("User")).toBeInTheDocument();
  });
});
