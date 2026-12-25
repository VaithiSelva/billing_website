import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import Button from "../../../components/Button/Button";
import FieldInput from "../../../components/Field/Field";
import Dropdown from "../../../components/Common/Dropdown/Dropdown";
import ListActions from "../../../components/Common/List/ListActions";
import ListView from "../../../components/Common/List/ListView";
import Modal from "../../../components/Modal/Modal";
import SearchForm from "../../../components/Common/List/SearchForm";
import Text from "../../../components/Text/Text";
import {
  createUserRequest,
  deleteUserRequest,
  fetchUsersRequest,
  resetUserTotpRequest,
  unlockUserRequest,
  updateUserRequest,
} from "../../../services/api";
import styles from "./UsersPage.module.css";
import roleStyles from "../../Invoice/components/productSelect.module.css";

const EMPTY_FORM = { name: "", email: "", password: "", role: "User", twoFactorEnabled: true, isActive: true };
const PAGE_SIZE = 15;

const RoleField = ({ value, onChange, meta }) => {
  const error = meta.touched && meta.error;
  return (
    <div className={roleStyles.field}>
      <label className={roleStyles.label} htmlFor="user-role">Role</label>
      <Dropdown
        id="user-role"
        value={value}
        onChange={onChange}
        className={roleStyles.select}
        aria-label="User role"
        aria-invalid={Boolean(error)}
      >
        <option value="User">User</option>
        <option value="Administrator">Administrator</option>
      </Dropdown>
      {error && <span className={roleStyles.error} role="alert">{error}</span>}
    </div>
  );
};

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [roleMeta, setRoleMeta] = useState({ touched: false, error: "" });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmTotpReset, setConfirmTotpReset] = useState(false);
  const [resettingTotp, setResettingTotp] = useState(false);

  const loadUsers = async (filters = {}) => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchUsersRequest({
        search: filters.search ?? appliedSearch,
        page: filters.page ?? page,
        limit: PAGE_SIZE,
      });
      setUsers(result.users || []);
      setPagination(result.pagination || { page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Users could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersRequest({ page: 1, limit: PAGE_SIZE })
      .then((result) => {
        setUsers(result.users || []);
        setPagination(result.pagination || { page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
      })
      .catch((requestError) => setError(requestError instanceof Error ? requestError.message : "Users could not be loaded."))
      .finally(() => setLoading(false));
  }, []);

  const submitSearch = (event) => {
    event.preventDefault();
    setAppliedSearch(search.trim());
    setPage(1);
    loadUsers({ search: search.trim(), page: 1 });
  };

  const clearSearch = () => {
    setSearch("");
    setAppliedSearch("");
    setPage(1);
    loadUsers({ search: "", page: 1 });
  };

  const openCreate = () => {
    setEditingUser(null);
    setConfirmTotpReset(false);
    setForm(EMPTY_FORM);
    setRoleMeta({ touched: false, error: "" });
    setFormOpen(true);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setConfirmTotpReset(false);
    setRoleMeta({ touched: false, error: "" });
    setForm({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
      twoFactorEnabled: Boolean(user.two_factor_enabled),
      isActive: Boolean(user.is_active),
    });
    setFormOpen(true);
  };

  const saveUser = async (event) => {
    event.preventDefault();
    const roleError = ["User", "Administrator"].includes(form.role) ? "" : "Select a valid role.";
    setRoleMeta({ touched: true, error: roleError });
    if (roleError) return;
    setSaving(true);
    setError("");
    try {
      if (editingUser) {
        await updateUserRequest(editingUser.id, {
          name: form.name,
          role: form.role,
          twoFactorEnabled: form.twoFactorEnabled,
          isActive: form.isActive,
          ...(form.password ? { password: form.password } : {}),
        });
        toast.success("User updated.");
      } else {
        const result = await createUserRequest(form);
        if (result.message) toast.error(result.message);
        else toast.success("User created.");
      }
      setFormOpen(false);
      await loadUsers();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "User could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setError("");
    try {
      await deleteUserRequest(deleteTarget.id);
      toast.success("User deleted.");
      setDeleteTarget(null);
      const nextPage = users.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      await loadUsers({ page: nextPage });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "User could not be deleted.");
    } finally {
      setDeleting(false);
    }
  };

  const resetTotp = async () => {
    if (!editingUser) return;
    setResettingTotp(true);
    try {
      await resetUserTotpRequest(editingUser.id);
      toast.success("TOTP reset. The user must sign in and scan a new QR code.");
      setUsers((current) => current.map((user) => (
        user.id === editingUser.id ? { ...user, failed_attempts: 0, locked_until: 0 } : user
      )));
      setEditingUser((current) => current && ({
        ...current,
        failed_attempts: 0,
        locked_until: 0,
      }));
      setConfirmTotpReset(false);
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : "TOTP could not be reset.");
    } finally {
      setResettingTotp(false);
    }
  };

  const columns = [
    { key: "name", label: "User", render: (user) => <div className={styles.userCell}><strong>{user.name}</strong><span>{user.email}</span></div> },
    { key: "role", label: "Role", render: (user) => <span className={styles.role}>{user.role}</span> },
    { key: "two_factor_enabled", label: "2FA", render: (user) => <span className={user.two_factor_enabled ? styles.enabled : styles.disabled}>{user.two_factor_enabled ? "Enabled" : "Off"}</span> },
    {
      key: "is_active",
      label: "Status",
      render: (user) => !user.password_set
        ? <span className={styles.pending}>Password not set</span>
        : <span className={user.is_active ? styles.active : styles.disabled}>{user.is_active ? "Active" : "Disabled"}</span>,
    },
    {
      key: "actions",
      label: "Actions",
      render: (user) => (
        <ListActions actions={[
          { icon: "edit", label: `Edit ${user.name}`, tooltip: "Edit", onClick: () => openEdit(user) },
          { icon: "trash", label: `Delete ${user.name}`, tooltip: "Delete", danger: true, onClick: () => setDeleteTarget(user) },
        ]} />
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <ListView
        title="Workspace users"
        description={`${pagination.total} user${pagination.total === 1 ? "" : "s"} in your workspace`}
        actions={<Button type="button" onClick={openCreate}>Create user</Button>}
        columns={columns}
        data={users}
        loading={loading}
        emptyMessage={appliedSearch ? "No users match your search." : "No users found."}
        searchForm={(
          <SearchForm onSubmit={submitSearch} onClear={clearSearch}>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or email"
              aria-label="Search users by name or email"
            />
          </SearchForm>
        )}
        loadMore={{
          summary: pagination.total
            ? `${((page - 1) * PAGE_SIZE + 1).toLocaleString("en-IN")}–${Math.min(page * PAGE_SIZE, pagination.total).toLocaleString("en-IN")} of ${pagination.total.toLocaleString("en-IN")} users`
            : "0 users",
        }}
      />
      {error && <Text role="alert" className={styles.error}>{error}</Text>}
      {pagination.pages > 1 && (
        <nav className={styles.pagination} aria-label="User list pages">
          <Button
            type="button"
            variant="secondary"
            disabled={page <= 1 || loading}
            onClick={() => {
              const nextPage = page - 1;
              setPage(nextPage);
              loadUsers({ page: nextPage });
            }}
          >
            Previous
          </Button>
          <span>Page {page} of {pagination.pages}</span>
          <Button
            type="button"
            variant="secondary"
            disabled={page >= pagination.pages || loading}
            onClick={() => {
              const nextPage = page + 1;
              setPage(nextPage);
              loadUsers({ page: nextPage });
            }}
          >
            Next
          </Button>
        </nav>
      )}
      {formOpen && (
        <Modal
          title={editingUser ? "Edit user" : "Create user"}
          onClose={() => {
            if (!resettingTotp) {
              setFormOpen(false);
              setConfirmTotpReset(false);
            }
          }}
          footer={(
            <div className={styles.formActions}>
              <Button
                type="button"
                variant="secondary"
                disabled={resettingTotp}
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" form="user-form" loading={saving} disabled={resettingTotp}>
                {editingUser ? "Save changes" : "Create user"}
              </Button>
            </div>
          )}
        >
          <form id="user-form" className={styles.form} onSubmit={saveUser}>
            <FieldInput label="Full name" name="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            <FieldInput label="Email address" type="email" name="email" value={form.email} disabled={Boolean(editingUser)} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
            <FieldInput
              label={editingUser
                ? (editingUser.password_set ? "Set new password (optional)" : "Set password")
                : "Initial password"}
              type="password"
              name="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              autoComplete="new-password"
              hint="Use 12+ characters with uppercase, lowercase, number, and symbol."
              required={!editingUser || !editingUser.password_set}
            />
            <RoleField
              value={form.role}
              onChange={(role) => {
                setForm({ ...form, role });
                setRoleMeta({ touched: true, error: "" });
              }}
              meta={roleMeta}
            />
            <label className={styles.checkbox}>
              <input type="checkbox" checked={form.twoFactorEnabled} onChange={(event) => setForm({ ...form, twoFactorEnabled: event.target.checked })} />
              Require authenticator app for sign-in
            </label>
            {editingUser && (
              <label className={styles.checkbox}>
                <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
                Account active
              </label>
            )}
            {editingUser && editingUser.locked_until > 0 && (
              <Button type="button" variant="secondary" onClick={async () => {
                try {
                  await unlockUserRequest(editingUser.id);
                  toast.success("User unlocked.");
                  setEditingUser({ ...editingUser, locked_until: 0 });
                  await loadUsers();
                } catch (requestError) {
                  setError(requestError instanceof Error ? requestError.message : "User could not be unlocked.");
                }
              }}>Unlock account</Button>
            )}
            {Boolean(editingUser?.two_factor_enabled) && form.twoFactorEnabled && (
              <div className={styles.totpReset}>
                {confirmTotpReset ? (
                  <>
                    <Text className={styles.totpResetMessage} role="alert">
                      This clears the authenticator, signs the user out of all sessions, and removes any lockout.
                      It also invalidates recovery codes. At the next sign-in, they must scan a new QR code
                      and verify a 6-digit code.
                    </Text>
                    <div className={styles.totpResetActions}>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={resettingTotp}
                        onClick={() => setConfirmTotpReset(false)}
                      >
                        Cancel
                      </Button>
                      <Button type="button" variant="danger" loading={resettingTotp} onClick={resetTotp}>
                        Confirm TOTP reset
                      </Button>
                    </div>
                  </>
                ) : (
                  <Button type="button" variant="secondary" onClick={() => setConfirmTotpReset(true)}>
                    Reset TOTP
                  </Button>
                )}
              </div>
            )}
          </form>
        </Modal>
      )}
      {deleteTarget && (
        <Modal
          title="Delete user?"
          onClose={() => setDeleteTarget(null)}
          size="small"
          footer={(
            <div className={styles.formActions}>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" loading={deleting} onClick={confirmDelete}>Delete user</Button>
            </div>
          )}
        >
          <p className={styles.confirmText}>This permanently removes <strong>{deleteTarget.name}</strong> and revokes their sessions.</p>
        </Modal>
      )}
    </div>
  );
};

export default UsersPage;
