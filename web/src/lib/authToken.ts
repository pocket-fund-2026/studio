const KEY = "studio_token";

export const getAuthToken = async (): Promise<string | null> =>
  localStorage.getItem(KEY);

export const setAuthToken = (token: string | null) => {
  if (token) localStorage.setItem(KEY, token);
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("studio-auth"));
};
