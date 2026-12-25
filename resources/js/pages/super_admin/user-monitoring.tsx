import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User } from '@/types';
import { Head, router, usePage, Link, useForm } from '@inertiajs/react';
import { ArrowUpDown, UserIcon, Check, Clock, Eye, MoreHorizontal, MoreVertical, Pencil, Search, Trash2, X, Key, Shield, Plus, Users, UserCheck, UserX, Activity, LayoutGrid, List, Upload, Info } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { getFullName } from '@/types';
import { KpiCard } from '@/components/agro-profiler/kpi-card';
import { ExportButtons } from '@/components/agro-profiler/export-buttons';
import { Pagination } from '@/components/agro-profiler/pagination';
import { exportToCsv, exportToPdf } from '@/lib/export';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'User Monitoring',
        href: '/super-admin/users',
    },
];

type SortField = 'first_name' | 'last_name' | 'email' | 'registration_status' | 'is_active_session' | 'created_at';
type SortOrder = 'asc' | 'desc';

interface UserWithFullDetails extends User {
    full_name: string;
    custom_privileges: Array<{
        id: number;
        name: string;
        display_name: string;
        module: string;
        granted: boolean;
    }>;
    role_permissions: Array<{
        id: number;
        name: string;
        display_name: string;
        module: string;
    }>;
    custom_privileges_count: number;
    role_permissions_count: number;
}

