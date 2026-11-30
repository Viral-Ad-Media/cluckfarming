import { ROLES } from "@/lib/roles";
import { requireAdmin } from "@/lib/session";
import { createUser } from "../../user-actions";
import { Notice, PageTitle, sp } from "../../_components/ui";

export const metadata = { title: "Add New User" };

export default async function NewUser({ searchParams }: PageProps<"/admin/users/new">) {
  await requireAdmin();
  const q = await searchParams;
  return (
    <>
      <PageTitle title="Add New User" />
      {sp(q.error) && <Notice type="error">{sp(q.error)}</Notice>}
      <p>Create a brand new user and add them to this site. Share the password with them; they can change it on their profile.</p>
      <form action={createUser}>
        <table className="form-table">
          <tbody>
            <tr>
              <th><label htmlFor="name">Name <span className="wpa-description">(required)</span></label></th>
              <td><input id="name" name="name" className="regular-text" required autoComplete="off" /></td>
            </tr>
            <tr>
              <th><label htmlFor="email">Email <span className="wpa-description">(required)</span></label></th>
              <td><input id="email" name="email" type="email" className="regular-text" required autoComplete="off" /></td>
            </tr>
            <tr>
              <th><label htmlFor="password">Password <span className="wpa-description">(required)</span></label></th>
              <td><input id="password" name="password" type="password" className="regular-text" minLength={10} required autoComplete="new-password" /></td>
            </tr>
            <tr>
              <th><label htmlFor="role">Role</label></th>
              <td>
                <select id="role" name="role" defaultValue="author">
                  {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </td>
            </tr>
          </tbody>
        </table>
        <p><button className="button-primary">Add New User</button></p>
      </form>
    </>
  );
}
