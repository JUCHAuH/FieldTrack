
const users = {
  admin: { name: 'Administrador', role: 'admin' },
  carlos: { name: 'Carlos García', role: 'employee' },
};

const authService = {
  async login(username, password) {
    await new Promise((r) => setTimeout(r, 300));

    if ((username === 'admin' || username === 'carlos') && password === '1234') {
      return users[username];
    }

    const err = new Error('Usuario o contraseña incorrectos');
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  },

  async logout() {
    return true;
  },

  async getCurrentUser() {
    return null;
  },
};

export default authService;

export const login = (username, password) => authService.login(username, password);
// Mock credentials
const MOCK_USERS = {
  admin:  { password: '1234', data: { name: 'Administrador', role: 'admin' } },
  carlos: { password: '1234', data: { name: 'Carlos García',  role: 'employee' } },
  maria:  { password: '1234', data: { name: 'María López',    role: 'employee' } },
};

export const login = async (username, password) => {
  const entry = MOCK_USERS[username.toLowerCase().trim()];
  if (!entry || entry.password !== password) {
    throw new Error('Usuario o contraseña incorrectos');
  }
  return entry.data;
};

export const logout = async () => {
};
