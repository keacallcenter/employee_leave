export type ShiftType = '8:00 am - 2:00 pm' | '2:00 pm - 8:00 pm';

export type UserRole = 'employee' | 'admin';

export interface BalanceAdjustment {
  date: string;
  adjustedBy: string;
  previousBalance: number;
  newBalance: number;
  reason: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  empId: string;
  shift?: ShiftType;
  password?: string; // In a real app, this would be hashed
  role: UserRole;
  totalLeaves: number; // Balance
  pendingLeaves: number;
  approvedLeaves: number;
  rejectedLeaves: number;
  balanceHistory?: BalanceAdjustment[];
  mustChangePassword?: boolean;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  userName: string;
  userEmpId: string;
  shift: ShiftType;
  date: string; // ISO Date string YYYY-MM-DD
  type: 'regular' | 'emergency';
  reason?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  requestDate: string;
}

export const ADMIN_NAMES = [
  "VINAY KUMAR T K",
  "REVANA SIDDESH E",
  "VENKATESH R"
];