import { config } from '../config/index.js';
import { signToken } from '../utils/jwt.js';
import { HttpError } from '../utils/http.js';
import { getAuthUser, verifyCredentials } from '../security/user.service.js';

export async function login(username, password) {
  const user = await verifyCredentials(username, password);
  const token = signToken(
    { sub: user.id, username: user.username, role: user.role },
    config.JWT_SECRET,
    config.TOKEN_TTL_SECONDS
  );
  return {
    token,
    user,
    permissions: user.permissions
  };
}

export async function getProfile(userId) {
  const user = await getAuthUser(userId);
  if (!user) throw new HttpError(401, '登录状态已失效');
  return user;
}
