import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { RBAC_MODULES, ROLE_DEFINITIONS, checkUserPermission } from '../../utils/rbac';
import { Modal } from '../common/Modal';
import { CloudinaryUploader } from '../common/CloudinaryUploader';
import {
  Users,
  Shield,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  KeyRound,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Save,
  Check,
  Building2,
  Lock,
  UserPlus,
  RefreshCw,
  Eye,
  EyeOff,
  Info
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const UserManagementModule: React.FC = () => {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeAdminTab, setActiveAdminTab] = useState<'users' | 'credentials'>('users');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  const toggleRevealPassword = (id: string) => {
    setRevealedPasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Modals
  const [showUserModal, setShowUserModal] = useState(false);
  const [showPermsModal, setShowPermsModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Active User for editing / permissions
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [editingPermissions, setEditingPermissions] = useState<string[]>([]);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // New / Edit User Form
  const [userFormData, setUserFormData] = useState<Partial<User> & { password?: string }>({
    name: '',
    username: '',
    email: '',
    phone: '03456868698',
    role: 'staff',
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    permissions: []
  });

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await api.getUsers({
        role: selectedRole !== 'all' ? selectedRole : undefined,
        search: searchQuery || undefined
      });
      setUsers(data);
    } catch (e) {
      console.error('Failed to load users', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [selectedRole]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers();
  };

  const handleOpenAddUser = () => {
    setActiveUser(null);
    setUserFormData({
      name: '',
      username: '',
      email: '',
      phone: '03456868698',
      role: 'staff',
      status: 'active',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      permissions: ROLE_DEFINITIONS.staff.defaultPermissions
    });
    setShowUserModal(true);
  };

  const handleOpenEditUser = (user: User) => {
    setActiveUser(user);
    setUserFormData({
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      avatar: user.avatar,
      permissions: user.permissions
    });
    setShowUserModal(true);
  };

  const handleOpenPermissions = (user: User) => {
    setActiveUser(user);
    setEditingPermissions([...user.permissions]);
    setShowPermsModal(true);
  };

  const handleOpenPasswordModal = (user: User) => {
    setActiveUser(user);
    setNewPassword('');
    setShowPasswordModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (activeUser) {
        await api.updateUser(activeUser.id, userFormData);
      } else {
        await api.createUser({
          ...userFormData,
          name: userFormData.name || 'New User',
          username: userFormData.username || `user_${Date.now()}`,
          email: userFormData.email || `user_${Date.now()}@supremepublicschool.edu.pk`,
          role: userFormData.role as UserRole,
          permissions: userFormData.permissions || ROLE_DEFINITIONS[userFormData.role as UserRole]?.defaultPermissions || []
        });
      }
      setShowUserModal(false);
      confetti({ particleCount: 50, spread: 50 });
      await loadUsers();
    } catch (e: any) {
      alert(e.message || 'Failed to save user');
    }
  };

  const handleSavePermissions = async () => {
    if (!activeUser) return;
    try {
      await api.updateUserPermissions(activeUser.id, editingPermissions);
      setShowPermsModal(false);
      confetti({ particleCount: 60, spread: 50 });
      await loadUsers();
    } catch (e: any) {
      alert(e.message || 'Failed to update permissions');
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !newPassword) return;
    try {
      await api.changeUserPassword(activeUser.id, { newPassword });
      setShowPasswordModal(false);
      alert(`Password for ${activeUser.name} updated successfully!`);
    } catch (e: any) {
      alert(e.message || 'Failed to update password');
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (user.role === 'admin' && user.id === currentUser?.id) {
      alert('You cannot delete your own active administrator account.');
      return;
    }
    if (!window.confirm(`Are you sure you want to permanently delete user "${user.name}" (${user.username})?`)) return;
    try {
      await api.deleteUser(user.id);
      await loadUsers();
    } catch (e: any) {
      alert(e.message || 'Failed to delete user');
    }
  };

  const togglePermissionKey = (key: string) => {
    if (editingPermissions.includes('*')) {
      // If full access was on, turn it off and apply all except this one
      setEditingPermissions(editingPermissions.filter(p => p !== '*'));
      return;
    }
    if (editingPermissions.includes(key)) {
      setEditingPermissions(editingPermissions.filter(p => p !== key));
    } else {
      setEditingPermissions([...editingPermissions, key]);
    }
  };

  const handleRoleChangeInForm = (newRole: UserRole) => {
    const defaultPerms = ROLE_DEFINITIONS[newRole]?.defaultPermissions || [];
    setUserFormData({
      ...userFormData,
      role: newRole,
      permissions: defaultPerms
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <span>Role-Based Access Control (RBAC) & User Management</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Administer profiles, custom permission sets, and security access for Admin, Principal, Teachers, Students & Staff.
          </p>
        </div>

        <button
          id="add-user-button"
          onClick={handleOpenAddUser}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New System User</span>
        </button>
      </div>

      {/* Admin Tab Navigation */}
      <div className="flex items-center gap-3 border-b border-white/10 pb-3">
        <button
          onClick={() => setActiveAdminTab('users')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm ${
            activeAdminTab === 'users'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 border border-blue-400/30'
              : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 border border-white/10'
          }`}
        >
          <Users className="w-4 h-4 text-blue-400" />
          <span>User Directories & RBAC</span>
        </button>
        <button
          onClick={() => setActiveAdminTab('credentials')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm ${
            activeAdminTab === 'credentials'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 border border-blue-400/30'
              : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 border border-white/10'
          }`}
        >
          <KeyRound className="w-4 h-4 text-amber-400" />
          <span>🔐 All Credentials & Password Update Audit</span>
        </button>
      </div>

      {activeAdminTab === 'credentials' ? (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Supreme Public School Master Credentials Vault & Password Last Updated Audit Log</span>
            </div>
            <span className="font-mono bg-amber-500/20 px-3 py-1 rounded-xl text-amber-200 border border-amber-500/30">
              Total Accounts: {users.length}
            </span>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden shadow-xl border border-white/10">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 text-slate-400 uppercase text-[11px] tracking-wider border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4">User & Role</th>
                    <th className="py-3 px-4">Username / Login ID</th>
                    <th className="py-3 px-4">Email Address</th>
                    <th className="py-3 px-4">Current Password</th>
                    <th className="py-3 px-4">Password Last Updated</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map((u) => {
                    const roleObj = ROLE_DEFINITIONS[u.role] || ROLE_DEFINITIONS.staff;
                    const isRevealed = revealedPasswords[u.id];
                    const passText = 'Managed by Firebase Auth (hidden)';
                    const updatedAt = u.passwordUpdatedAt || 'Managed by Firebase Auth';
                    return (
                      <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={u.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                              alt={u.name}
                              className="w-9 h-9 rounded-xl object-cover border border-white/10 shrink-0"
                            />
                            <div>
                              <span className="font-bold text-white block">{u.name}</span>
                              <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase border ${roleObj.badgeColor} inline-block mt-0.5`}>
                                {u.role}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-mono text-blue-400 font-semibold bg-blue-500/10 px-2.5 py-1 rounded-lg border border-blue-500/20">
                            {u.username}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <span className="text-slate-300">{u.email}</span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-emerald-300 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-white/10">
                              {isRevealed ? passText : '••••••••••••'}
                            </span>
                            <button
                              onClick={() => toggleRevealPassword(u.id)}
                              className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
                              title={isRevealed ? 'Hide Password' : 'Reveal Password'}
                            >
                              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="text-slate-300 font-mono text-[11px] bg-white/5 px-2.5 py-1 rounded-lg border border-white/10 flex items-center gap-1.5 w-fit">
                            <KeyRound className="w-3 h-3 text-amber-400" />
                            {updatedAt}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleOpenPasswordModal(u)}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 font-semibold text-[11px] flex items-center gap-1.5 ml-auto transition-all shadow-sm"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Update Password</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Role Summary Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {(Object.keys(ROLE_DEFINITIONS) as UserRole[]).map((rKey) => {
              const rDef = ROLE_DEFINITIONS[rKey];
              const count = users.filter(u => u.role === rKey).length;
              const isSelected = selectedRole === rKey;
              return (
                <button
                  key={rKey}
                  onClick={() => setSelectedRole(isSelected ? 'all' : rKey)}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'bg-slate-900 border-blue-500 ring-2 ring-blue-500/30'
                      : 'bg-slate-950/60 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase border ${rDef.badgeColor}`}>
                      {rKey}
                    </span>
                    <span className="text-xs font-bold text-white">{count}</span>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-200 line-clamp-1">{rDef.displayName}</p>
                  <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{rDef.description}</p>
                </button>
              );
            })}
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 glass-panel p-3 rounded-2xl">
            <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:w-auto flex-1">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Search user by name, username, or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                Search
              </button>
            </form>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Roles</option>
                <option value="admin">Super Admin</option>
                <option value="principal">Principal</option>
                <option value="teacher">Teacher</option>
                <option value="student">Student</option>
                <option value="staff">Staff (Accounts)</option>
              </select>
              <button
                onClick={loadUsers}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10"
                title="Refresh Users"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Users Directory Table */}
          <div className="glass-panel rounded-2xl overflow-hidden shadow-xl border border-white/10">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 text-slate-400 uppercase text-[11px] tracking-wider border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4">User Profile</th>
                    <th className="py-3 px-4">Assigned Role</th>
                    <th className="py-3 px-4">RBAC Permissions</th>
                    <th className="py-3 px-4">Contact Info</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Security Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        Loading users directory...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No users matching criteria found.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const roleObj = ROLE_DEFINITIONS[u.role] || ROLE_DEFINITIONS.staff;
                      const isWildcard = u.permissions.includes('*');
                      return (
                        <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={u.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                                alt={u.name}
                                className="w-10 h-10 rounded-xl object-cover border border-white/10 shrink-0"
                              />
                              <div>
                                <span className="font-bold text-white block text-sm">{u.name}</span>
                                <span className="text-[11px] text-slate-400 font-mono">@{u.username}</span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${roleObj.badgeColor}`}>
                              {u.role}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5 flex-wrap max-w-xs">
                              {isWildcard ? (
                                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                  Full Access (*)
                                </span>
                              ) : (
                                <>
                                  <span className="text-[11px] text-slate-300 font-medium">
                                    {u.permissions.length} module permissions
                                  </span>
                                  <button
                                    onClick={() => handleOpenPermissions(u)}
                                    className="text-[11px] text-blue-400 hover:underline cursor-pointer"
                                  >
                                    (Inspect)
                                  </button>
                                </>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="space-y-0.5 text-[11px]">
                              <span className="text-slate-300 block">{u.email}</span>
                              <span className="text-slate-400 block">{u.phone || '03456868698'}</span>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                u.status === 'active'
                                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                  : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                              }`}
                            >
                              {u.status}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenPermissions(u)}
                                className="p-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/25 transition-colors"
                                title="Edit Permissions"
                              >
                                <Shield className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleOpenPasswordModal(u)}
                                className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/25 transition-colors"
                                title="Reset Password"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleOpenEditUser(u)}
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
                                title="Edit Details"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u)}
                                className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 transition-colors"
                                title="Delete User"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal 1: Create / Edit User Details */}
      {showUserModal && (
        <Modal
          isOpen={showUserModal}
          onClose={() => setShowUserModal(false)}
          title={activeUser ? `Edit User: ${activeUser.name}` : 'Register New System User'}
        >
          <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-300 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={userFormData.name}
                  onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                  placeholder="e.g. Sir Muhammad Ali"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1.5">Username (Login Handle)</label>
                <input
                  type="text"
                  value={userFormData.username}
                  onChange={(e) => setUserFormData({ ...userFormData, username: e.target.value })}
                  placeholder="e.g. teacher_ali"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={userFormData.email}
                  onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                  placeholder="e.g. staff@supremepublicschool.edu.pk"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1.5">Phone Number</label>
                <input
                  type="text"
                  value={userFormData.phone}
                  onChange={(e) => setUserFormData({ ...userFormData, phone: e.target.value })}
                  placeholder="03456868698"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1.5">RBAC Role Assignment</label>
                <select
                  value={userFormData.role}
                  onChange={(e) => handleRoleChangeInForm(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="admin">Super Admin (Full System Control)</option>
                  <option value="principal">Principal (Managed exclusively via System Settings)</option>
                  <option value="teacher">Teacher (Classroom & Marks Entry)</option>
                  <option value="student">Student (Self-service Portal)</option>
                  <option value="staff">Staff (Accounts, Fees & Admissions)</option>
                </select>
                {userFormData.role === 'principal' && (
                  <p className="text-[11px] text-amber-400 mt-1.5 flex items-center gap-1.5 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>Official Principal name & institution head assignment is managed exclusively via <strong>Admin Settings → School Information</strong>.</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1.5">Account Status</label>
                <select
                  value={userFormData.status}
                  onChange={(e) => setUserFormData({ ...userFormData, status: e.target.value as any })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive / Suspended</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1.5">Avatar Image URL or Cloudinary CDN</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={userFormData.avatar}
                  onChange={(e) => setUserFormData({ ...userFormData, avatar: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white font-mono focus:outline-none"
                />
                <CloudinaryUploader
                  onUploadSuccess={(url) => setUserFormData({ ...userFormData, avatar: url })}
                  folder="supremepublicschool/avatars"
                  buttonText="Upload Avatar"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowUserModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                <Save className="w-4 h-4" />
                <span>{activeUser ? 'Save Changes' : 'Create User'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal 2: Edit Granular Permissions Matrix */}
      {showPermsModal && activeUser && (
        <Modal
          isOpen={showPermsModal}
          onClose={() => setShowPermsModal(false)}
          title={`Granular Permissions: ${activeUser.name} (${activeUser.role.toUpperCase()})`}
        >
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1 text-xs">
            <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-between">
              <div>
                <span className="font-bold text-white block">Wildcard Administrator Mode (*)</span>
                <span className="text-[11px] text-slate-400">Grants unrestricted bypass across all present and future modules</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (editingPermissions.includes('*')) {
                    setEditingPermissions([]);
                  } else {
                    setEditingPermissions(['*']);
                  }
                }}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs border transition-all ${
                  editingPermissions.includes('*')
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/25'
                    : 'bg-slate-800 text-slate-300 border-white/15'
                }`}
              >
                {editingPermissions.includes('*') ? 'ENABLED (*)' : 'ENABLE (*)'}
              </button>
            </div>

            {/* Modules Checkboxes */}
            <div className="space-y-4 pt-2">
              {RBAC_MODULES.map((mod) => (
                <div key={mod.id} className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <div>
                      <span className="text-[11px] uppercase font-bold text-slate-400 block">{mod.category}</span>
                      <h4 className="font-bold text-white text-sm">{mod.name}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const allModuleKeys = mod.actions.map(a => a.key);
                        const hasAll = allModuleKeys.every(k => editingPermissions.includes(k));
                        if (hasAll) {
                          setEditingPermissions(editingPermissions.filter(p => !allModuleKeys.includes(p)));
                        } else {
                          const newPerms = Array.from(new Set([...editingPermissions, ...allModuleKeys]));
                          setEditingPermissions(newPerms);
                        }
                      }}
                      className="text-[11px] text-blue-400 hover:underline font-medium"
                    >
                      Toggle All in Module
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {mod.actions.map((act) => {
                      const isChecked = editingPermissions.includes('*') || editingPermissions.includes(act.key);
                      return (
                        <button
                          type="button"
                          key={act.key}
                          onClick={() => togglePermissionKey(act.key)}
                          className={`p-2.5 rounded-xl text-left border flex items-start justify-between gap-2 transition-all ${
                            isChecked
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-white'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                          }`}
                        >
                          <div>
                            <span className="font-semibold text-[11px] block">{act.label}</span>
                            <span className="font-mono text-[11px] text-slate-400">{act.key}</span>
                          </div>
                          <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 ${
                            isChecked ? 'bg-emerald-500 text-white' : 'border border-slate-600'
                          }`}>
                            {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/10 sticky bottom-0 bg-slate-900/90 py-2">
              <button
                type="button"
                onClick={() => setShowPermsModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePermissions}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-2 shadow-lg shadow-emerald-500/25"
              >
                <Save className="w-4 h-4" />
                <span>Save Permissions Matrix</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal 3: Reset Password */}
      {showPasswordModal && activeUser && (
        <Modal
          isOpen={showPasswordModal}
          onClose={() => setShowPasswordModal(false)}
          title={`Reset Password for: ${activeUser.name}`}
        >
          <form onSubmit={handleSavePassword} className="space-y-4 text-xs">
            <p className="text-slate-400">
              Set a new login password for username <strong className="text-white">@{activeUser.username}</strong>.
            </p>

            <div>
              <label className="block font-medium text-slate-300 mb-1.5">New Password</label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min 6 characters)..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold flex items-center gap-2 shadow-lg shadow-amber-500/25"
              >
                <KeyRound className="w-4 h-4" />
                <span>Save New Password</span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
