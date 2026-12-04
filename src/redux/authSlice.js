
import { createSlice } from '@reduxjs/toolkit';

// 1. Lecture synchrone au démarrage :
// évite la perte de session lors d'un F5
const savedUser = localStorage.getItem('user');

const initialState = {
  user: savedUser ? JSON.parse(savedUser) : null,
  token: localStorage.getItem('token') || null
};

// 2. Création du Slice Redux
export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess: (state, action) => {
      const { token, user } = action.payload;

      state.token = token;
      state.user = user;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    },

    logout: (state) => {
      state.token = null;
      state.user = null;

      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }
});

// Exportation des actions
export const { loginSuccess, logout } = authSlice.actions;

// Exportation du reducer
export default authSlice.reducer;
