import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  Megaphone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import type {
  NoticeCategory,
  SiteNoticeRecord,
  UserDirectoryEntry,
  UserDirectoryStatus,
} from '../services/userData';
import { isValidEmail } from '../utils/authValidation';
import { validateVaultPasswordPair } from '../utils/crypto';
import { isSafeAvatarUrl } from './ProfileSettingsModal';

export type AdminPanelTab = 'notice' | 'users' | 'credentials';
type UserStatusFilter = 'all' | UserDirectoryStatus;

interface AdminPanelModalProps {
  open: boolean;
  initialTab: AdminPanelTab;
  onClose: () => void;
  currentAdminEmail: string;
  siteNotice: SiteNoticeRecord | null;
  requireApproval: boolean;
  onToggleRequireApproval: (next: boolean) => Promise<void>;
  onSaveSiteNotice: (payload: {
    noticeType: NoticeCategory;
    eventTitle: string;
    noticeText: string;
    noticeEnabled: boolean;
  }) => Promise<void>;
  onLoadUsers: () => Promise<UserDirectoryEntry[]>;
  onToggleUserStatus: (uid: string, nextStatus: UserDirectoryStatus) => Promise<void>;
  onDeleteUserAccount: (uid: string) => Promise<void>;
  onPurgeUserEntry: (uid: string) => Promise<void>;
  onUpdateAdminPassword: (newPassword: string) => Promise<string | null>;
  onUpdateAdminEmail: (newEmail: string) => Promise<string | null>;
}