export default function UserMonitoring() {
    const { users, permissions, roles = [], errors = {} } = usePage<{
        users: UserWithFullDetails[];
        permissions?: Record<string, Array<{id: number; name: string; display_name: string; description: string}>>;
        roles?: Array<{ id: number; name: string }>;
        errors?: Record<string, string>;
    }>().props;
    const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
    const [creatingUser, setCreatingUser] = useState(false);
    const [createAvatarFile, setCreateAvatarFile] = useState<File | null>(null);
    const [createAvatarPreview, setCreateAvatarPreview] = useState<string | null>(null);
    const [createForm, setCreateForm] = useState({
        first_name: '',
        middle_name: '',
        last_name: '',
        gender: 'male',
        dob: '1995-01-01',
        email: '',
        contact_number: '',
        street: '',
        barangay: '',
        municipality: 'Digos City',
        province: 'Davao del Sur',
        postal_code: '8002',
        role_id: roles[0]?.id ? String(roles[0].id) : '',
        registration_status: 'approved',
        password: '',
        password_confirmation: '',
    });

    const openCreateUserModal = () => {
        setCreateAvatarFile(null);
        setCreateAvatarPreview(null);
        setCreateForm({
            first_name: '',
            middle_name: '',
            last_name: '',
            gender: 'male',
            dob: '1995-01-01',
            email: '',
            contact_number: '',
            street: '',
            barangay: '',
            municipality: 'Digos City',
            province: 'Davao del Sur',
            postal_code: '8002',
            role_id: roles[0]?.id ? String(roles[0].id) : '',
            registration_status: 'approved',
            password: '',
            password_confirmation: '',
        });
        setIsCreateUserOpen(true);
    };

    const handleCreateAvatarChange = (file: File | null) => {
        setCreateAvatarFile(file);
        if (createAvatarPreview) URL.revokeObjectURL(createAvatarPreview);
        setCreateAvatarPreview(file ? URL.createObjectURL(file) : null);
    };

    const handleCreateUser = (e: React.FormEvent) => {
        e.preventDefault();
        const fd = new FormData();
        Object.entries(createForm).forEach(([k, v]) => {
            if (v !== null && v !== undefined) fd.append(k, v);
        });
        if (createAvatarFile) {
            fd.append('avatar', createAvatarFile);
        }
        setCreatingUser(true);
        router.post('/super-admin/users', fd, {
            preserveScroll: true,
            onSuccess: () => {
                setIsCreateUserOpen(false);
                handleCreateAvatarChange(null);
            },
            onFinish: () => setCreatingUser(false),
        });
    };
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState<SortField>('created_at');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [sessionFilter, setSessionFilter] = useState<string>('all');
    const [selectedUser, setSelectedUser] = useState<UserWithFullDetails | null>(null);
    const [showPrivilegesDialog, setShowPrivilegesDialog] = useState(false);
    const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
    const [isEditUserOpen, setIsEditUserOpen] = useState(false);
    const [detailsUser, setDetailsUser] = useState<UserWithFullDetails | null>(null);
    const [editUserForm, setEditUserForm] = useState<{
        id: number | null;
        first_name: string;
        middle_name: string;
        last_name: string;
        email: string;
        avatar: File | null;
        avatar_preview: string | null;
    }>({
        id: null,
        first_name: '',
        middle_name: '',
        last_name: '',
        email: '',
        avatar: null,
        avatar_preview: null,
    });
    const [savingUser, setSavingUser] = useState(false);

    const openEditUserModal = (user: UserWithFullDetails) => {
        setEditUserForm({
            id: user.id,
            first_name: user.first_name || '',
            middle_name: user.middle_name || '',
            last_name: user.last_name || '',
            email: user.email || '',
            avatar: null,
            avatar_preview: user.avatar || null,
        });
        setIsEditUserOpen(true);
    };

    const handleSaveUserProfile = () => {
        if (!editUserForm.id) return;
        setSavingUser(true);
        const payload: Record<string, any> = {
            _method: 'put',
            first_name: editUserForm.first_name,
            middle_name: editUserForm.middle_name,
            last_name: editUserForm.last_name,
            email: editUserForm.email,
        };
        if (editUserForm.avatar) {
            payload.avatar = editUserForm.avatar;
        }
        router.post(`/super-admin/users/${editUserForm.id}`, payload, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setIsEditUserOpen(false);
            },
            onFinish: () => setSavingUser(false),
        });
    };
    const [newPrivilege, setNewPrivilege] = useState({ permission_id: '', granted: true, remarks: '' });
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Filter and sort users
    const filteredUsers = useMemo(() => {
        let result = [...users];

        // Search filter
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            result = result.filter(
                (user) =>
                    user.first_name.toLowerCase().includes(term) ||
                    user.last_name.toLowerCase().includes(term) ||
                    user.email.toLowerCase().includes(term) ||
                    user.role?.name.toLowerCase().includes(term),
            );
        }

        // Status filter
        if (statusFilter !== 'all') {
            result = result.filter((user) => user.registration_status === statusFilter);
        }

        // Session filter
        if (sessionFilter !== 'all') {
            const isActive = sessionFilter === 'active';
            result = result.filter((user) => user.is_active_session === isActive);
        }

        // Sorting
        result.sort((a, b) => {
            let aValue: any = a[sortField];
            let bValue: any = b[sortField];

            // Handle special cases
            if (sortField === 'first_name' || sortField === 'last_name') {
                aValue = a[sortField].toLowerCase();
                bValue = b[sortField].toLowerCase();
            } else if (sortField === 'is_active_session') {
                aValue = aValue ? 1 : 0;
                bValue = bValue ? 1 : 0;
            }

            if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
            if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
            return 0;
        });

        return result;
    }, [users, searchTerm, sortField, sortOrder, statusFilter, sessionFilter]);

    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
    const paginatedUsers = useMemo(() => filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage), [filteredUsers, currentPage, itemsPerPage]);
    useMemo(() => setCurrentPage(1), [searchTerm, statusFilter, sessionFilter]);

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('asc');
        }
    };

    const updateRegistrationStatus = (userId: number, status: 'pending' | 'approved' | 'rejected') => {
        router.post(`/super-admin/users/${userId}/status`, { registration_status: status }, {
            preserveScroll: true,
        });
    };

    const handleViewDetails = (user: UserWithFullDetails) => {
        router.visit(route('super-admin.users.show', user.id));
    };

    const handleQuickApprove = (userId: number) => {
        updateRegistrationStatus(userId, 'approved');
    };

    const handleQuickReject = (userId: number) => {
        updateRegistrationStatus(userId, 'rejected');
    };

    const handleUpdate = (user: UserWithFullDetails) => {
        // For now, navigate to the profile page where editing could be done
        // In a real app, you might want a separate edit page or modal
        router.visit(route('super-admin.users.show', user.id));
    };

    const handleDelete = (user: UserWithFullDetails) => {
        if (confirm(`Are you sure you want to delete ${getFullName(user)}? This action cannot be undone.`)) {
            router.delete(`/super-admin/users/${user.id}`, {
                preserveScroll: true,
            });
        }
    };

    const handleExportCsv = () => {
        const headers = ['ID', 'Name', 'Email', 'Role', 'Status', 'Session', 'Registered'];
        const rows = filteredUsers.map((u) => [
            u.id,
            getFullName(u),
            u.email,
            u.role?.name || 'No Role',
            u.registration_status || 'pending',
            u.is_active_session ? 'Active' : 'Inactive',
            new Date(u.created_at).toLocaleDateString(),
        ]);
        exportToCsv('users', headers, rows);
    };

    const handleViewPrivileges = (user: UserWithFullDetails) => {
        setSelectedUser(user);
        setNewPrivilege({ permission_id: '', granted: true, remarks: '' });
        setShowPrivilegesDialog(true);
    };

    const handleAssignPrivilege = () => {
        if (!selectedUser || !newPrivilege.permission_id) return;
        
        router.post(`/super-admin/privileges/${selectedUser.id}/assign`, {
            permission_id: parseInt(newPrivilege.permission_id),
            granted: newPrivilege.granted,
            remarks: newPrivilege.remarks,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setNewPrivilege({ permission_id: '', granted: true, remarks: '' });
                // Refresh the selected user data
                const updatedUser = users.find(u => u.id === selectedUser.id);
                if (updatedUser) {
                    setSelectedUser(updatedUser);
                }
            },
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'approved':
                return <Badge className="bg-emerald-600">Approved</Badge>;
            case 'pending':
                return <Badge className="bg-amber-500">Pending</Badge>;
            case 'rejected':
                return <Badge className="bg-red-500">Rejected</Badge>;
            default:
                return <Badge>Unknown</Badge>;
        }
    };

    const getSessionBadge = (isActive: boolean) => {
        return isActive ? (
            <Badge className="bg-blue-500 flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                Active
            </Badge>
        ) : (
            <Badge variant="outline">Inactive</Badge>
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="User Monitoring" />

            <div className="flex h-full flex-1 flex-col gap-6 p-6">

                {/* Page Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">User Monitoring</h1>
                        <p className="text-sm text-muted-foreground">Review and manage user registrations and activities</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            className="h-9 gap-1.5 rounded-lg text-xs font-semibold"
                            onClick={openCreateUserModal}
                        >
                            <Plus className="h-4 w-4" />
                            Create User
                        </Button>
                        <ExportButtons onExportCsv={handleExportCsv} onExportPdf={exportToPdf} />
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <KpiCard label="Total Users" value={users.length} icon={Users} />
                    <KpiCard label="Approved" value={users.filter((u) => u.registration_status === 'approved').length} icon={UserCheck} />
                    <KpiCard label="Pending" value={users.filter((u) => u.registration_status === 'pending').length} icon={Clock} />
                    <KpiCard label="Active Now" value={users.filter((u) => u.is_active_session).length} icon={Activity} />
                </div>

                {/* Table Card */}
                <div className="glass-card rounded-2xl overflow-hidden">
                    {/* Toolbar */}
                    <div className="flex flex-col gap-3 border-b px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative w-full max-w-xs">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search users..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-9 h-9 text-sm"
                            />
                        </div>
                        <div className="flex gap-2">
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-[150px] h-9"><SelectValue placeholder="Status" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="approved">Approved</SelectItem>
                                    <SelectItem value="rejected">Rejected</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={sessionFilter} onValueChange={setSessionFilter}>
                                <SelectTrigger className="w-[150px] h-9"><SelectValue placeholder="Session" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Sessions</SelectItem>
                                    <SelectItem value="active">Active Now</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                                {filteredUsers.length === users.length
                                    ? `${users.length} users`
                                    : `${filteredUsers.length} of ${users.length} users`}
                            </span>
                            <div className="flex items-center gap-1 rounded-lg border p-0.5">
                                <Button
                                    type="button"
                                    variant={viewMode === 'grid' ? 'default' : 'ghost'}
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => setViewMode('grid')}
                                    title="Grid View"
                                >
                                    <LayoutGrid className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                    type="button"
                                    variant={viewMode === 'list' ? 'default' : 'ghost'}
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => setViewMode('list')}
                                    title="List View"
                                >
                                    <List className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Grid View */}
                    {viewMode === 'grid' && (
                        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                            {paginatedUsers.map((user) => (
                                <div
                                    key={user.id}
                                    className="rounded-xl border bg-card p-4 shadow-2xs transition-all hover:border-emerald-400/60 hover:shadow-md"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <Avatar
                                                className={`h-12 w-12 shrink-0 ${
                                                    user.is_active_session
                                                        ? 'ring-2 ring-emerald-500 ring-offset-2 border-2 border-emerald-500'
                                                        : 'border border-border'
                                                }`}
                                            >
                                                <AvatarImage src={user.avatar || undefined} alt={user.full_name} />
                                                <AvatarFallback className="bg-emerald-100 text-emerald-800 font-bold">
                                                    {user.first_name?.[0]}{user.last_name?.[0]}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold">{user.full_name}</p>
                                                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                                                <div className="mt-1.5 flex items-center gap-1.5">
                                                    <Badge variant="outline" className="capitalize text-[10px]">
                                                        {user.role?.name || 'No Role'}
                                                    </Badge>
                                                    <Badge variant="secondary" className="capitalize text-[10px]">
                                                        {user.registration_status || 'pending'}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Vertical Three-Dot Actions Menu */}
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                                                    aria-label="User actions"
                                                >
                                                    <MoreVertical className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-48">
                                                <DropdownMenuLabel>Account Actions</DropdownMenuLabel>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onClick={() => router.visit(`/super-admin/users/${user.id}`)}>
                                                    <Eye className="mr-2 h-4 w-4" />
                                                    View Profile
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => openEditUserModal(user)}>
                                                    <Pencil className="mr-2 h-4 w-4" />
                                                    Edit Profile &amp; Avatar
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => setDetailsUser(user)}>
                                                    <Info className="mr-2 h-4 w-4" />
                                                    Account Details
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        setSelectedUser(user);
                                                        setShowPrivilegesDialog(true);
                                                    }}
                                                >
                                                    <Key className="mr-2 h-4 w-4" />
                                                    Manage Privileges
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        if (confirm(`Reject / deactivate account for ${user.full_name}?`)) {
                                                            router.post(`/super-admin/users/${user.id}/status`, {
                                                                registration_status: 'rejected',
                                                            });
                                                        }
                                                    }}
                                                    className="text-destructive focus:text-destructive"
                                                >
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    Deactivate / Reject
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Account Details / Properties Modal */}
                    <Dialog open={detailsUser !== null} onOpenChange={(open) => { if (!open) setDetailsUser(null); }}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2 text-base">
                                    <Info className="h-4 w-4 text-[#003725]" />
                                    Account Details
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    Metadata and activity timestamps for {detailsUser?.full_name}.
                                </DialogDescription>
                            </DialogHeader>
                            {detailsUser && (
                                <div className="space-y-3 py-2 text-xs">
                                    <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3">
                                        <Avatar
                                            className={`h-11 w-11 ${
                                                detailsUser.is_active_session
                                                    ? 'ring-2 ring-emerald-500 ring-offset-2 border-2 border-emerald-500'
                                                    : 'border'
                                            }`}
                                        >
                                            <AvatarImage src={detailsUser.avatar || undefined} />
                                            <AvatarFallback className="bg-emerald-100 text-emerald-800 font-bold">
                                                {detailsUser.first_name?.[0]}{detailsUser.last_name?.[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="text-sm font-bold">{detailsUser.full_name}</p>
                                            <p className="text-muted-foreground">{detailsUser.email}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="rounded-lg border p-2.5">
                                            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Account Created</p>
                                            <p className="mt-0.5 font-semibold">
                                                {detailsUser.created_at ? new Date(detailsUser.created_at).toLocaleString() : '—'}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border p-2.5">
                                            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Last Activity</p>
                                            <p className="mt-0.5 font-semibold">
                                                {detailsUser.last_activity_at ? new Date(detailsUser.last_activity_at).toLocaleString() : 'No recent activity'}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border p-2.5">
                                            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Role</p>
                                            <p className="mt-0.5 font-semibold capitalize">{detailsUser.role?.name || 'Unassigned'}</p>
                                        </div>
                                        <div className="rounded-lg border p-2.5">
                                            <p className="text-[10px] font-semibold uppercase text-muted-foreground">Session Status</p>
                                            <p className="mt-0.5 font-semibold">
                                                {detailsUser.is_active_session ? 'Active Now' : 'Offline'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </DialogContent>
                    </Dialog>

                    {/* List / Table View */}
                    {viewMode === 'list' && (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/40 hover:bg-muted/40">
                                    <TableHead className="w-16 text-xs font-semibold uppercase tracking-wide text-muted-foreground">ID</TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">User</TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                        <Button variant="ghost" size="sm" className="h-auto p-0 text-xs font-semibold uppercase tracking-wide" onClick={() => handleSort('email')}>
                                            Email <ArrowUpDown className="ml-1 h-3 w-3" />
                                        </Button>
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Role</TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                        <Button variant="ghost" size="sm" className="h-auto p-0 text-xs font-semibold uppercase tracking-wide" onClick={() => handleSort('registration_status')}>
                                            Status <ArrowUpDown className="ml-1 h-3 w-3" />
                                        </Button>
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                        <Button variant="ghost" size="sm" className="h-auto p-0 text-xs font-semibold uppercase tracking-wide" onClick={() => handleSort('is_active_session')}>
                                            Session <ArrowUpDown className="ml-1 h-3 w-3" />
                                        </Button>
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                        <Button variant="ghost" size="sm" className="h-auto p-0 text-xs font-semibold uppercase tracking-wide" onClick={() => handleSort('created_at')}>
                                            Registered <ArrowUpDown className="ml-1 h-3 w-3" />
                                        </Button>
                                    </TableHead>
                                    <TableHead className="w-16 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedUsers.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="h-40 text-center">
                                            <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                                <Users className="h-8 w-8 opacity-30" />
                                                <p className="text-sm font-medium">No users found</p>
                                                <p className="text-xs">
                                                    {searchTerm || statusFilter !== 'all' || sessionFilter !== 'all'
                                                        ? 'Try adjusting your filters.'
                                                        : 'No users registered yet.'}
                                                </p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    paginatedUsers.map((user) => (
                                        <TableRow
                                            key={user.id}
                                            className="cursor-pointer hover:bg-muted/30 transition-colors"
                                            onClick={() => router.visit(route('super-admin.users.show', user.id))}
                                        >
                                            <TableCell className="text-xs text-muted-foreground font-mono">{user.id}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-9 w-9">
                                                        <AvatarImage src={user.avatar || undefined} alt={user.full_name} />
                                                        <AvatarFallback className="text-xs">
                                                            {user.first_name[0]}{user.last_name[0]}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="font-medium text-sm">{getFullName(user)}</div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{user.email}</TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="text-xs">{user.role?.name || 'No Role'}</Badge>
                                            </TableCell>
                                            <TableCell>{getStatusBadge(user.registration_status || 'pending')}</TableCell>
                                            <TableCell>{getSessionBadge(user.is_active_session || false)}</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {new Date(user.created_at).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-44">
                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleViewDetails(user); }} className="cursor-pointer">
                                                            <Eye className="mr-2 h-3.5 w-3.5" />
                                                            View Details
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleUpdate(user); }} className="cursor-pointer">
                                                            <Pencil className="mr-2 h-3.5 w-3.5" />
                                                            Update
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleViewPrivileges(user); }} className="cursor-pointer">
                                                            <Key className="mr-2 h-3.5 w-3.5" />
                                                            View Privileges
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        {user.registration_status !== 'approved' && (
                                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleQuickApprove(user.id); }} className="cursor-pointer">
                                                                <Check className="mr-2 h-3.5 w-3.5 text-emerald-600" />
                                                                Quick Approve
                                                            </DropdownMenuItem>
                                                        )}
                                                        {user.registration_status !== 'rejected' && (
                                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleQuickReject(user.id); }} className="cursor-pointer">
                                                                <X className="mr-2 h-3.5 w-3.5 text-red-600" />
                                                                Quick Reject
                                                            </DropdownMenuItem>
                                                        )}
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={(e) => { e.stopPropagation(); handleDelete(user); }}
                                                            className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                                                        >
                                                            <Trash2 className="mr-2 h-3.5 w-3.5" />
                                                            Delete User
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    )}

                    {/* Create New User Modal */}
                    <Dialog open={isCreateUserOpen} onOpenChange={setIsCreateUserOpen}>
                        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
                            <DialogHeader className="border-b border-border/70 bg-muted/20 px-6 py-4 text-left">
                                <DialogTitle className="flex items-center gap-2 text-base">
                                    <Plus className="h-4 w-4 text-primary" />
                                    Create New User Account
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    Add a new system user with profile photo, personal details, address, and role.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleCreateUser} className="flex flex-1 flex-col overflow-hidden">
                                <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
                                    {/* Avatar Upload */}
                                    <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-muted/20 p-3.5">
                                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-border bg-background">
                                            {createAvatarPreview ? (
                                                <img
                                                    src={createAvatarPreview}
                                                    alt="Avatar preview"
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                                    <UserIcon className="h-7 w-7" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <Label htmlFor="cu_avatar" className="text-xs font-semibold">Profile Avatar (Optional)</Label>
                                            <p className="text-[11px] text-muted-foreground">JPG, PNG, or WEBP up to 5MB.</p>
                                            <div className="flex items-center gap-2 pt-0.5">
                                                <label
                                                    htmlFor="cu_avatar"
                                                    className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted"
                                                >
                                                    Upload Photo
                                                </label>
                                                {createAvatarFile && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-7 px-2 text-xs text-destructive"
                                                        onClick={() => handleCreateAvatarChange(null)}
                                                    >
                                                        Remove
                                                    </Button>
                                                )}
                                            </div>
                                            <input
                                                id="cu_avatar"
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                className="hidden"
                                                onChange={(e) => handleCreateAvatarChange(e.target.files?.[0] || null)}
                                            />
                                            {errors.avatar && <p className="text-[11px] text-destructive">{errors.avatar}</p>}
                                        </div>
                                    </div>

                                    {/* Name */}
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_first" className="text-xs">First Name *</Label>
                                            <Input
                                                id="cu_first"
                                                required
                                                value={createForm.first_name}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, first_name: e.target.value }))}
                                                className="h-9"
                                            />
                                            {errors.first_name && <p className="text-[11px] text-destructive">{errors.first_name}</p>}
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_middle" className="text-xs">Middle Name</Label>
                                            <Input
                                                id="cu_middle"
                                                value={createForm.middle_name}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, middle_name: e.target.value }))}
                                                className="h-9"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_last" className="text-xs">Last Name *</Label>
                                            <Input
                                                id="cu_last"
                                                required
                                                value={createForm.last_name}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, last_name: e.target.value }))}
                                                className="h-9"
                                            />
                                            {errors.last_name && <p className="text-[11px] text-destructive">{errors.last_name}</p>}
                                        </div>
                                    </div>

                                    {/* Gender, DOB, Contact */}
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_gender" className="text-xs">Gender *</Label>
                                            <Select
                                                value={createForm.gender}
                                                onValueChange={(v) => setCreateForm((p) => ({ ...p, gender: v }))}
                                            >
                                                <SelectTrigger id="cu_gender" className="h-9 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="male">Male</SelectItem>
                                                    <SelectItem value="female">Female</SelectItem>
                                                    <SelectItem value="other">Other</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_dob" className="text-xs">Date of Birth *</Label>
                                            <Input
                                                id="cu_dob"
                                                type="date"
                                                required
                                                value={createForm.dob}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, dob: e.target.value }))}
                                                className="h-9 text-xs"
                                            />
                                            {errors.dob && <p className="text-[11px] text-destructive">{errors.dob}</p>}
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_contact" className="text-xs">Contact Number</Label>
                                            <Input
                                                id="cu_contact"
                                                value={createForm.contact_number}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, contact_number: e.target.value }))}
                                                placeholder="09XXXXXXXXX"
                                                className="h-9"
                                            />
                                            {errors.contact_number && <p className="text-[11px] text-destructive">{errors.contact_number}</p>}
                                        </div>
                                    </div>

                                    {/* Account & Role */}
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_email" className="text-xs">Email Address *</Label>
                                            <Input
                                                id="cu_email"
                                                type="email"
                                                required
                                                value={createForm.email}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
                                                placeholder="user@agroprofiler.gov.ph"
                                                className="h-9"
                                            />
                                            {errors.email && <p className="text-[11px] text-destructive">{errors.email}</p>}
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_role" className="text-xs">Role *</Label>
                                            <Select
                                                value={createForm.role_id}
                                                onValueChange={(v) => setCreateForm((p) => ({ ...p, role_id: v }))}
                                            >
                                                <SelectTrigger id="cu_role" className="h-9 text-xs">
                                                    <SelectValue placeholder="Select role..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {roles.map((r) => (
                                                        <SelectItem key={r.id} value={String(r.id)} className="capitalize">
                                                            {r.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            {errors.role_id && <p className="text-[11px] text-destructive">{errors.role_id}</p>}
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_status" className="text-xs">Account Status</Label>
                                            <Select
                                                value={createForm.registration_status}
                                                onValueChange={(v) => setCreateForm((p) => ({ ...p, registration_status: v }))}
                                            >
                                                <SelectTrigger id="cu_status" className="h-9 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="approved">Approved</SelectItem>
                                                    <SelectItem value="pending">Pending</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* Address */}
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_brgy" className="text-xs">Barangay</Label>
                                            <Input
                                                id="cu_brgy"
                                                value={createForm.barangay}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, barangay: e.target.value }))}
                                                className="h-9 text-xs"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_muni" className="text-xs">Municipality / City</Label>
                                            <Input
                                                id="cu_muni"
                                                value={createForm.municipality}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, municipality: e.target.value }))}
                                                className="h-9 text-xs"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_prov" className="text-xs">Province</Label>
                                            <Input
                                                id="cu_prov"
                                                value={createForm.province}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, province: e.target.value }))}
                                                className="h-9 text-xs"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_zip" className="text-xs">Postal Code</Label>
                                            <Input
                                                id="cu_zip"
                                                value={createForm.postal_code}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, postal_code: e.target.value }))}
                                                className="h-9 text-xs"
                                            />
                                        </div>
                                    </div>

                                    {/* Password */}
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_pass" className="text-xs">Password (min 8 chars) *</Label>
                                            <Input
                                                id="cu_pass"
                                                type="password"
                                                required
                                                minLength={8}
                                                value={createForm.password}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
                                                className="h-9"
                                            />
                                            {errors.password && <p className="text-[11px] text-destructive">{errors.password}</p>}
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="cu_pass2" className="text-xs">Confirm Password *</Label>
                                            <Input
                                                id="cu_pass2"
                                                type="password"
                                                required
                                                minLength={8}
                                                value={createForm.password_confirmation}
                                                onChange={(e) => setCreateForm((p) => ({ ...p, password_confirmation: e.target.value }))}
                                                className="h-9"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setIsCreateUserOpen(false)}
                                        disabled={creatingUser}
                                    >
                                        Cancel
                                    </Button>
                                    <Button type="submit" size="sm" disabled={creatingUser || !createForm.role_id}>
                                        {creatingUser ? 'Creating...' : 'Create User Account'}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>

                    {/* Edit User Profile & Avatar Modal */}
                    <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
                        <DialogContent className="sm:max-w-lg">
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    <Pencil className="h-4 w-4 text-[#003725]" />
                                    Edit User Profile &amp; Avatar
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    Changes are automatically tracked in Audit Logs and the user will be notified of what was updated.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-2">
                                <div className="flex items-center gap-4 rounded-xl border border-dashed p-3">
                                    <Avatar className="h-16 w-16 border-2">
                                        <AvatarImage src={editUserForm.avatar_preview || undefined} />
                                        <AvatarFallback className="bg-emerald-100 text-emerald-800 font-bold">
                                            {editUserForm.first_name?.[0]}{editUserForm.last_name?.[0]}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 space-y-1">
                                        <Label htmlFor="edit-user-avatar" className="text-xs font-semibold">
                                            Profile Avatar
                                        </Label>
                                        <Input
                                            id="edit-user-avatar"
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            className="h-8 text-xs cursor-pointer"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (!file) return;
                                                const reader = new FileReader();
                                                reader.onloadend = () => {
                                                    setEditUserForm((prev) => ({
                                                        ...prev,
                                                        avatar: file,
                                                        avatar_preview: reader.result as string,
                                                    }));
                                                };
                                                reader.readAsDataURL(file);
                                            }}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <div>
                                        <Label className="text-xs">First Name</Label>
                                        <Input
                                            value={editUserForm.first_name}
                                            onChange={(e) => setEditUserForm({ ...editUserForm, first_name: e.target.value })}
                                            className="mt-1 h-9 text-xs"
                                        />
                                    </div>
                                    <div>
                                        <Label className="text-xs">Middle Name</Label>
                                        <Input
                                            value={editUserForm.middle_name}
                                            onChange={(e) => setEditUserForm({ ...editUserForm, middle_name: e.target.value })}
                                            className="mt-1 h-9 text-xs"
                                        />
                                    </div>
                                    <div>
                                        <Label className="text-xs">Last Name</Label>
                                        <Input
                                            value={editUserForm.last_name}
                                            onChange={(e) => setEditUserForm({ ...editUserForm, last_name: e.target.value })}
                                            className="mt-1 h-9 text-xs"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <Label className="text-xs">Email Address</Label>
                                    <Input
                                        type="email"
                                        value={editUserForm.email}
                                        onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
                                        className="mt-1 h-9 text-xs"
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" size="sm" onClick={() => setIsEditUserOpen(false)}>
                                    Cancel
                                </Button>
                                <Button
                                    size="sm"
                                    disabled={savingUser}
                                    onClick={handleSaveUserProfile}
                                    className="bg-[#003725] text-white hover:bg-[#004d34]"
                                >
                                    {savingUser ? 'Saving...' : 'Save & Notify User'}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
            
                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="border-t p-4">
                            <Pagination currentPage={currentPage} lastPage={totalPages} total={filteredUsers.length} perPage={itemsPerPage} onPageChange={setCurrentPage} />
                        </div>
                    )}
                </div>
            </div>

            {/* Privileges Dialog */}
            <Dialog open={showPrivilegesDialog} onOpenChange={setShowPrivilegesDialog}>
                <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Key className="h-5 w-5" />
                            Manage Privileges - {selectedUser?.full_name}
                        </DialogTitle>
                        <DialogDescription>
                            View and assign custom privileges to this user
                        </DialogDescription>
                    </DialogHeader>

                    {selectedUser && (
                        <div className="space-y-6 mt-4">
                            {/* User Info */}
                            <div className="flex items-center gap-4 p-4 bg-accent/50 rounded-lg">
                                <Avatar className="h-12 w-12">
                                    <AvatarImage src={selectedUser.avatar || undefined} />
                                    <AvatarFallback>
                                        {selectedUser.first_name[0]}{selectedUser.last_name[0]}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <div className="font-semibold text-lg">{selectedUser.full_name}</div>
                                    <div className="text-sm text-muted-foreground">{selectedUser.email}</div>
                                </div>
                                {selectedUser.role && (
                                    <Badge variant="outline" className="ml-auto">
                                        <Shield className="h-3 w-3 mr-1" />
                                        {selectedUser.role.name}
                                    </Badge>
                                )}
                            </div>

                            {/* Assign New Privilege Form */}
                            <div className="p-4 border rounded-lg bg-primary/5">
                                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                    <Plus className="h-5 w-5 text-primary" />
                                    Assign New Privilege
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                    <div className="md:col-span-2">
                                        <Label htmlFor="permission-select">Permission</Label>
                                        <Select 
                                            value={newPrivilege.permission_id} 
                                            onValueChange={(value) => setNewPrivilege({...newPrivilege, permission_id: value})}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select a permission" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {permissions && Object.entries(permissions).map(([module, perms]) => (
                                                    <div key={module}>
                                                        <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">{module}</div>
                                                        {perms.map((perm) => (
                                                            <SelectItem key={perm.id} value={perm.id.toString()}>
                                                                {perm.display_name}
                                                            </SelectItem>
                                                        ))}
                                                    </div>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label>Status</Label>
                                        <div className="flex items-center gap-2 h-10">
                                            <Switch 
                                                checked={newPrivilege.granted}
                                                onCheckedChange={(checked) => setNewPrivilege({...newPrivilege, granted: checked})}
                                            />
                                            <Label className="text-sm">
                                                {newPrivilege.granted ? 'Granted' : 'Denied'}
                                            </Label>
                                        </div>
                                    </div>
                                    <div className="md:col-span-2">
                                        <Label htmlFor="remarks">Remarks (Optional)</Label>
                                        <Textarea 
                                            id="remarks"
                                            placeholder="Add notes about this privilege..."
                                            value={newPrivilege.remarks}
                                            onChange={(e) => setNewPrivilege({...newPrivilege, remarks: e.target.value})}
                                            className="h-10"
                                        />
                                    </div>
                                </div>
                                <div className="mt-4">
                                    <Button 
                                        onClick={handleAssignPrivilege}
                                        disabled={!newPrivilege.permission_id}
                                    >
                                        <Plus className="h-4 w-4 mr-2" />
                                        Assign Privilege
                                    </Button>
                                </div>
                            </div>

                            <Separator />

                            {/* Current Custom Privileges */}
                            <div>
                                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                                    <Key className="h-4 w-4 text-primary" />
                                    Current Custom Privileges ({selectedUser.custom_privileges.length})
                                </h3>
                                {selectedUser.custom_privileges.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                        {selectedUser.custom_privileges.map((priv) => (
                                            <div 
                                                key={priv.id} 
                                                className="flex items-center justify-between p-3 rounded-lg border"
                                            >
                                                <div className="flex-1">
                                                    <div className="font-medium text-sm">{priv.display_name}</div>
                                                    <div className="text-xs text-muted-foreground">{priv.module} • {priv.name}</div>
                                                </div>
                                                <Badge 
                                                    className={priv.granted ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}
                                                >
                                                    {priv.granted ? 'Granted' : 'Denied'}
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-8 bg-accent/30 rounded-lg">
                                        <Key className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                                        <p className="text-sm text-muted-foreground mb-2">No custom privileges assigned</p>
                                        <p className="text-xs text-muted-foreground">Use the form above to assign privileges</p>
                                    </div>
                                )}
                            </div>

                            <Separator />

                            {/* Role Permissions */}
                            <div>
                                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                                    <Shield className="h-4 w-4 text-blue-600" />
                                    Role Permissions ({selectedUser.role_permissions.length})
                                </h3>
                                {selectedUser.role_permissions.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                                        {selectedUser.role_permissions.map((perm) => (
                                            <div 
                                                key={perm.id} 
                                                className="flex items-center justify-between p-3 rounded-lg border bg-blue-50/50"
                                            >
                                                <div className="flex-1">
                                                    <div className="font-medium text-sm">{perm.display_name}</div>
                                                    <div className="text-xs text-muted-foreground">{perm.module}</div>
                                                </div>
                                                <Badge variant="outline" className="text-blue-600 border-blue-300">
                                                    Inherited
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-8 bg-accent/30 rounded-lg">
                                        <Shield className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                                        <p className="text-sm text-muted-foreground">No role permissions</p>
                                    </div>
                                )}
                            </div>

                            {/* Summary */}
                            <div className="p-4 bg-accent/50 rounded-lg">
                                <h4 className="font-semibold mb-3">Summary</h4>
                                <div className="grid grid-cols-3 gap-4 text-sm">
                                    <div>
                                        <div className="text-muted-foreground">Custom Privileges</div>
                                        <div className="text-2xl font-bold text-primary">{selectedUser.custom_privileges_count}</div>
                                    </div>
                                    <div>
                                        <div className="text-muted-foreground">Role Permissions</div>
                                        <div className="text-2xl font-bold text-blue-600">{selectedUser.role_permissions_count}</div>
                                    </div>
                                    <div>
                                        <div className="text-muted-foreground">Total Effective</div>
                                        <div className="text-2xl font-bold">{selectedUser.custom_privileges_count + selectedUser.role_permissions_count}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
