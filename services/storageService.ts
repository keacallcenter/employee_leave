import { User, LeaveRequest, ADMIN_NAMES, BalanceAdjustment } from '../types';

const USERS_KEY = 'elm_users';
const LEAVES_KEY = 'elm_leaves';
const SESSION_KEY = 'elm_session';

// Initialize Admins if not present
const initializeAdmins = () => {
  let users = getUsers();
  let hasChanges = false;
  
  ADMIN_NAMES.forEach((name, index) => {
    const existingAdminIndex = users.findIndex(u => u.name === name && u.role === 'admin');

    if (existingAdminIndex === -1) {
      // Create new admin
      users.push({
        id: `admin-${index}`,
        name: name,
        email: `${name.replace(/\s/g, '').toLowerCase()}@admin.com`,
        mobile: '0000000000',
        empId: `ADMIN${index + 1}`,
        role: 'admin',
        password: 'admin123',
        totalLeaves: 0,
        pendingLeaves: 0,
        approvedLeaves: 0,
        rejectedLeaves: 0,
        mustChangePassword: true
      });
      hasChanges = true;
    }
  });

  if (hasChanges) {
    saveUsers(users);
  }
};

export const getUsers = (): User[] => {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveUsers = (users: User[]) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const deleteUser = (userId: string) => {
  const users = getUsers().filter(u => u.id !== userId);
  saveUsers(users);

  // Remove associated leaves
  const leaves = getLeaves().filter(l => l.userId !== userId);
  saveLeaves(leaves);
};

export const getLeaves = (): LeaveRequest[] => {
  const data = localStorage.getItem(LEAVES_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveLeaves = (leaves: LeaveRequest[]) => {
  localStorage.setItem(LEAVES_KEY, JSON.stringify(leaves));
};

export const getCurrentUser = (): User | null => {
  const data = localStorage.getItem(SESSION_KEY);
  return data ? JSON.parse(data) : null;
};

export const setCurrentUser = (user: User | null) => {
  if (user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
};

export const updateUserStats = (userId: string, type: 'request' | 'approve' | 'reject' | 'cancel', previousStatus: 'pending' | 'approved' = 'pending') => {
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  if (userIndex === -1) return;

  const user = users[userIndex];

  if (type === 'request') {
    user.pendingLeaves += 1;
  } else if (type === 'approve') {
    user.pendingLeaves = Math.max(0, user.pendingLeaves - 1);
    user.approvedLeaves += 1;
    user.totalLeaves = Math.max(0, user.totalLeaves - 1); // Deduct from balance
  } else if (type === 'reject') {
    user.pendingLeaves = Math.max(0, user.pendingLeaves - 1);
    user.rejectedLeaves += 1;
  } else if (type === 'cancel') {
    if (previousStatus === 'pending') {
        user.pendingLeaves = Math.max(0, user.pendingLeaves - 1);
    } else if (previousStatus === 'approved') {
        // Refund logic: Remove from approved, add back to total
        user.approvedLeaves = Math.max(0, user.approvedLeaves - 1);
        user.totalLeaves += 1; 
    }
  }

  users[userIndex] = user;
  saveUsers(users);
  
  // Update session if it's the current user
  const currentUser = getCurrentUser();
  if (currentUser && currentUser.id === userId) {
    setCurrentUser(user);
  }
};

export const updateUserBalance = (userId: string, newBalance: number, reason: string, adminName: string) => {
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  if (userIndex === -1) return;

  const user = users[userIndex];
  
  const adjustment: BalanceAdjustment = {
    date: new Date().toISOString(),
    adjustedBy: adminName,
    previousBalance: user.totalLeaves,
    newBalance: newBalance,
    reason: reason
  };

  user.totalLeaves = newBalance;
  user.balanceHistory = user.balanceHistory ? [...user.balanceHistory, adjustment] : [adjustment];

  users[userIndex] = user;
  saveUsers(users);
};

export const cancelLeaveRequest = (leaveId: string) => {
  const leaves = getLeaves();
  const leaveIndex = leaves.findIndex(l => l.id === leaveId);
  if (leaveIndex === -1) return;

  const leave = leaves[leaveIndex];
  
  // Only allow cancelling pending or approved
  if (leave.status !== 'pending' && leave.status !== 'approved') return;

  // Capture status before changing it
  const previousStatus = leave.status;

  leave.status = 'cancelled';
  leaves[leaveIndex] = leave;
  saveLeaves(leaves);
  
  // Pass previousStatus so stats update can handle refunding if approved
  updateUserStats(leave.userId, 'cancel', previousStatus);
};

export const changeUserPassword = (userId: string, newPassword: string) => {
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return;

    users[userIndex].password = newPassword;
    users[userIndex].mustChangePassword = false;
    saveUsers(users);

    const currentUser = getCurrentUser();
    if (currentUser && currentUser.id === userId) {
        setCurrentUser(users[userIndex]);
    }
};

initializeAdmins();