import React, { useState, useEffect } from 'react';
import { User, LeaveRequest } from '../types';
import { Button } from './Button';
import { getLeaves, saveLeaves, updateUserStats, getUsers, cancelLeaveRequest } from '../services/storageService';
import { sendLeaveRequestEmail } from '../services/emailService';
import { format, endOfMonth, eachDayOfInterval, getDay, isSameDay, getISOWeek, addMonths, getYear } from 'date-fns';
import { ChevronLeft, ChevronRight, AlertTriangle, CheckCircle, XCircle, Clock, Lock, Ban, Trash2, Users, Calendar as CalendarIcon, ChevronsRight } from 'lucide-react';

const startOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1);
};

interface Props {
  user: User;
}

export const EmployeeCalendar: React.FC<Props> = ({ user }) => {
  const [currentDate, setCurrentDate] = useState(new Date(2025, 11, 1));
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);
  const [emergencyReason, setEmergencyReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [existingLeave, setExistingLeave] = useState<LeaveRequest | null>(null);

  const LIMITS: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2, 0: 3 };

  useEffect(() => {
    setLeaves(getLeaves());
  }, [showModal]);

  const handleMonthChange = (direction: 'prev' | 'next') => {
    const newDate = direction === 'next' ? addMonths(currentDate, 1) : addMonths(currentDate, -1);
    checkAndSetDate(newDate);
  };

  const handleJump = (months: number) => {
    checkAndSetDate(addMonths(currentDate, months));
  };

  const checkAndSetDate = (date: Date) => {
    const minDate = new Date(2025, 11, 1);
    const maxDate = new Date(2026, 11, 31);
    if (date < minDate) setCurrentDate(minDate);
    else if (date > maxDate) setCurrentDate(startOfMonth(maxDate));
    else setCurrentDate(date);
  }

  const handleDateClick = (date: Date) => {
    setErrorMsg('');
    setIsEmergency(false);
    setEmergencyReason('');
    setSelectedDate(date);
    
    const isoWeek = getISOWeek(date);
    const year = getYear(date);
    const foundLeave = leaves.find(l => isSameDay(new Date(l.date), date) && l.userId === user.id && l.status !== 'cancelled');
    setExistingLeave(foundLeave || null);

    if (!foundLeave) {
        const alreadyBookedThisWeek = leaves.some(l => 
            l.userId === user.id && getISOWeek(new Date(l.date)) === isoWeek && getYear(new Date(l.date)) === year && !['rejected', 'cancelled'].includes(l.status)
        );

        if (alreadyBookedThisWeek) {
            setErrorMsg("Weekly limit reached. Only one regular request per week allowed.");
        } else {
            const dayOfWeek = getDay(date);
            const limit = LIMITS[dayOfWeek];
            const takenCount = leaves.filter(l => isSameDay(new Date(l.date), date) && l.shift === user.shift && ['approved', 'pending'].includes(l.status)).length;
            if (takenCount >= limit) setErrorMsg(`Shift full (${takenCount}/${limit} spots taken).`);
        }
    }
    setShowModal(true);
  };

  const handleRequest = () => {
    if (!selectedDate) return;
    if (isEmergency && !emergencyReason.trim()) return alert("Emergency reason required.");
    if (!isEmergency && errorMsg) return;

    const newLeave: LeaveRequest = {
      id: crypto.randomUUID(),
      userId: user.id,
      userName: user.name,
      userEmpId: user.empId,
      shift: user.shift!,
      date: format(selectedDate, 'yyyy-MM-dd'),
      type: isEmergency ? 'emergency' : 'regular',
      reason: isEmergency ? emergencyReason : undefined,
      status: 'pending',
      requestDate: new Date().toISOString()
    };

    const updatedLeaves = [...leaves, newLeave];
    saveLeaves(updatedLeaves);
    updateUserStats(user.id, 'request');
    sendLeaveRequestEmail(newLeave, user, getUsers().filter(u => u.role === 'admin'));
    setLeaves(updatedLeaves);
    setShowModal(false);
  };

  const handleCancelRequest = () => {
      if (!existingLeave) return;
      const isApproved = existingLeave.status === 'approved';
      if (window.confirm(isApproved ? "Cancel approved leave? Balance will refund." : "Cancel request?")) {
          cancelLeaveRequest(existingLeave.id);
          setShowModal(false);
          setLeaves(getLeaves());
      }
  };

  const daysInMonth = eachDayOfInterval({ start: startOfMonth(currentDate), end: endOfMonth(currentDate) });

  return (
    <div className="space-y-6 animate-fade-in">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4">
                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                    <CalendarIcon className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-gray-800">{format(currentDate, 'MMMM yyyy')}</h2>
            </div>
            <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-xl">
                 <button onClick={() => setCurrentDate(new Date(2025, 11, 1))} className="px-3 py-1.5 text-xs font-semibold hover:bg-white hover:shadow-sm rounded-lg transition-all text-gray-600">Start</button>
                 <button onClick={() => handleJump(1)} className="px-3 py-1.5 text-xs font-semibold hover:bg-white hover:shadow-sm rounded-lg transition-all text-indigo-600">+1 Mo</button>
                 <button onClick={() => handleJump(3)} className="px-3 py-1.5 text-xs font-semibold hover:bg-white hover:shadow-sm rounded-lg transition-all text-indigo-600">+3 Mo</button>
                 <div className="w-px h-4 bg-gray-300 mx-1"></div>
                 <button onClick={() => handleMonthChange('prev')} className="p-1.5 hover:bg-white hover:shadow-sm rounded-lg text-gray-500"><ChevronLeft size={16}/></button>
                 <button onClick={() => handleMonthChange('next')} className="p-1.5 hover:bg-white hover:shadow-sm rounded-lg text-gray-500"><ChevronRight size={16}/></button>
            </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="grid grid-cols-7 gap-4 mb-4 text-center">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                    <div key={d} className="text-xs font-bold text-gray-400 uppercase tracking-wider">{d}</div>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-2 md:gap-4">
                {Array.from({ length: getDay(startOfMonth(currentDate)) }).map((_, i) => <div key={i} />)}
                
                {daysInMonth.map((day) => {
                    const myLeave = leaves.find(l => isSameDay(new Date(l.date), day) && l.userId === user.id && l.status !== 'cancelled');
                    const dayOfWeek = getDay(day);
                    const limit = LIMITS[dayOfWeek];
                    const takenCount = leaves.filter(l => isSameDay(new Date(l.date), day) && l.shift === user.shift && ['approved', 'pending'].includes(l.status)).length;
                    const isFull = takenCount >= limit;
                    const isToday = isSameDay(day, new Date());

                    return (
                        <div 
                            key={day.toISOString()} 
                            onClick={() => handleDateClick(day)}
                            className={`
                                relative h-24 md:h-32 border rounded-xl p-3 transition-all cursor-pointer flex flex-col justify-between group
                                ${isToday ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}
                                ${myLeave 
                                    ? (myLeave.status === 'approved' ? 'bg-green-50 border-green-200' : myLeave.status === 'rejected' ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200') 
                                    : (isFull ? 'bg-gray-100 border-gray-200 opacity-70' : 'bg-white border-gray-100 hover:border-indigo-300 hover:shadow-md')
                                }
                            `}
                        >
                            <div className="flex justify-between items-start">
                                <span className={`text-sm font-bold ${isToday ? 'text-indigo-600' : 'text-gray-700'}`}>{format(day, 'd')}</span>
                                {myLeave && (
                                    <div className={`p-1 rounded-full ${myLeave.status === 'approved' ? 'bg-green-100 text-green-600' : myLeave.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                                        {myLeave.status === 'approved' && <CheckCircle size={12} />}
                                        {myLeave.status === 'pending' && <Clock size={12} />}
                                        {myLeave.status === 'rejected' && <XCircle size={12} />}
                                    </div>
                                )}
                                {!myLeave && isFull && <Lock size={12} className="text-gray-400" />}
                            </div>

                            {!myLeave && !isFull && (
                                <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden mt-2">
                                    <div 
                                        className={`h-full transition-all ${takenCount >= limit ? 'bg-red-400' : 'bg-indigo-400'}`} 
                                        style={{ width: `${(takenCount / limit) * 100}%` }}
                                    ></div>
                                </div>
                            )}
                            
                            {/* Approved Avatars Preview */}
                            <div className="flex -space-x-1.5 overflow-hidden mt-auto pt-2">
                                {leaves.filter(l => isSameDay(new Date(l.date), day) && l.status === 'approved').slice(0, 3).map((l, i) => (
                                    <div key={i} className="w-5 h-5 rounded-full bg-indigo-100 border border-white text-[8px] flex items-center justify-center font-bold text-indigo-700" title={l.userName}>
                                        {l.userName.charAt(0)}
                                    </div>
                                ))}
                                {leaves.filter(l => isSameDay(new Date(l.date), day) && l.status === 'approved').length > 3 && (
                                    <div className="w-5 h-5 rounded-full bg-gray-100 border border-white text-[8px] flex items-center justify-center font-bold text-gray-500">+</div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>

        {/* Modal */}
        {showModal && selectedDate && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
                <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 transform transition-all scale-100">
                    <div className="flex justify-between items-center mb-6">
                         <h3 className="text-lg font-bold text-gray-900">{format(selectedDate, 'EEEE, MMM do')}</h3>
                         <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><XCircle size={24}/></button>
                    </div>

                    {existingLeave ? (
                        <div className="space-y-4">
                            <div className={`p-4 rounded-xl border flex flex-col items-center text-center ${
                                existingLeave.status === 'approved' ? 'bg-green-50 border-green-100 text-green-800' :
                                existingLeave.status === 'rejected' ? 'bg-red-50 border-red-100 text-red-800' :
                                'bg-amber-50 border-amber-100 text-amber-800'
                            }`}>
                                <span className="uppercase text-xs font-bold tracking-widest mb-1">{existingLeave.status}</span>
                                <span className="font-semibold text-lg">{existingLeave.type === 'emergency' ? 'Emergency Request' : 'Regular Leave'}</span>
                                {existingLeave.reason && <p className="text-sm mt-2 italic">"{existingLeave.reason}"</p>}
                            </div>

                            {(['pending', 'approved'].includes(existingLeave.status)) && (
                                <Button fullWidth variant="danger" onClick={handleCancelRequest}>
                                    <Trash2 size={16} className="mr-2"/> Cancel {existingLeave.status === 'approved' ? 'Leave' : 'Request'}
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {errorMsg && !isEmergency && (
                                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex gap-2 border border-red-100">
                                    <AlertTriangle size={18} className="flex-shrink-0" /> {errorMsg}
                                </div>
                            )}

                            {errorMsg && (
                                <label className="flex items-center gap-3 p-3 border rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                                    <div className={`w-5 h-5 rounded border flex items-center justify-center ${isEmergency ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300'}`}>
                                        {isEmergency && <CheckCircle size={14} className="text-white" />}
                                    </div>
                                    <input type="checkbox" checked={isEmergency} onChange={(e) => setIsEmergency(e.target.checked)} className="hidden" />
                                    <span className="font-medium text-gray-700">Request Emergency Leave</span>
                                </label>
                            )}

                            {isEmergency && (
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Reason Required</label>
                                    <textarea
                                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none resize-none"
                                        rows={3}
                                        placeholder="Please explain the emergency..."
                                        value={emergencyReason}
                                        onChange={(e) => setEmergencyReason(e.target.value)}
                                    ></textarea>
                                </div>
                            )}

                            <Button 
                                fullWidth 
                                onClick={handleRequest}
                                disabled={!!errorMsg && !isEmergency}
                                className="shadow-lg shadow-indigo-200"
                            >
                                Submit Request
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        )}
    </div>
  );
};