import React, { useState, useEffect, useRef } from 'react';
import { User, LeaveRequest } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Calendar, Clock, CheckCircle, XCircle, Ban, Trash2, Users, RefreshCw, Briefcase, TrendingUp } from 'lucide-react';
import { cancelLeaveRequest, getLeaves, getUsers } from '../services/storageService';
import { sendUpcomingLeaveReminder } from '../services/emailService';
import { Button } from './Button';
import { isSameDay, addDays, format } from 'date-fns';

const parseISO = (str: string) => {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const startOfDay = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

interface Props {
  user: User;
  leaves: LeaveRequest[];
}

export const EmployeeDashboard: React.FC<Props> = ({ user: initialUser, leaves: initialLeaves }) => {
  const [user, setUser] = useState(initialUser);
  const [leaves, setLeaves] = useState(initialLeaves);
  const [toast, setToast] = useState<string | null>(null);
  const hasCheckedReminders = useRef(false);

  useEffect(() => {
    setUser(initialUser);
    setLeaves(initialLeaves);
  }, [initialUser, initialLeaves]);

  useEffect(() => {
    if (!hasCheckedReminders.current) {
        checkUpcomingLeaves();
        hasCheckedReminders.current = true;
    }
  }, [leaves]);

  const checkUpcomingLeaves = () => {
    const tomorrow = addDays(new Date(), 1);
    const upcomingLeaves = leaves.filter(l => 
        l.userId === user.id && 
        l.status === 'approved' &&
        isSameDay(parseISO(l.date), tomorrow)
    );
    upcomingLeaves.forEach(leave => {
        sendUpcomingLeaveReminder(leave, user);
    });
  };

  const refreshData = () => {
    const updatedLeaves = getLeaves();
    const updatedUsers = getUsers();
    const updatedUser = updatedUsers.find(u => u.id === user.id) || user;
    setLeaves(updatedLeaves);
    setUser(updatedUser);
  };

  const handleCancel = (leave: LeaveRequest) => {
    const isApproved = leave.status === 'approved';
    const message = isApproved 
        ? "Cancel this APPROVED leave? Your balance will be refunded." 
        : "Cancel this leave request?";

    if (window.confirm(message)) {
      cancelLeaveRequest(leave.id);
      refreshData();
      setToast(isApproved ? "Refund processed successfully." : "Request cancelled.");
      setTimeout(() => setToast(null), 3000);
    }
  };

  const data = [
    { name: 'Pending', value: user.pendingLeaves, color: '#f59e0b' },
    { name: 'Approved', value: user.approvedLeaves, color: '#10b981' },
    { name: 'Rejected', value: user.rejectedLeaves, color: '#ef4444' },
    { name: 'Balance', value: user.totalLeaves, color: '#6366f1' },
  ];

  const today = startOfDay(new Date());
  const isFutureOrToday = (dateStr: string) => {
      const d = parseISO(dateStr);
      return d >= today;
  };

  const allUpcomingLeaves = leaves
    .filter(l => (l.status === 'approved' || l.status === 'pending') && isFutureOrToday(l.date))
    .sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime())
    .slice(0, 50);

  const StatCard = ({ title, value, icon: Icon, colorClass, bgClass }: any) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow flex flex-col justify-between h-full">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${bgClass}`}>
            <Icon className={`w-6 h-6 ${colorClass}`} />
        </div>
        {title === 'Total Balance' && <span className="text-xs font-semibold bg-gray-100 text-gray-500 px-2 py-1 rounded-md">Days</span>}
      </div>
      <div>
        <h3 className="text-3xl font-bold text-gray-800 tracking-tight">{value}</h3>
        <p className="text-sm font-medium text-gray-500 mt-1">{title}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in relative">
      {toast && (
        <div className="fixed top-6 right-6 bg-gray-900 text-white px-6 py-3 rounded-xl shadow-2xl z-50 flex items-center gap-3 animate-slide-in">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <span className="font-medium">{toast}</span>
        </div>
      )}

      <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Overview</h2>
            <p className="text-gray-500 text-sm">Welcome back, track your leave activity.</p>
          </div>
          <Button variant="secondary" onClick={refreshData} className="text-xs flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5" /> <span>Sync Data</span>
          </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Balance" value={user.totalLeaves} icon={Briefcase} colorClass="text-indigo-600" bgClass="bg-indigo-50" />
        <StatCard title="Pending Requests" value={user.pendingLeaves} icon={Clock} colorClass="text-amber-600" bgClass="bg-amber-50" />
        <StatCard title="Approved Leaves" value={user.approvedLeaves} icon={CheckCircle} colorClass="text-green-600" bgClass="bg-green-50" />
        <StatCard title="Rejected" value={user.rejectedLeaves} icon={XCircle} colorClass="text-red-600" bgClass="bg-red-50" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Statistics Chart */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-[420px] lg:col-span-1 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="w-5 h-5 text-gray-400" />
              <h3 className="text-lg font-bold text-gray-800">Leave Analytics</h3>
          </div>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={90}
                    paddingAngle={6}
                    dataKey="value"
                    cornerRadius={6}
                >
                    {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                    ))}
                </Pie>
                <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                    itemStyle={{ fontWeight: 600, color: '#374151' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* User's Recent Activity */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-[420px] flex flex-col lg:col-span-1">
          <div className="flex items-center gap-2 mb-6">
              <Clock className="w-5 h-5 text-gray-400" />
              <h3 className="text-lg font-bold text-gray-800">Your Recent Activity</h3>
          </div>
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {leaves.filter(l => l.userId === user.id).length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                  <Briefcase className="w-10 h-10 mb-2 opacity-20" />
                  <p>No leave history.</p>
              </div>
            ) : (
              leaves
                .filter(l => l.userId === user.id)
                .sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime())
                .map((leave) => (
                  <div key={leave.id} className="group p-4 bg-gray-50 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-gray-900">{format(parseISO(leave.date), 'MMM dd, yyyy')}</p>
                        <p className="text-xs font-medium text-gray-500 mt-0.5">{leave.shift}</p>
                      </div>
                       <span className={`px-2.5 py-1 text-[10px] uppercase font-bold tracking-wide rounded-full ${
                        leave.status === 'approved' ? 'bg-green-100 text-green-700' :
                        leave.status === 'rejected' ? 'bg-red-100 text-red-700' :
                        leave.status === 'cancelled' ? 'bg-gray-200 text-gray-600' :
                        'bg-amber-100 text-amber-700'
                        }`}>
                        {leave.status}
                        </span>
                    </div>
                    
                    <div className="flex justify-between items-center mt-3">
                        <span className="text-xs text-gray-500 font-medium">
                            {leave.type === 'emergency' ? '🚨 Emergency' : '📅 Regular Request'}
                        </span>
                        
                        {(leave.status === 'pending' || (leave.status === 'approved' && isFutureOrToday(leave.date))) && (
                            <button 
                                onClick={() => handleCancel(leave)}
                                className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 ${
                                    leave.status === 'approved' 
                                    ? 'text-red-600 bg-red-50 hover:bg-red-100' 
                                    : 'text-gray-500 hover:bg-white hover:shadow-sm'
                                }`}
                            >
                                <Trash2 className="w-3.5 h-3.5"/>
                                <span className="text-xs font-semibold">
                                    {leave.status === 'approved' ? 'Refund' : 'Cancel'}
                                </span>
                            </button>
                        )}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>

        {/* Global Activity */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-[420px] flex flex-col lg:col-span-1">
          <div className="flex items-center gap-2 mb-6">
              <Users className="w-5 h-5 text-gray-400" />
              <h3 className="text-lg font-bold text-gray-800">Team Schedule</h3>
          </div>
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {allUpcomingLeaves.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-gray-400">
                  <Calendar className="w-10 h-10 mb-2 opacity-20" />
                  <p>No upcoming leaves.</p>
              </div>
            ) : (
              allUpcomingLeaves.map((leave) => {
                  const isMe = leave.userId === user.id;
                  return (
                    <div key={leave.id} className={`flex flex-col p-4 rounded-xl border transition-all ${
                        leave.status === 'approved' ? 'bg-indigo-50/50 border-indigo-100' : 'bg-amber-50/50 border-amber-100'
                    } ${isMe ? 'ring-1 ring-offset-2 ring-indigo-500' : ''}`}>
                        <div className="flex justify-between items-start mb-1">
                            <div className="flex items-center gap-2">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                                     leave.status === 'approved' ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-700'
                                }`}>
                                    {leave.userName.charAt(0)}
                                </div>
                                <span className="font-bold text-sm text-gray-900">
                                    {isMe ? 'You' : leave.userName.split(' ')[0]}
                                </span>
                            </div>
                            <span className="text-[10px] font-bold text-gray-400 uppercase">
                                {format(parseISO(leave.date), 'MMM dd')}
                            </span>
                        </div>
                        <div className="ml-8 text-xs text-gray-500">
                            {leave.shift}
                        </div>
                    </div>
                  );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};