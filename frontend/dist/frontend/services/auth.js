const SESSION_KEY = "wingman_session";

export const getSession = () => {
  try {
    const session = localStorage.getItem(SESSION_KEY);
    return session ? JSON.parse(session) : null;
  } catch (e) {
    return null;
  }
};

export const isAuthenticated = () => {
  const session = getSession();
  return !!(session && session.loggedIn === true);
};

export const currentUsername = () => {
  const session = getSession();
  return session ? session.username : null;
};

export const login = (username) => {
  const session = {
    username,
    loggedIn: true,
    loginTime: Math.floor(Date.now() / 1000)
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
};

export const logout = () => {
  localStorage.removeItem(SESSION_KEY);
};

export const userKey = (key) => {
  const username = currentUsername();
  return username ? `${username}_${key}` : key;
};