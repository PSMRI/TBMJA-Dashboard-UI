// Synthetic login response: the same shape as the service's, with made-up values only.
export const login = {
  data: {
    Status: "New", designationID: 3, sessionStatus: "login success", fullName: "Test  User", isAuthenticated: true,
    userName: "test.user", userID: 1,
    previlegeObj: [{ roles: [{ RoleID: 1, RoleName: "Counsellor" }, { RoleID: 2, RoleName: "Nurse" }, { RoleID: 3, RoleName: "Counsellor" }], stateID: 2 }],
    Previlege: [{ Role: "Nurse", Service: "Stop TB" }],
    jwtToken: "fake-access-token", refreshToken: "fake-refresh-token", key: "fake-key",
    designation: { designationName: "Counsellor", designationID: 3 },
    facilityData: { location: { district: "", blockOrUlb: "", locationType: "", state: "" }, user: { demographics: { mobile: "0000000000", email: "test@example.invalid" } } },
  },
  statusCode: 200, errorMessage: "Success", status: "Success",
};

export const rejected = { data: null, statusCode: 5000, errorMessage: "Invalid username or password", status: "Failed" };
