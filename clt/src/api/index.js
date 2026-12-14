import { http } from './http.js';

export const api = {
  login: (username, password) => http.post('/auth/login', { username, password }),
  me: () => http.get('/auth/me'),
  menus: () => http.get('/menus'),
  form: (formKey) => http.get(`/forms/${formKey}`),
  definitions: () => http.get('/form-definitions'),
  definition: (formKey) => http.get(`/form-definitions/${formKey}`),
  saveDefinition: (formKey, data) => http.put(`/form-definitions/${formKey}`, data),
  menuDefinition: () => http.get('/menu-definitions'),
  saveMenuDefinition: (data) => http.put('/menu-definitions', data),
  records: (formKey, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return http.get(`/forms/${formKey}/data${query ? `?${query}` : ''}`);
  },
  record: (formKey, id) => http.get(`/forms/${formKey}/data/${id}`),
  create: (formKey, data) => http.post(`/forms/${formKey}/data`, data),
  update: (formKey, id, data) => http.put(`/forms/${formKey}/data/${id}`, data),
  remove: (formKey, id) => http.del(`/forms/${formKey}/data/${id}`),
  users: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return http.get(`/users${query ? `?${query}` : ''}`);
  },
  createUser: (data) => http.post('/users', data),
  updateUser: (id, data) => http.put(`/users/${id}`, data),
  removeUser: (id) => http.del(`/users/${id}`)
};
