let accessToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;
let unauthorizedHandled = false;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
  if (token) unauthorizedHandled = false;
};

export const getAccessToken = () => accessToken;

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};

export const notifyUnauthorized = () => {
  if (unauthorizedHandled) return;
  unauthorizedHandled = true;
  unauthorizedHandler?.();
};

export const resetUnauthorizedGuard = () => {
  unauthorizedHandled = false;
};