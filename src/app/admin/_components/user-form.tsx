import Link from "next/link";
import { ROLES } from "@/lib/roles";
import { deleteUser, updateUser } from "../user-actions";

export function UserForm({
  u,
  self,
  isAdmin,
}: {
  u: { id: string; name: string; email: string; role: string; bio: string };
  self: boolean;
  isAdmin: boolean;
}) {
  return (
    <>
      <form action={updateUser}>
        <input type="hidden" name="id" value={u.id} />
        <h2>Name</h2>
        <table className="form-table">
          <tbody>
            <tr>
              <th><label htmlFor="name">Display name <span className="wpa-description">(required)</span></label></th>
              <td><input id="name" name="name" className="regular-text" defaultValue={u.name} required /></td>
            </tr>
            <tr>
              <th><label htmlFor="role">Role</label></th>
              <td>
                {isAdmin && !self ? (
                  <select id="role" name="role" defaultValue={u.role}>
                    {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                ) : (
                  <strong>{ROLES[u.role as keyof typeof ROLES] ?? u.role}</strong>
                )}
              </td>
            </tr>
          </tbody>
        </table>
        <h2>Contact Info</h2>
        <table className="form-table">
          <tbody>
            <tr>
              <th><label htmlFor="email">Email <span className="wpa-description">(required)</span></label></th>
              <td><input id="email" name="email" type="email" className="regular-text" defaultValue={u.email} required /></td>
            </tr>
          </tbody>
        </table>
        <h2>About {self ? "Yourself" : "the user"}</h2>
        <table className="form-table">
          <tbody>
            <tr>
              <th><label htmlFor="bio">Biographical Info</label></th>
              <td>
                <textarea id="bio" name="bio" rows={5} className="large-text" defaultValue={u.bio} />
                <p className="wpa-description">Share a little biographical information. It helps readers trust who writes the guides.</p>
              </td>
            </tr>
          </tbody>
        </table>
        <h2>Account Management</h2>
        <table className="form-table">
          <tbody>
            <tr>
              <th><label htmlFor="password">New Password</label></th>
              <td>
                <input id="password" name="password" type="password" className="regular-text" autoComplete="new-password" minLength={10} />
                <p className="wpa-description">Leave empty to keep the current password. At least 10 characters.</p>
              </td>
            </tr>
          </tbody>
        </table>
        <p><button className="button-primary">{self ? "Update Profile" : "Update User"}</button></p>
      </form>
      {isAdmin && !self && (
        <form action={deleteUser} style={{ marginTop: 30 }}>
          <input type="hidden" name="id" value={u.id} />
          <p>
            <button className="button-link-delete">Delete this user</button>{" "}
            <span className="wpa-description">Their posts will be attributed to you.</span>
          </p>
        </form>
      )}
      {!self && <p><Link href="/admin/users">← Back to Users</Link></p>}
    </>
  );
}
