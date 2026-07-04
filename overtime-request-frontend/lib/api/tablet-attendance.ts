const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api";

export interface EmployeeAttendanceStatus {
  userId: number;
  displayName: string;
  isSignedIn: boolean;
  activeAttendanceId: number | null;
  signedInAt: string | null;
}

export interface TabletAttendanceRecord {
  id: number;
  userId: number;
  userName: string;
  startTime: string;
  endTime: string | null;
  observations: string | null;
  signInObservations: string | null;
}

async function tabletFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }

  return res.json();
}

export async function getEmployeeStatuses(): Promise<EmployeeAttendanceStatus[]> {
  return tabletFetch<EmployeeAttendanceStatus[]>("/tablet-attendance/employees");
}

export async function signIn(
  userId: number,
  customStartTime?: string,
  signInObservations?: string
): Promise<TabletAttendanceRecord> {
  return tabletFetch<TabletAttendanceRecord>(`/tablet-attendance/sign-in/${userId}`, {
    method: "POST",
    body: JSON.stringify({
      customStartTime: customStartTime || null,
      signInObservations: signInObservations || null,
    }),
  });
}

export async function signOut(
  attendanceId: number,
  observations?: string,
  customEndTime?: string
): Promise<TabletAttendanceRecord> {
  return tabletFetch<TabletAttendanceRecord>(
    `/tablet-attendance/sign-out/${attendanceId}`,
    {
      method: "POST",
      body: JSON.stringify({
        observations: observations || null,
        customEndTime: customEndTime || null,
      }),
    }
  );
}
