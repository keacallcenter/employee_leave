import React, { useState, useEffect } from 'react';
import { User, ADMIN_NAMES } from './types';
import { getCurrentUser, setCurrentUser, getUsers, saveUsers, getLeaves, changeUserPassword } from './services/storageService';
import { Button } from './components/Button';
import { Input } from './components/Input';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { EmployeeDashboard } from './components/EmployeeDashboard';
import { EmployeeCalendar } from './components/EmployeeCalendar';
import { AdminDashboard } from './components/AdminDashboard';
import { LogOut, LayoutDashboard, Calendar as CalendarIcon, FileDown, User as UserIcon, Mail, Phone, Lock, Briefcase, ChevronLeft, Shield, Layers, Clock } from 'lucide-react';

// Views
type AuthView = 'login' | 'register' | 'forgot-password' | 'admin-login' | 'admin-change-password';
type AppView = 'employee' | 'admin';

const App: React.FC = () => {
  const [currentUser, setUser] = useState<User | null>(null);
  const [authView, setAuthView] = useState<AuthView>('login');
  
  // Auth Form States
  const [formData, setFormData] = useState<any>({});
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Temp state for admin password reset flow
  const [pendingAdmin, setPendingAdmin] = useState<User | null>(null);

  // Employee Portal State
  const [empView, setEmpView] = useState<'dashboard' | 'calendar'>('dashboard');

  useEffect(() => {
    const user = getCurrentUser();
    if (user) {
        if (user.role === 'admin' && user.mustChangePassword) {
             setPendingAdmin(user);
             setAuthView('admin-change-password');
             setCurrentUser(null);
             setUser(null);
        } else {
            setUser(user);
        }
    }
  }, []);

  const handleLogout = (targetView: AuthView = 'login') => {
    const nextView = (typeof targetView === 'string') ? targetView : 'login';
    setCurrentUser(null);
    setUser(null);
    setAuthView(nextView);
    setFormData({});
    setError('');
    setSuccessMsg('');
    setPendingAdmin(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    
    const users = getUsers();
    if (users.find(u => u.empId === formData.empId)) {
        setError("Employee ID already exists");
        return;
    }

    const newUser: User = {
      id: crypto.randomUUID(),
      name: formData.name,
      email: formData.email,
      mobile: formData.mobile,
      empId: formData.empId,
      shift: formData.shift,
      password: formData.password,
      role: 'employee',
      totalLeaves: 5,
      pendingLeaves: 0,
      approvedLeaves: 0,
      rejectedLeaves: 0
    };

    saveUsers([...users, newUser]);
    setSuccessMsg("Registration successful! Redirecting to login...");
    setTimeout(() => {
        setSuccessMsg('');
        setAuthView('login');
    }, 2000);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const users = getUsers();
    const user = users.find(u => u.empId === formData.empId && u.password === formData.password && u.role === 'employee');
    
    if (user) {
      setCurrentUser(user);
      setUser(user);
    } else {
      setError("Invalid Credentials");
    }
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const users = getUsers();
    const admin = users.find(u => u.name === formData.adminName && u.role === 'admin');
    
    if (admin && admin.password === formData.password) {
        if (admin.mustChangePassword) {
            setPendingAdmin(admin);
            setAuthView('admin-change-password');
            setFormData({});
        } else {
            setCurrentUser(admin);
            setUser(admin);
        }
    } else {
        setError("Invalid Admin Credentials");
    }
  };

  const handleAdminPasswordChange = (e: React.FormEvent) => {
      e.preventDefault();
      if (!pendingAdmin) return;
      if (formData.password !== formData.confirmPassword) {
          setError("Passwords do not match");
          return;
      }
      const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
      if (!strongRegex.test(formData.password)) {
          setError("Password must be 8+ chars, include uppercase, lowercase, number, & special char.");
          return;
      }
      changeUserPassword(pendingAdmin.id, formData.password);
      const updatedUser = { ...pendingAdmin, password: formData.password, mustChangePassword: false };
      setCurrentUser(updatedUser);
      setUser(updatedUser);
      setPendingAdmin(null);
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    const users = getUsers();
    const user = users.find(u => u.empId === formData.empId && u.name === formData.name && u.email === formData.email);
    if (user) {
        setSuccessMsg("User verified. Set new password.");
        setFormData({...formData, verified: true});
    } else {
        setError("User details not found.");
    }
  };

  const handleResetPassword = () => {
      if (formData.password !== formData.confirmPassword) {
          setError("Passwords do not match");
          return;
      }
      const users = getUsers();
      const updatedUsers = users.map(u => {
          if (u.empId === formData.empId) {
              return { ...u, password: formData.password };
          }
          return u;
      });
      saveUsers(updatedUsers);
      setSuccessMsg("Password reset successfully.");
      setTimeout(() => {
          setSuccessMsg('');
          setAuthView('login');
          setFormData({});
      }, 2000);
  };

  // --- RENDERERS ---

  if (currentUser?.role === 'admin') {
    return <AdminDashboard onLogout={() => handleLogout('admin-login')} />;
  }

  if (currentUser?.role === 'employee') {
    const freshUser = getUsers().find(u => u.id === currentUser.id) || currentUser;

    return (
      <div className="flex h-screen w-full bg-gray-50 flex-col md:flex-row overflow-hidden font-sans">
        {/* Sidebar (Desktop) */}
        <aside className="w-72 bg-white border-r border-gray-200 z-20 hidden md:flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
            <div className="p-6 border-b border-gray-100 flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                    <Layers size={20} strokeWidth={2.5} />
                </div>
                <div>
                     <span className="font-bold text-gray-900 tracking-tight text-lg block leading-none">ELM <span className="text-indigo-600">Portal</span></span>
                     <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Employee</span>
                </div>
            </div>

            <div className="p-6 pb-2">
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100 mb-6">
                    <div className="w-10 h-10 rounded-full bg-white border-2 border-white shadow-sm flex items-center justify-center font-bold text-sm text-indigo-600">
                        {freshUser.name.charAt(0)}
                    </div>
                    <div className="overflow-hidden">
                        <p className="text-sm font-bold text-gray-900 truncate">{freshUser.name}</p>
                        <p className="text-xs text-gray-500 font-medium truncate">{freshUser.shift?.split(' ')[0]} Shift</p>
                    </div>
                </div>

                <nav className="space-y-2">
                    <button 
                        onClick={() => setEmpView('dashboard')}
                        className={`flex items-center space-x-3 w-full p-3.5 rounded-xl transition-all duration-200 font-medium group ${empView === 'dashboard' ? 'bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-100' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
                    >
                        <LayoutDashboard size={20} className={empView === 'dashboard' ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'} />
                        <span>Dashboard</span>
                    </button>
                    <button 
                        onClick={() => setEmpView('calendar')}
                        className={`flex items-center space-x-3 w-full p-3.5 rounded-xl transition-all duration-200 font-medium group ${empView === 'calendar' ? 'bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-100' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
                    >
                        <CalendarIcon size={20} className={empView === 'calendar' ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'} />
                        <span>Calendar</span>
                    </button>
                </nav>
            </div>
            
            <div className="mt-auto p-6 border-t border-gray-100">
                <button onClick={() => handleLogout('login')} className="flex items-center space-x-3 w-full p-3.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors font-medium">
                    <LogOut size={20} />
                    <span>Sign Out</span>
                </button>
            </div>
        </aside>

        {/* Content Area */}
        <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#f8fafc]">
            {/* Mobile Header */}
            <header className="md:hidden bg-white px-5 py-3 shadow-sm flex justify-between items-center z-20 border-b border-gray-100">
                 <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-lg flex items-center justify-center text-white">
                        <Layers size={16} />
                    </div>
                    <div>
                        <span className="font-bold text-gray-900 text-sm block leading-none">ELM Portal</span>
                        <span className="text-[10px] text-gray-500 uppercase font-semibold">Employee</span>
                    </div>
                 </div>
                 <button onClick={() => handleLogout('login')} className="p-2 text-gray-400 hover:bg-gray-100 rounded-full"><LogOut size={18}/></button>
            </header>
            
            {/* Mobile Tabs */}
            <div className="md:hidden flex bg-white border-b border-gray-200 z-10 sticky top-0">
                <button 
                    onClick={() => setEmpView('dashboard')} 
                    className={`flex-1 p-3 text-sm font-semibold transition-colors border-b-2 ${empView === 'dashboard' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500'}`}
                >
                    Dashboard
                </button>
                <button 
                    onClick={() => setEmpView('calendar')} 
                    className={`flex-1 p-3 text-sm font-semibold transition-colors border-b-2 ${empView === 'calendar' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500'}`}
                >
                    Calendar
                </button>
            </div>

            <main className="flex-1 overflow-y-auto flex flex-col">
                <div className="p-4 md:p-8 flex-1">
                    <div className="max-w-7xl mx-auto">
                        {empView === 'dashboard' ? (
                             <EmployeeDashboard user={freshUser} leaves={getLeaves()} />
                        ) : (
                            <EmployeeCalendar user={freshUser} />
                        )}
                    </div>
                </div>
                <Footer className="mt-auto" />
            </main>
        </div>
      </div>
    );
  }

  // --- AUTH VIEWS ---
  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] font-sans">
      <Header />
      
      {/* Decorative background elements */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
          <div className="absolute top-[10%] -right-[10%] w-[60%] h-[60%] rounded-full bg-indigo-100/50 blur-3xl opacity-60"></div>
          <div className="absolute top-[30%] -left-[10%] w-[50%] h-[50%] rounded-full bg-blue-50/50 blur-3xl opacity-60"></div>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center p-6 pt-24 pb-12 z-10 relative">
        <div className={`w-full ${authView === 'register' ? 'max-w-xl' : 'max-w-md'} bg-white/70 backdrop-blur-xl rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white p-8 md:p-10 transition-all duration-300`}>
            
            <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 tracking-tight mb-2">
                    {authView === 'login' && 'Welcome Back'}
                    {authView === 'register' && 'Create Account'}
                    {authView === 'forgot-password' && 'Reset Password'}
                    {authView === 'admin-login' && 'Admin Portal'}
                    {authView === 'admin-change-password' && 'Secure Setup'}
                </h2>
                <p className="text-sm text-gray-500">
                    {authView === 'login' && 'Sign in to manage your leaves and schedule'}
                    {authView === 'register' && 'Join your team and start managing leaves'}
                    {authView === 'admin-login' && 'Restricted access for administrators'}
                </p>
            </div>

            {successMsg && (
                <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-100 text-green-700 text-sm flex items-center gap-2 animate-fade-in">
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                    {successMsg}
                </div>
            )}
            
            {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm flex items-center gap-2 animate-fade-in">
                    <div className="w-2 h-2 rounded-full bg-red-500"></div>
                    {error}
                </div>
            )}

            <form onSubmit={
                authView === 'register' ? handleRegister : 
                authView === 'admin-login' ? handleAdminLogin :
                authView === 'admin-change-password' ? handleAdminPasswordChange :
                authView === 'forgot-password' && !formData.verified ? handleForgotPassword :
                authView === 'forgot-password' && formData.verified ? (e) => { e.preventDefault(); handleResetPassword(); } :
                handleLogin
            }>
            
            {/* REGISTER FIELDS */}
            {authView === 'register' && (
                <div className="space-y-6">
                    
                    {/* Personal Details Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-4">
                            <UserIcon size={16} className="text-indigo-500" />
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Personal Information</h3>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Full Name" name="name" icon={<UserIcon size={18}/>} required onChange={handleInputChange} placeholder="John Doe" containerClassName="mb-0" />
                            <Input label="Mobile" name="mobile" icon={<Phone size={18}/>} required onChange={handleInputChange} placeholder="9876543210" containerClassName="mb-0" />
                        </div>
                        <Input label="Email Address" name="email" type="email" icon={<Mail size={18}/>} required onChange={handleInputChange} placeholder="john@company.com" containerClassName="mb-0" />
                    </div>

                    {/* Professional Details Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-4">
                            <Briefcase size={16} className="text-indigo-500" />
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Work Details</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Employee ID" name="empId" icon={<Briefcase size={18}/>} required onChange={handleInputChange} placeholder="EMP001" containerClassName="mb-0" />
                            
                            <div className="mb-0">
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5 ml-1">Preferred Shift</label>
                                <div className="relative">
                                    <select name="shift" required className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all appearance-none text-gray-900 font-medium" onChange={handleInputChange}>
                                        <option value="">Select Shift</option>
                                        <option value="8:00 am - 2:00 pm">08:00 am - 02:00 pm</option>
                                        <option value="2:00 pm - 8:00 pm">02:00 pm - 08:00 pm</option>
                                    </select>
                                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                        <Clock size={18} />
                                    </div>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                        <ChevronLeft className="-rotate-90 w-4 h-4" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Security Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-4">
                            <Shield size={16} className="text-indigo-500" />
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Account Credentials</h3>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Password" name="password" type="password" icon={<Lock size={18}/>} required onChange={handleInputChange} placeholder="••••••" containerClassName="mb-0" />
                            <Input label="Confirm Password" name="confirmPassword" type="password" icon={<Lock size={18}/>} required onChange={handleInputChange} placeholder="••••••" containerClassName="mb-0" />
                        </div>
                    </div>
                    
                    <div className="pt-4 border-t border-gray-50">
                        <Button fullWidth type="submit" size="lg" className="shadow-xl shadow-indigo-600/20">Create Account</Button>
                        <div className="mt-4 text-center">
                            <button type="button" onClick={() => setAuthView('login')} className="text-sm font-medium text-gray-500 hover:text-indigo-600 transition-colors">Already have an account? Sign In</button>
                        </div>
                    </div>
                </div>
            )}

            {/* LOGIN FIELDS */}
            {authView === 'login' && (
                <div className="space-y-4">
                <Input label="Employee ID" name="empId" icon={<UserIcon size={18}/>} required onChange={handleInputChange} placeholder="Enter your ID" />
                <Input label="Password" name="password" type="password" icon={<Lock size={18}/>} required onChange={handleInputChange} placeholder="Enter password" />
                
                <div className="flex justify-end">
                     <button type="button" onClick={() => { setAuthView('forgot-password'); setFormData({}); setError(''); }} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">Forgot Password?</button>
                </div>

                <Button fullWidth type="submit" size="lg" className="shadow-xl shadow-indigo-600/20">Sign In</Button>
                
                <div className="mt-6 pt-6 border-t border-gray-100 flex flex-col items-center gap-4">
                    <button type="button" onClick={() => setAuthView('register')} className="text-sm font-medium text-gray-600 hover:text-gray-900">Don't have an account? <span className="text-indigo-600">Register</span></button>
                    <button type="button" onClick={() => { setAuthView('admin-login'); setFormData({}); setError(''); }} className="text-xs font-semibold text-gray-400 hover:text-indigo-600 uppercase tracking-wide transition-colors">Access Admin Portal</button>
                </div>
                </div>
            )}

            {/* ADMIN LOGIN */}
            {authView === 'admin-login' && (
                <div className="space-y-4">
                <div className="mb-5">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5 ml-1">Select Administrator</label>
                    <div className="relative">
                        <select name="adminName" required className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all appearance-none text-gray-900" onChange={handleInputChange}>
                            <option value="">Select Name</option>
                            {ADMIN_NAMES.map(name => <option key={name} value={name}>{name}</option>)}
                        </select>
                         <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                            <ChevronLeft className="-rotate-90 w-4 h-4" />
                        </div>
                    </div>
                </div>
                <Input label="Password" name="password" type="password" icon={<Lock size={18}/>} required onChange={handleInputChange} placeholder="Admin Password" />
                
                <Button fullWidth type="submit" size="lg">Secure Login</Button>
                <div className="mt-6 text-center">
                    <button type="button" onClick={() => setAuthView('login')} className="text-sm font-medium text-gray-500 hover:text-gray-900">Back to Employee Login</button>
                </div>
                </div>
            )}

            {/* ADMIN CHANGE PASSWORD */}
            {authView === 'admin-change-password' && (
                <div className="space-y-4">
                    <div className="mb-6 p-4 bg-amber-50 text-amber-800 rounded-xl border border-amber-100 text-sm flex items-start gap-3">
                        <Shield className="w-5 h-5 flex-shrink-0 mt-0.5" />
                        <p>Action Required: For security, please set a new unique password before proceeding.</p>
                    </div>
                    <Input label="New Password" name="password" type="password" icon={<Lock size={18}/>} required onChange={handleInputChange} placeholder="Min 8 chars, A-Z, 0-9, #$@" />
                    <Input label="Confirm New Password" name="confirmPassword" type="password" icon={<Lock size={18}/>} required onChange={handleInputChange} placeholder="Repeat password" />
                    
                    <Button fullWidth type="submit" size="lg">Update & Login</Button>
                    <div className="mt-4 text-center">
                        <button type="button" onClick={() => handleLogout('admin-login')} className="text-sm text-gray-500 hover:text-gray-900">Cancel</button>
                    </div>
                </div>
            )}

            {/* FORGOT PASSWORD */}
            {authView === 'forgot-password' && (
                <div className="space-y-4">
                    {!formData.verified ? (
                        <>
                            <Input label="Full Name" name="name" icon={<UserIcon size={18}/>} required onChange={handleInputChange} />
                            <Input label="Employee ID" name="empId" icon={<Briefcase size={18}/>} required onChange={handleInputChange} />
                            <Input label="Email" name="email" type="email" icon={<Mail size={18}/>} required onChange={handleInputChange} />
                            <Button fullWidth type="submit" size="lg">Verify Identity</Button>
                        </>
                    ) : (
                        <>
                            <Input label="New Password" name="password" type="password" icon={<Lock size={18}/>} required onChange={handleInputChange} />
                            <Input label="Confirm Password" name="confirmPassword" type="password" icon={<Lock size={18}/>} required onChange={handleInputChange} />
                            <Button fullWidth type="submit" size="lg">Reset Password</Button>
                        </>
                    )}
                    <div className="mt-6 text-center">
                        <button type="button" onClick={() => setAuthView('login')} className="text-sm font-medium text-gray-500 hover:text-gray-900">Back to Login</button>
                    </div>
                </div>
            )}
            </form>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default App;