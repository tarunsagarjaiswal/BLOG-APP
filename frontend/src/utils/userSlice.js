import { createSlice } from "@reduxjs/toolkit";

function getInitialUser() {
  try {
    const raw = localStorage.getItem("user");
    if (!raw || raw === "undefined") {
      localStorage.removeItem("user");
      return { token: null };
    }
    return JSON.parse(raw) || { token: null };
  } catch {
    localStorage.removeItem("user");
    return { token: null };
  }
}

const userSlice = createSlice({
  name: "userSlice",
  initialState: getInitialUser(),
  reducers: {
    login(state, action) {
      if (!action.payload) return state;
      localStorage.setItem("user", JSON.stringify(action.payload));
      return action.payload;
    },
    logout() {
      localStorage.removeItem("user");
      return { token: null };
    },
  },
});

export const { login, logout } = userSlice.actions;
export default userSlice.reducer;