import React, { useState, useEffect } from 'react';
import { User, LeaveRequest } from '../types';
import { getLeaves, saveLeaves, getUsers, updateUserStats, updateUserBalance, getCurrentUser, deleteUser, cancelLeaveRequest } from '../services/storageService';
import { sendStatusUpdateEmail } from '../services/emailService';
import { Button } from './Button';
import { Footer } from './Footer';
import { Check, X, Search, FileText, Settings, AlertCircle, History, Mail, Phone, Trash2, LogOut, Ban, Filter, BarChart2, Shield, Layers } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { format } from 'date-fns';

interface Props {
  onLogout: () => void;
}

export const AdminDashboard: React.FC<Props> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'approvals'>('dashboard');
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [filterStatus, setFilterStatus] = useState<'active' | 'pending' | 'approved' | 'rejected' | 'history'>('active');
  
  const [adjustModal, setAdjustModal] = useState<{ isOpen: boolean; userId: string; userName: string; currentBalance: number } | null>(null);
  const [newBalance, setNewBalance] = useState<string>('');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [historyModal, setHistoryModal] = useState<{ isOpen: boolean; user: User } | null>(null);

  useEffect(() => {
    refreshData();
  }, [activeTab]);

  const refreshData = () => {
    setLeaves(getLeaves());
    setUsers(getUsers().filter(u => u.role === 'employee'));
  };

  const handleAction = (leave: LeaveRequest, action: 'approved' | 'rejected') => {
    const updatedLeaves = leaves.map(l => 
      l.id === leave.id ? { ...l, status: action } : l
    );
    saveLeaves(updatedLeaves);
    updateUserStats(leave.userId, action === 'approved' ? 'approve' : 'reject');
    
    const user = users.find(u => u.id === leave.userId);
    if (user) {
        sendStatusUpdateEmail(leave, user, action);
        alert(`Leave ${action}. Email sent.`);
    }
    refreshData();
  };

  const handleCancel = (leave: LeaveRequest) => {
      const isApproved = leave.status === 'approved';
      // Confirm action with specific message based on status
      const message = isApproved 
        ? `Are you sure you want to CANCEL this approved leave for ${leave.userName}?\n\nThis will REFUND ${1} day to their balance.`
        : `Are you sure you want to CANCEL this pending request for ${leave.userName}?`;
      
      if (window.confirm(message)) {
          cancelLeaveRequest(leave.id);
          refreshData();
      }
  };

  const handleAdjustClick = (user: User) => {
    setAdjustModal({ isOpen: true, userId: user.id, userName: user.name, currentBalance: user.totalLeaves });
    setNewBalance(user.totalLeaves.toString());
    setAdjustReason('');
  };

  const handleDeleteUser = (user: User) => {
    if (window.confirm(`Delete ${user.name}? This removes all history.`)) {
        deleteUser(user.id);
        refreshData();
    }
  };

  const handleSubmitAdjustment = () => {
    if (!adjustModal) return;
    const balanceNum = parseInt(newBalance);
    if (isNaN(balanceNum) || !adjustReason.trim()) return alert("Invalid input");
    const currentAdmin = getCurrentUser();
    updateUserBalance(adjustModal.userId, balanceNum, adjustReason, currentAdmin?.name || 'Admin');
    setAdjustModal(null);
    refreshData();
  };

  const filteredLeaves = leaves.filter(l => {
      if (filterStatus === 'active') return l.status === 'pending' || l.status === 'approved';
      if (filterStatus === 'history') return true;
      return l.status === filterStatus;
  }).sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());

  const RenderDashboard = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
            <p className="text-gray-500 text-sm">Monitor employee statistics and balances</p>
        </div>
      </div>
      
      {/* Chart */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-80">
          <div className="flex items-center gap-2 mb-4">
              <BarChart2 className="w-5 h-5 text-gray-400" />
              <h3 className="text-lg font-bold text-gray-800">Leave Distribution</h3>
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={users}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="name" fontSize={12} tickFormatter={(val) => val.split(' ')[0]} axisLine={false} tickLine={false} dy={10} />
              <YAxis fontSize={12} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: '#f9fafb' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
              <Bar dataKey="totalLeaves" name="Balance" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={20} />
              <Bar dataKey="pendingLeaves" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={20} />
              <Bar dataKey="approvedLeaves" name="Taken" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 text-lg">Employee Directory</h3>
            <span className="text-xs font-semibold bg-gray-100 text-gray-500 px-2 py-1 rounded">{users.length} Total</span>
        </div>
        
        {/* Mobile View */}
        <div className="md:hidden divide-y divide-gray-100">
            {users.map(user => (
                <div key={user.id} className="p-4 space-y-3">
                    <div className="flex justify-between items-start">
                        <div>
                            <h4 className="font-bold text-gray-900">{user.name}</h4>
                            <p className="text-xs text-gray-500 font-mono">{user.empId}</p>
                        </div>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-1 rounded font-bold">{user.shift}</span>
                    </div>
                    <div className="flex gap-2">
                        <div className="flex-1 bg-gray-50 p-2 rounded text-center">
                            <div className="text-[10px] text-gray-400 uppercase">Balance</div>
                            <div className="font-bold text-indigo-600">{user.totalLeaves}</div>
                        </div>
                        <div className="flex-1 bg-gray-50 p-2 rounded text-center">
                            <div className="text-[10px] text-gray-400 uppercase">Pending</div>
                            <div className="font-bold text-amber-600">{user.pendingLeaves}</div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                         <Button size="sm" variant="secondary" onClick={() => handleAdjustClick(user)}><Settings size={14}/></Button>
                         <Button size="sm" variant="secondary" onClick={() => setHistoryModal({isOpen:true, user})}><History size={14}/></Button>
                         <Button size="sm" variant="danger" onClick={() => handleDeleteUser(user)}><Trash2 size={14}/></Button>
                    </div>
                </div>
            ))}
        </div>

        {/* Desktop View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50/50 text-gray-500 uppercase text-xs font-bold tracking-wider">
              <tr>
                <th className="p-5 font-semibold">Employee</th>
                <th className="p-5 font-semibold">Contact</th>
                <th className="p-5 font-semibold">Shift</th>
                <th className="p-5 font-semibold text-center">Balance</th>
                <th className="p-5 font-semibold text-center">Stats</th>
                <th className="p-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map(user => (
                <tr key={user.id} className="hover:bg-gray-50/80 transition-colors group">
                  <td className="p-5">
                      <div className="font-bold text-gray-900">{user.name}</div>
                      <div className="text-xs text-gray-500 font-mono mt-0.5">{user.empId}</div>
                  </td>
                  <td className="p-5 text-gray-600">
                      <div className="flex items-center text-xs mb-1.5"><Mail className="w-3.5 h-3.5 mr-2 text-gray-400" /> {user.email}</div>
                      <div className="flex items-center text-xs"><Phone className="w-3.5 h-3.5 mr-2 text-gray-400" /> {user.mobile}</div>
                  </td>
                  <td className="p-5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {user.shift}
                      </span>
                  </td>
                  <td className="p-5 text-center">
                      <span className="font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg">
                        {user.totalLeaves}
                      </span>
                  </td>
                  <td className="p-5">
                      <div className="flex justify-center gap-3 text-xs">
                          <span className="flex items-center gap-1 text-amber-600 font-medium"><div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div> {user.pendingLeaves} Pending</span>
                          <span className="flex items-center gap-1 text-green-600 font-medium"><div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> {user.approvedLeaves} Taken</span>
                      </div>
                  </td>
                  <td className="p-5 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleAdjustClick(user)} className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Adjust Balance"><Settings size={16}/></button>
                        <button onClick={() => setHistoryModal({isOpen:true, user})} className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="History"><History size={16}/></button>
                        <button onClick={() => handleDeleteUser(user)} className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete"><Trash2 size={16}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const RenderApprovals = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-bold text-gray-900">Request Management</h2>
            <p className="text-gray-500 text-sm">Review and manage leave applications</p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {[
              { id: 'active', label: 'Active', color: 'bg-indigo-600' },
              { id: 'pending', label: 'Pending', color: 'bg-amber-500' },
              { id: 'approved', label: 'Approved', color: 'bg-green-600' },
              { id: 'rejected', label: 'Rejected', color: 'bg-red-500' },
              { id: 'history', label: 'All History', color: 'bg-gray-600' }
          ].map((tab: any) => (
              <button 
                key={tab.id}
                onClick={() => setFilterStatus(tab.id)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap border ${
                    filterStatus === tab.id 
                    ? `${tab.color} text-white border-transparent shadow-md` 
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {tab.label}
              </button>
          ))}
      </div>
      
      <div className="grid gap-4">
        {filteredLeaves.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-dashed border-gray-300 text-center">
             <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                 <Filter className="w-8 h-8 text-gray-400" />
             </div>
             <h3 className="text-lg font-bold text-gray-900">No requests found</h3>
             <p className="text-gray-500">Adjust filters to see more results.</p>
          </div>
        ) : (
          filteredLeaves.map(leave => (
            <div key={leave.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col lg:flex-row gap-6 hover:shadow-md transition-all">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                   <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-600">
                       {leave.userName.charAt(0)}
                   </div>
                   <div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-900">{leave.userName}</span>
                            <span className="text-xs font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{leave.userEmpId}</span>
                        </div>
                        <div className="text-xs text-gray-500">{format(new Date(leave.requestDate), 'MMM d, yyyy • h:mm a')}</div>
                   </div>
                   {leave.type === 'emergency' && (
                       <span className="ml-auto bg-red-100 text-red-700 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wide flex items-center gap-1">
                           <AlertCircle size={10} /> Emergency
                       </span>
                   )}
                </div>
                
                <div className="ml-13 pl-13">
                     <div className="flex flex-wrap gap-4 mt-3">
                         <div className="bg-gray-50 px-3 py-2 rounded-lg border border-gray-100">
                             <span className="text-xs text-gray-400 uppercase font-bold block mb-0.5">Date</span>
                             <span className="font-semibold text-gray-900">{format(new Date(leave.date), 'EEEE, MMM dd, yyyy')}</span>
                         </div>
                         <div className="bg-gray-50 px-3 py-2 rounded-lg border border-gray-100">
                             <span className="text-xs text-gray-400 uppercase font-bold block mb-0.5">Shift</span>
                             <span className="font-semibold text-gray-900">{leave.shift}</span>
                         </div>
                         <div className="bg-gray-50 px-3 py-2 rounded-lg border border-gray-100 flex-1">
                             <span className="text-xs text-gray-400 uppercase font-bold block mb-0.5">Status</span>
                             <span className={`font-bold uppercase text-xs tracking-wide ${
                                 leave.status === 'approved' ? 'text-green-600' : 
                                 leave.status === 'rejected' ? 'text-red-600' : 
                                 leave.status === 'cancelled' ? 'text-gray-500' : 'text-amber-600'
                             }`}>{leave.status}</span>
                         </div>
                     </div>
                     {leave.reason && (
                        <div className="mt-3 text-sm text-gray-600 bg-amber-50/50 p-3 rounded-lg border border-amber-100 italic">
                            "{leave.reason}"
                        </div>
                     )}
                </div>
              </div>
              
              <div className="flex lg:flex-col justify-center gap-2 border-t lg:border-t-0 lg:border-l border-gray-100 pt-4 lg:pt-0 lg:pl-6 min-w-[140px]">
                {leave.status === 'pending' && (
                    <>
                        <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white shadow-green-200" onClick={() => handleAction(leave, 'approved')}>
                            <Check className="w-4 h-4 mr-1"/> Approve
                        </Button>
                        <Button size="sm" className="bg-red-50 text-red-600 hover:bg-red-100 border-red-100" onClick={() => handleAction(leave, 'rejected')}>
                            <X className="w-4 h-4 mr-1"/> Reject
                        </Button>
                    </>
                )}
                
                {(leave.status === 'pending' || leave.status === 'approved') && (
                    <Button 
                      size="sm" 
                      variant="secondary" 
                      className="border-gray-200 text-gray-600 hover:text-red-600 hover:bg-red-50 hover:border-red-100" 
                      onClick={() => handleCancel(leave)}
                      title={leave.status === 'approved' ? "Cancel and Refund Balance" : "Cancel Request"}
                    >
                        <Ban className="w-4 h-4 mr-1"/> Cancel
                    </Button>
                )}
                
                {['rejected', 'cancelled'].includes(leave.status) && (
                    <span className="text-center text-xs text-gray-400 font-medium py-2">No actions available</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-[#f8fafc] overflow-hidden font-sans">
      <aside className="w-64 bg-[#0f172a] text-white flex flex-col hidden md:flex shadow-2xl z-20">
        <div className="p-6 border-b border-slate-800/50">
            <div className="flex items-center gap-3 mb-6">
                <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-900/50">
                    <Layers size={20} className="text-white" strokeWidth={2.5} />
                </div>
                <div>
                    <h1 className="font-bold text-lg tracking-wide leading-none">ELM Portal</h1>
                    <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Admin Panel</span>
                </div>
            </div>
            
            <nav className="space-y-2">
                <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all border ${activeTab === 'dashboard' ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/50' : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                    <BarChart2 size={18} />
                    <span className="font-medium text-sm">Overview</span>
                </button>
                <button onClick={() => setActiveTab('approvals')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all border ${activeTab === 'approvals' ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/50' : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                    <FileText size={18} />
                    <span className="font-medium text-sm">Requests</span>
                </button>
            </nav>
        </div>
        <div className="mt-auto p-6 border-t border-slate-800">
            <button onClick={onLogout} className="flex items-center gap-3 text-slate-400 hover:text-white transition-colors text-sm font-medium hover:bg-slate-800 w-full p-2 rounded-lg">
                <LogOut size={18} /> Logout
            </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 w-full bg-[#0f172a] text-white z-30 px-4 py-3 flex justify-between items-center shadow-lg">
         <span className="font-bold flex items-center gap-2"><Layers size={18} className="text-indigo-400"/> Admin Portal</span>
         <button onClick={onLogout}><LogOut size={18} className="text-slate-400"/></button>
      </div>
      
      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 w-full bg-white border-t border-gray-200 z-30 flex justify-around p-2 pb-safe">
        <button onClick={() => setActiveTab('dashboard')} className={`p-2 rounded-lg flex flex-col items-center gap-1 ${activeTab === 'dashboard' ? 'text-indigo-600' : 'text-gray-400'}`}>
            <BarChart2 size={20} /> <span className="text-[10px] font-bold">Overview</span>
        </button>
        <button onClick={() => setActiveTab('approvals')} className={`p-2 rounded-lg flex flex-col items-center gap-1 ${activeTab === 'approvals' ? 'text-indigo-600' : 'text-gray-400'}`}>
            <FileText size={20} /> <span className="text-[10px] font-bold">Requests</span>
        </button>
      </div>
        
      <main className="flex-1 overflow-y-auto flex flex-col pt-16 md:pt-0 pb-20 md:pb-0">
          <div className="p-4 md:p-8 flex-1">
             <div className="max-w-6xl mx-auto">
                {activeTab === 'dashboard' ? <RenderDashboard /> : <RenderApprovals />}
             </div>
          </div>
          <Footer className="mt-auto border-t border-gray-200 bg-white" />
      </main>

      {/* Modals */}
      {adjustModal && adjustModal.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Adjust Balance</h3>
                <div className="mb-4 text-sm bg-gray-50 p-3 rounded-lg border border-gray-100">
                    <div className="text-gray-500 text-xs uppercase font-bold mb-1">Employee</div>
                    <div className="font-semibold text-gray-900">{adjustModal.userName}</div>
                    <div className="text-gray-500 text-xs uppercase font-bold mt-2 mb-1">Current Balance</div>
                    <div className="font-semibold text-indigo-600">{adjustModal.currentBalance}</div>
                </div>
                <div className="space-y-4">
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase block mb-1">New Balance</label>
                        <input type="number" className="w-full p-2 border rounded-lg" value={newBalance} onChange={(e) => setNewBalance(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Reason</label>
                        <textarea className="w-full p-2 border rounded-lg" rows={2} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} />
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button fullWidth variant="secondary" onClick={() => setAdjustModal(null)}>Cancel</Button>
                        <Button fullWidth onClick={handleSubmitAdjustment}>Save</Button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {historyModal && historyModal.isOpen && (
         <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 max-h-[80vh] flex flex-col">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Audit Log</h3>
                    <button onClick={() => setHistoryModal(null)}><X className="text-gray-400 hover:text-gray-600"/></button>
                </div>
                <div className="overflow-y-auto flex-1 border rounded-xl bg-gray-50 p-2">
                    {(!historyModal.user.balanceHistory?.length) ? <div className="p-8 text-center text-gray-400 text-sm">No records found.</div> : (
                        <div className="space-y-2">
                             {[...historyModal.user.balanceHistory].reverse().map((adj, i) => (
                                 <div key={i} className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm text-sm">
                                     <div className="flex justify-between mb-1">
                                         <span className="font-bold text-gray-700">{adj.adjustedBy}</span>
                                         <span className="text-xs text-gray-400">{format(new Date(adj.date), 'MMM d, h:mm a')}</span>
                                     </div>
                                     <p className="text-gray-600 mb-2">{adj.reason}</p>
                                     <div className="flex items-center gap-2 text-xs font-mono bg-gray-50 p-1.5 rounded w-fit">
                                         <span className="text-gray-400">{adj.previousBalance}</span>
                                         <span>→</span>
                                         <span className={`font-bold ${adj.newBalance > adj.previousBalance ? 'text-green-600' : 'text-red-600'}`}>{adj.newBalance}</span>
                                     </div>
                                 </div>
                             ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
      )}
    </div>
  );
};