import { request } from './client';

export interface StaffLicenseOption {
  staffId: string;
  next: { target: string; days: number; gain: number; cost: number } | null;
  atPotential: boolean;
}

export interface StaffLicenseCourse {
  id: string;
  staffId: string;
  from: string;
  to: string;
  startDay: number;
  endDay: number;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  completedDay: number | null;
  results: { ovrBefore: number; ovrAfter: number; gains: Record<string, number> } | null;
}

export interface StaffLicenseOverview {
  worldDay: number;
  staff: StaffLicenseOption[];
  courses: StaffLicenseCourse[];
}

export const staffLicenseApi = {
  getCourses: (clubId: string) => request<StaffLicenseOverview>(`/clubs/${encodeURIComponent(clubId)}/staff-license-courses`),
  start: (clubId: string, staffId: string) => request<{ id: string; to: string; endDay: number; cost: number }>(
    `/clubs/${encodeURIComponent(clubId)}/staff-license-courses/${encodeURIComponent(staffId)}/start`, { method: 'POST' },
  ),
};
