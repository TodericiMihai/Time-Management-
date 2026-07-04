import { apiClient } from "./client";

export interface User {
  id: number;
  displayName: string;
  email: string;
  role: string;
  canAccessStatistics: boolean;
  canFinalApproveOvertime: boolean;
}

// Get a single user by ID
export async function getUserById(id: number): Promise<User> {
  return apiClient.get<User>(`/Users/${id}`);
}

// Get all users
export async function getUsers(): Promise<User[]> {
  return apiClient.get<User[]>("/Users");
}

// Get all active users with GM role (for overtime request GM selection)
export async function getGMUsers(): Promise<User[]> {
  return apiClient.get<User[]>("/Users/gm-users");
}
