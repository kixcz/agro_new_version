<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Role;
use App\Models\User;
use App\Notifications\UserProfileUpdatedByAdmin;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class UserManagementController extends Controller
{
    /**
     * Display user monitoring page.
     */
    public function index(): Response
    {
        $users = User::with(['role', 'userPrivileges.permission'])
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($user) {
                // Get custom privileges
                $customPrivileges = $user->userPrivileges->map(function ($priv) {
                    return [
                        'id' => $priv->permission->id,
                        'name' => $priv->permission->name,
                        'display_name' => $priv->permission->display_name,
                        'module' => $priv->permission->module,
                        'granted' => $priv->granted,
                    ];
                });
                
                // Get role permissions
                $rolePermissions = $user->role ? $user->role->permissions->map(function ($perm) {
                    return [
                        'id' => $perm->id,
                        'name' => $perm->name,
                        'display_name' => $perm->display_name,
                        'module' => $perm->module,
                    ];
                }) : collect();
                
                return [
                    'id' => $user->id,
                    'first_name' => $user->first_name,
                    'middle_name' => $user->middle_name,
                    'last_name' => $user->last_name,
                    'full_name' => $user->full_name,
                    'email' => $user->email,
                    'avatar' => $user->avatar,
                    'registration_status' => $user->registration_status,
                    'is_active_session' => $user->is_active_session,
                    'last_activity_at' => $user->last_activity_at,
                    'created_at' => $user->created_at,
                    'role' => $user->role ? [
                        'id' => $user->role->id,
                        'name' => $user->role->name,
                    ] : null,
                    'assigned_barangays' => $user->assigned_barangays,
                    'custom_privileges' => $customPrivileges,
                    'role_permissions' => $rolePermissions,
                    'custom_privileges_count' => $customPrivileges->count(),
                    'role_permissions_count' => $rolePermissions->count(),
                ];
            });

        // Get all permissions grouped by module for the assignment form
        $permissions = \App\Models\Permission::orderBy('module')->orderBy('display_name')
            ->get()
            ->groupBy('module')
            ->map(function ($perms) {
                return $perms->map(function ($perm) {
                    return [
                        'id' => $perm->id,
                        'name' => $perm->name,
                        'display_name' => $perm->display_name,
                        'description' => $perm->description,
                    ];
                });
            });

        return Inertia::render('super_admin/user-monitoring', [
            'users' => $users,
            'permissions' => $permissions,
            'roles' => Role::orderBy('name')->get(['id', 'name']),
        ]);
    }

    /**
     * Display user profile page.
     */
    public function show(User $user): Response
    {
        $user->load(['role.permissions', 'userPrivileges.permission']);
        
        // Get custom privileges
        $customPrivileges = $user->userPrivileges->map(function ($priv) {
            return [
                'id' => $priv->permission->id,
                'name' => $priv->permission->name,
                'display_name' => $priv->permission->display_name,
                'module' => $priv->permission->module,
                'granted' => $priv->granted,
            ];
        });
        
        // Get role permissions
        $rolePermissions = $user->role ? $user->role->permissions->map(function ($perm) {
            return [
                'id' => $perm->id,
                'name' => $perm->name,
                'display_name' => $perm->display_name,
                'module' => $perm->module,
            ];
        }) : collect();
        
        $userData = [
            'id' => $user->id,
            'first_name' => $user->first_name,
            'middle_name' => $user->middle_name,
            'last_name' => $user->last_name,
            'full_name' => $user->full_name,
            'email' => $user->email,
            'avatar' => $user->avatar,
            'registration_status' => $user->registration_status,
            'is_active_session' => $user->is_active_session,
            'last_activity_at' => $user->last_activity_at,
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
            'role' => [
                'id' => $user->role->id,
                'name' => $user->role->name,
                'description' => $user->role->description,
            ],
            'custom_privileges' => $customPrivileges,
            'role_permissions' => $rolePermissions,
            'custom_privileges_count' => $customPrivileges->count(),
            'role_permissions_count' => $rolePermissions->count(),
        ];

        return Inertia::render('super_admin/user-profile', [
            'user' => $userData,
        ]);
    }

    /**
     * Update user registration status.
     */
    public function updateStatus(User $user, Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'registration_status' => 'required|in:pending,approved,rejected',
        ]);

        $user->update([
            'registration_status' => $validated['registration_status'],
        ]);

        return back()->with('success', 'User status updated successfully.');
    }

    /**
     * Update user role.
     */
    public function updateRole(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'role_id' => 'required|exists:roles,id',
        ]);

        $user->update([
            'role_id' => $validated['role_id'],
        ]);

        return redirect()->route('super-admin.users.show', $user)->with('success', 'User role updated successfully.');
    }

    /**
     * Assign territory (barangays) to technician.
     */
    public function assignTerritory(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'assigned_barangays' => 'nullable|array',
            'assigned_barangays.*' => 'string',
        ]);

        $user->update([
            'assigned_barangays' => $validated['assigned_barangays'] ?? [],
        ]);

        return redirect()->route('super-admin.users.show', $user)->with('success', 'Territory assigned successfully.');
    }

    /**
     * Show the form for creating a new user.
     */
    public function create(): Response
    {
        $roles = Role::orderBy('name')->get();

        return Inertia::render('super_admin/user-create', [
            'roles' => $roles,
        ]);
    }

    /**
     * Store a newly created user (with optional avatar, profile, and address fields).
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'middle_name' => 'nullable|string|max:255',
            'last_name' => 'required|string|max:255',
            'gender' => 'nullable|in:male,female,other',
            'dob' => 'nullable|date',
            'email' => 'required|string|email|max:255|unique:users',
            'contact_number' => 'nullable|string|max:50|unique:users,contact_number',
            'street' => 'nullable|string|max:255',
            'barangay' => 'nullable|string|max:255',
            'municipality' => 'nullable|string|max:255',
            'province' => 'nullable|string|max:255',
            'postal_code' => 'nullable|string|max:20',
            'password' => 'required|string|min:8|confirmed',
            'role_id' => 'required|exists:roles,id',
            'registration_status' => 'nullable|in:pending,approved,rejected',
            'assigned_barangays' => 'nullable|array',
            'assigned_barangays.*' => 'string',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
        ]);

        $avatarPath = null;
        if ($request->hasFile('avatar')) {
            $avatarPath = $request->file('avatar')->store('avatars', 'public');
        }

        $contactNumber = trim((string) ($validated['contact_number'] ?? ''));
        if ($contactNumber === '') {
            $contactNumber = '09' . str_pad((string) random_int(100000000, 999999999), 9, '0', STR_PAD_LEFT);
        }

        User::create([
            'first_name' => $validated['first_name'],
            'middle_name' => $validated['middle_name'] ?? null,
            'last_name' => $validated['last_name'],
            'gender' => $validated['gender'] ?? 'other',
            'dob' => $validated['dob'] ?? '1990-01-01',
            'email' => $validated['email'],
            'contact_number' => $contactNumber,
            'street' => $validated['street'] ?: 'N/A',
            'barangay' => $validated['barangay'] ?: 'N/A',
            'municipality' => $validated['municipality'] ?: 'Digos City',
            'province' => $validated['province'] ?: 'Davao del Sur',
            'postal_code' => $validated['postal_code'] ?: '8002',
            'avatar' => $avatarPath,
            'password' => Hash::make($validated['password']),
            'role_id' => $validated['role_id'],
            'registration_status' => $validated['registration_status'] ?? 'approved',
            'assigned_barangays' => $validated['assigned_barangays'] ?? [],
            'is_active' => true,
        ]);

        return redirect()->route('super-admin.users')->with('success', 'User created successfully.');
    }

    /**
     * Update the specified user (including avatar), track changes in AuditLog,
     * and notify the affected user about which details were modified.
     */
    public function update(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'middle_name' => 'nullable|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'password' => 'nullable|string|min:8|confirmed',
            'role_id' => 'nullable|exists:roles,id',
            'registration_status' => 'nullable|in:pending,verified,rejected',
            'assigned_barangays' => 'nullable|array',
            'assigned_barangays.*' => 'string',
            'is_active' => 'nullable|boolean',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
        ]);

        $updateData = [
            'first_name' => $validated['first_name'],
            'middle_name' => $validated['middle_name'] ?? null,
            'last_name' => $validated['last_name'],
            'email' => $validated['email'],
        ];

        if (isset($validated['role_id'])) {
            $updateData['role_id'] = $validated['role_id'];
        }
        if (isset($validated['registration_status'])) {
            $updateData['registration_status'] = $validated['registration_status'];
        }
        if (array_key_exists('assigned_barangays', $validated)) {
            $updateData['assigned_barangays'] = $validated['assigned_barangays'] ?? [];
        }
        if (isset($validated['is_active'])) {
            $updateData['is_active'] = $validated['is_active'];
        }
        if (!empty($validated['password'])) {
            $updateData['password'] = Hash::make($validated['password']);
        }

        // Handle avatar upload
        if ($request->hasFile('avatar')) {
            if ($user->avatar && str_starts_with($user->avatar, '/storage/')) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $user->avatar));
            }
            $path = $request->file('avatar')->store('avatars', 'public');
            $updateData['avatar'] = '/storage/' . $path;
        }

        // Compute exact field-level diff for AuditLog & user notification
        $oldValues = [];
        $newValues = [];
        foreach ($updateData as $key => $val) {
            if ($key === 'password') {
                $oldValues['password'] = '••••••••';
                $newValues['password'] = 'Updated';
                continue;
            }
            if (is_array($val)) {
                continue;
            }
            $prev = $user->{$key};
            if ((string) ($prev ?? '') !== (string) ($val ?? '')) {
                $oldValues[$key] = $prev ?? '';
                $newValues[$key] = $val ?? '';
            }
        }

        $user->update($updateData);

        if (!empty($newValues)) {
            $actor = $request->user();
            $actorName = $actor?->full_name ?? trim(($actor?->first_name ?? '') . ' ' . ($actor?->last_name ?? '')) ?: 'Super Admin';
            $changedFields = array_keys($newValues);
            $fieldsText = implode(', ', $changedFields);

            AuditLog::create([
                'user_id' => $actor?->id,
                'user_type' => $actor?->role?->name ?? 'super admin',
                'event' => 'updated',
                'module' => 'user-monitoring',
                'model_type' => User::class,
                'model_id' => $user->id,
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'description' => "{$actorName} updated user profile for {$user->first_name} {$user->last_name} ({$fieldsText})",
            ]);

            // Notify the affected user that their profile details were changed
            try {
                $user->notify(new UserProfileUpdatedByAdmin($actorName, $changedFields));
            } catch (\Throwable $e) {
                // Do not block profile update if notifications table is unavailable
            }
        }

        return back()->with('success', 'User profile updated, logged, and user notified.');
    }
}