export function AdminPanelModal({
  open,
  initialTab,
  onClose,
  currentAdminEmail,
  siteNotice,
  requireApproval,
  onToggleRequireApproval,
  onSaveSiteNotice,
  onLoadUsers,
  onToggleUserStatus,
  onDeleteUserAccount,
  onPurgeUserEntry,
  onUpdateAdminPassword,
  onUpdateAdminEmail,
}: AdminPanelModalProps) {
  const [tab, setTab] = useState<AdminPanelTab>(initialTab);

  // Notice & Event state
  const [noticeType, setNoticeType] = useState<NoticeCategory>(
    siteNotice?.noticeType || 'normal'
  );
  const [eventTitle, setEventTitle] = useState(siteNotice?.eventTitle || '');
  const [noticeText, setNoticeText] = useState(siteNotice?.noticeText || '');
  const [noticeEnabled, setNoticeEnabled] = useState(Boolean(siteNotice?.noticeEnabled));
  const [noticeBusy, setNoticeBusy] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  // User Control state
  const [users, setUsers] = useState<UserDirectoryEntry[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersErr, setUsersErr] = useState<string | null>(null);
  const [userQuery, setUserQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>('all');
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [approvalBusy, setApprovalBusy] = useState(false);

  // Admin Credentials state
  const [adminEmailInput, setAdminEmailInput] = useState(currentAdminEmail);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [emailMsg, setEmailMsg] = useState<string | null>(null);

  const [adminPass, setAdminPass] = useState('');
  const [adminPassConfirm, setAdminPassConfirm] = useState('');
  const [passBusy, setPassBusy] = useState(false);
  const [passErr, setPassErr] = useState<string | null>(null);
  const [passMsg, setPassMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setNoticeType(siteNotice?.noticeType || 'normal');
    setEventTitle(siteNotice?.eventTitle || '');
    setNoticeText(siteNotice?.noticeText || '');
    setNoticeEnabled(Boolean(siteNotice?.noticeEnabled));
    setNoticeMsg(null);
    setConfirmDeleteUid(null);
    setAdminEmailInput(currentAdminEmail);
    setEmailErr(null);
    setEmailMsg(null);
    setPassErr(null);
    setPassMsg(null);
  }, [open, initialTab, siteNotice, currentAdminEmail]);

  const fetchUsers = async () => {
    setUsersLoading(true);
    setUsersErr(null);
    try {
      const list = await onLoadUsers();
      setUsers(list);
    } catch {
      setUsersErr('Could not load user directory right now.');
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (open && tab === 'users') {
      void fetchUsers();
    }
  }, [open, tab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const statusCounts = {
    all: users.length,
    pending: users.filter((u) => u.status === 'pending').length,
    active: users.filter((u) => u.status === 'active').length,
    restricted: users.filter((u) => u.status === 'restricted').length,
    deleted: users.filter((u) => u.status === 'deleted').length,
  };

  const filteredUsers = users.filter((u) => {
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    const q = userQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q)
    );
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#06223b]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="neu-board max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] p-5 sm:rounded-[28px] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#06223b]/15 pb-4 dark:border-[#eaf6ff]/12">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
            <h2
              id="admin-panel-title"
              className="font-display text-lg font-bold text-[#06223b] dark:text-[#eaf6ff]"
            >
              Admin Control Center
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin panel"
            className="btn-3d btn-3d-surface flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="tray-3d mt-4 grid grid-cols-3 gap-1.5 rounded-2xl p-1.5">
          <button
            type="button"
            onClick={() => setTab('notice')}
            className={`btn-3d flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold ${
              tab === 'notice' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Emergency Notice</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`btn-3d flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold ${
              tab === 'users' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
            }`}
          >
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">User Control</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('credentials')}
            className={`btn-3d flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold ${
              tab === 'credentials' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Admin Login</span>
          </button>
        </div>

        {/* TAB 1: Main Notice, Emergency Alert & Event */}
        {tab === 'notice' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setNoticeBusy(true);
              setNoticeMsg(null);
              try {
                await onSaveSiteNotice({
                  noticeType,
                  eventTitle,
                  noticeText,
                  noticeEnabled,
                });
                setNoticeMsg(
                  noticeEnabled
                    ? 'Notice published live across all users!'
                    : 'Notice saved (currently hidden).'
                );
              } finally {
                setNoticeBusy(false);
              }
            }}
            className="mt-5 space-y-4"
          >
            <div>
              <span className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                Notice Type
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setNoticeType('normal')}
                  className={`btn-3d flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold ${
                    noticeType === 'normal' ? 'btn-3d-primary' : 'btn-3d-surface'
                  }`}
                >
                  <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Notice</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNoticeType('emergency')}
                  className={`btn-3d flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold ${
                    noticeType === 'emergency' ? 'btn-3d-danger-soft' : 'btn-3d-surface'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Emergency</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNoticeType('event')}
                  className={`btn-3d flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold ${
                    noticeType === 'event' ? 'btn-3d-primary' : 'btn-3d-surface'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Event</span>
                </button>
              </div>
            </div>

            {noticeType !== 'normal' && (
              <div>
                <label
                  htmlFor="admin-event-title"
                  className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                >
                  {noticeType === 'emergency' ? 'Emergency Alert Title' : 'Event Title'}
                </label>
                <input
                  id="admin-event-title"
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  maxLength={80}
                  placeholder={
                    noticeType === 'emergency'
                      ? 'e.g. Urgent Maintenance Alert'
                      : 'e.g. Live Creator Event Tonight 9 PM'
                  }
                  className="input-recessed mt-1.5 h-11 w-full rounded-xl px-3.5 text-sm font-semibold focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="admin-notice-body"
                className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
              >
                Message for All Users
              </label>
              <textarea
                id="admin-notice-body"
                rows={3}
                value={noticeText}
                onChange={(e) => setNoticeText(e.target.value)}
                maxLength={240}
                placeholder="Write your notice, emergency update, or event details..."
                className="input-recessed mt-1.5 w-full rounded-xl p-3.5 text-sm font-medium focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-[#082947]/8 px-4 py-3 text-xs font-bold text-[#06223b] dark:bg-[#55b9f3]/10 dark:text-[#eaf6ff]">
              <span>Show Live on Home Screen</span>
              <input
                type="checkbox"
                checked={noticeEnabled}
                onChange={(e) => setNoticeEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#082947]"
              />
            </label>

            {noticeMsg && (
              <p role="status" className="text-xs font-bold text-[#06223b] dark:text-[#55b9f3]">
                {noticeMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={noticeBusy}
              className="btn-3d btn-3d-primary min-h-[44px] w-full cursor-pointer rounded-xl px-5 text-xs font-bold"
            >
              {noticeBusy ? 'Publishing...' : 'Publish Notice / Event'}
            </button>
          </form>
        )}

        {/* TAB 2: User Management, User Approval & Account Deletion */}
        {tab === 'users' && (
          <div className="mt-5 space-y-4">
            {/* User Approval Policy Toggle */}
            <div className="neu-inset-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                  <CheckCircle2 className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
                  <span>Require Admin Approval for New Users</span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                  {requireApproval
                    ? 'ON: New accounts wait in Pending status until Admin approves them.'
                    : 'OFF: New accounts enter immediately (you can still approve, restrict, or delete anyone).'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={requireApproval}
                disabled={approvalBusy}
                onClick={async () => {
                  setApprovalBusy(true);
                  try {
                    await onToggleRequireApproval(!requireApproval);
                  } finally {
                    setApprovalBusy(false);
                  }
                }}
                className={`btn-3d min-h-[36px] shrink-0 cursor-pointer rounded-xl px-3.5 text-xs font-bold ${
                  requireApproval ? 'btn-3d-primary' : 'btn-3d-surface'
                }`}
              >
                {approvalBusy ? 'Saving...' : requireApproval ? 'Approval ON' : 'Approval OFF'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Search user name or email..."
                  aria-label="Search users"
                  className="input-recessed h-10 w-full rounded-xl pr-3 pl-10 text-xs font-semibold focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={fetchUsers}
                disabled={usersLoading}
                className="btn-3d btn-3d-surface inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${usersLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {/* Status Filter Bar */}
            <div className="tray-3d grid grid-cols-5 gap-1 rounded-xl p-1">
              {(
                [
                  { id: 'all', label: `All (${statusCounts.all})` },
                  { id: 'pending', label: `Pending (${statusCounts.pending})` },
                  { id: 'active', label: `Active (${statusCounts.active})` },
                  { id: 'restricted', label: `Blocked (${statusCounts.restricted})` },
                  { id: 'deleted', label: `Deleted (${statusCounts.deleted})` },
                ] as { id: UserStatusFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`btn-3d min-h-[32px] cursor-pointer truncate rounded-lg px-1.5 text-[11px] font-bold ${
                    statusFilter === f.id ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {usersErr && (
              <p role="alert" className="text-xs font-bold text-[#991b1b] dark:text-red-200">
                {usersErr}
              </p>
            )}

            {usersLoading ? (
              <p className="py-8 text-center text-xs font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
                Loading registered users...
              </p>
            ) : filteredUsers.length === 0 ? (
              <p className="py-8 text-center text-xs font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
                No users in this view yet. Users appear automatically when they open Alosh Web.
              </p>
            ) : (
              <ul className="divide-y divide-[#06223b]/15 border-t border-b border-[#06223b]/15 dark:divide-[#eaf6ff]/12 dark:border-[#eaf6ff]/12">
                {filteredUsers.map((u) => {
                  const isSelfAdmin =
                    u.email.toLowerCase() === currentAdminEmail.toLowerCase() ||
                    u.email.toLowerCase() === 'mdsabuj13201@gmail.com';
                  const hasAvatar = isSafeAvatarUrl(u.photoUrl);
                  const confirmingDelete = confirmDeleteUid === u.uid;
                  return (
                    <li
                      key={u.uid}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#082947] text-sm font-bold text-[#f2faff]">
                          {hasAvatar ? (
                            <img
                              src={
                                u.photoUrl.startsWith('/avatars/')
                                  ? `${import.meta.env.BASE_URL}${u.photoUrl.slice(1)}`
                                  : u.photoUrl
                              }
                              alt={u.displayName || u.email}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            (u.displayName || u.email || 'U').charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                              {u.displayName || 'Alosh User'}
                            </span>
                            {isSelfAdmin ? (
                              <span className="rounded bg-[#082947] px-1.5 py-0.5 text-[10px] font-bold text-[#ffea00]">
                                ADMIN
                              </span>
                            ) : u.status === 'pending' ? (
                              <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:text-amber-300">
                                <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                                PENDING
                              </span>
                            ) : u.status === 'restricted' ? (
                              <span className="rounded bg-[#991b1b] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                RESTRICTED
                              </span>
                            ) : u.status === 'deleted' ? (
                              <span className="rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                                DELETED
                              </span>
                            ) : (
                              <span className="rounded bg-emerald-700/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                                APPROVED
                              </span>
                            )}
                          </div>
                          <div className="truncate font-mono text-[11px] text-[#0c3b61] dark:text-[#9bc4e2]">
                            {u.email || u.uid}
                          </div>
                        </div>
                      </div>

                      {!isSelfAdmin && (
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          {u.status === 'deleted' ? (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await onToggleUserStatus(u.uid, 'active');
                                  setUsers((prev) =>
                                    prev.map((row) =>
                                      row.uid === u.uid ? { ...row, status: 'active' } : row
                                    )
                                  );
                                }}
                                className="btn-3d btn-3d-primary inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-3 text-[11px] font-bold"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Restore</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await onPurgeUserEntry(u.uid);
                                  setUsers((prev) => prev.filter((row) => row.uid !== u.uid));
                                }}
                                className="btn-3d btn-3d-danger-soft inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Erase Row</span>
                              </button>
                            </>
                          ) : confirmingDelete ? (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteUserAccount(u.uid);
                                  setUsers((prev) =>
                                    prev.map((row) =>
                                      row.uid === u.uid
                                        ? {
                                            ...row,
                                            displayName: 'Deleted User',
                                            photoUrl: '',
                                            status: 'deleted',
                                          }
                                        : row
                                    )
                                  );
                                  setConfirmDeleteUid(null);
                                }}
                                className="btn-3d btn-3d-danger-soft min-h-[34px] cursor-pointer rounded-xl px-3 text-[11px] font-bold"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUid(null)}
                                className="btn-3d btn-3d-surface min-h-[34px] cursor-pointer rounded-xl px-2.5 text-[11px] font-bold"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              {u.status === 'pending' || u.status === 'restricted' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onToggleUserStatus(u.uid, 'active');
                                    setUsers((prev) =>
                                      prev.map((row) =>
                                        row.uid === u.uid ? { ...row, status: 'active' } : row
                                      )
                                    );
                                  }}
                                  className="btn-3d btn-3d-primary inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-3 text-[11px] font-bold"
                                >
                                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Approve</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onToggleUserStatus(u.uid, 'restricted');
                                    setUsers((prev) =>
                                      prev.map((row) =>
                                        row.uid === u.uid ? { ...row, status: 'restricted' } : row
                                      )
                                    );
                                  }}
                                  className="btn-3d btn-3d-surface inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-3 text-[11px] font-bold"
                                >
                                  <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Restrict</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUid(u.uid)}
                                aria-label={`Delete account ${u.email}`}
                                title="Delete User Account"
                                className="btn-3d btn-3d-danger-soft inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* TAB 3: Admin Gmail & Password Change */}
        {tab === 'credentials' && (
          <div className="mt-5 space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setEmailErr(null);
                setEmailMsg(null);
                if (!isValidEmail(adminEmailInput)) {
                  setEmailErr('Enter a valid Gmail address.');
                  return;
                }
                setEmailBusy(true);
                try {
                  const err = await onUpdateAdminEmail(adminEmailInput.trim());
                  if (err) {
                    setEmailErr(err);
                  } else {
                    setEmailMsg(
                      'Admin Gmail updated! Check your new Gmail inbox if confirmation is required.'
                    );
                  }
                } finally {
                  setEmailBusy(false);
                }
              }}
              noValidate
              className="neu-inset-panel space-y-3 rounded-2xl p-4"
            >
              <h3 className="flex items-center gap-2 text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                <Mail className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
                <span>Change Admin Gmail</span>
              </h3>
              <p className="text-[11px] leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                Update your Admin login Gmail and assign Admin access to the new Gmail.
              </p>
              <input
                type="email"
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                placeholder="newadmin@gmail.com"
                className="input-recessed h-10 w-full rounded-xl px-3.5 text-sm font-semibold focus:outline-none"
              />
              {emailErr && (
                <p role="alert" className="text-xs font-bold text-[#991b1b] dark:text-red-200">
                  {emailErr}
                </p>
              )}
              {emailMsg && (
                <p role="status" className="text-xs font-bold text-[#06223b] dark:text-[#55b9f3]">
                  {emailMsg}
                </p>
              )}
              <button
                type="submit"
                disabled={emailBusy}
                className="btn-3d btn-3d-primary min-h-[40px] cursor-pointer rounded-xl px-4 text-xs font-bold"
              >
                {emailBusy ? 'Updating Gmail...' : 'Update Admin Gmail'}
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPassErr(null);
                setPassMsg(null);
                const err = validateVaultPasswordPair(adminPass, adminPassConfirm);
                if (err) {
                  setPassErr(err);
                  return;
                }
                setPassBusy(true);
                try {
                  const res = await onUpdateAdminPassword(adminPass);
                  if (res) {
                    setPassErr(res);
                  } else {
                    setAdminPass('');
                    setAdminPassConfirm('');
                    setPassMsg('Admin password updated successfully!');
                  }
                } finally {
                  setPassBusy(false);
                }
              }}
              noValidate
              className="neu-inset-panel space-y-3 rounded-2xl p-4"
            >
              <h3 className="flex items-center gap-2 text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
                <ShieldAlert className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
                <span>Change Admin Password</span>
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="password"
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  placeholder="New Admin password"
                  autoComplete="new-password"
                  className="input-recessed h-10 rounded-xl px-3 text-sm font-semibold focus:outline-none"
                />
                <input
                  type="password"
                  value={adminPassConfirm}
                  onChange={(e) => setAdminPassConfirm(e.target.value)}
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  className="input-recessed h-10 rounded-xl px-3 text-sm font-semibold focus:outline-none"
                />
              </div>
              {passErr && (
                <p role="alert" className="text-xs font-bold text-[#991b1b] dark:text-red-200">
                  {passErr}
                </p>
              )}
              {passMsg && (
                <p role="status" className="text-xs font-bold text-[#06223b] dark:text-[#55b9f3]">
                  {passMsg}
                </p>
              )}
              <button
                type="submit"
                disabled={passBusy}
                className="btn-3d btn-3d-primary min-h-[40px] cursor-pointer rounded-xl px-4 text-xs font-bold"
              >
                {passBusy ? 'Updating Password...' : 'Update Admin Password'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
