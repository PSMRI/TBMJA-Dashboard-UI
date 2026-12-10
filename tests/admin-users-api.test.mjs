import test from "node:test";
import assert from "node:assert/strict";
import { parseAdminUsers } from "../src/lib/api/adapters/usersAdapter.ts";

const row = (o = {}) => ({ id: 4938, FirstName: "Aarav", EmployeeID: "EMP-4938", ContactNo: "7888100031", UserName: "7888100031", role: "Registrar", StatusID: 2, name: "Aarav Jha", mobile: "78XXXXX031", status: "Inactive", ...o });

test("users parse from the admin list; the raw phone number is never shown", () => {
  const data = parseAdminUsers({ tab: "emp", total: 695, pages: 35, rows: [row(), row({ id: 1, status: "Active", UserName: "a.jha", EmployeeID: null })] });
  assert.equal(data.total, 695);
  assert.equal(data.pages, 35);
  const [a, b] = data.rows;
  assert.deepEqual([a.name, a.maskedContact, a.username, a.active, a.blockDistrict], ["Aarav Jha", "78XXXXX031", "******0031", false, "—"]);
  assert.deepEqual([b.username, b.employeeId, b.active], ["a.jha", "—", true]);
  assert.ok(!JSON.stringify(data).includes("7888100031"));
});

test("paging is read from the top level or a paging block; a row without an id is rejected", () => {
  assert.equal(parseAdminUsers({ rows: [], paging: { total: 3, pages: 1 } }).total, 3);
  assert.throws(() => parseAdminUsers({ rows: [row({ id: null })] }), /needs an ID/);
});
