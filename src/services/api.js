import axios from 'axios';

// Create an Axios instance with a base URL.
const api = axios.create({
    baseURL: 'http://127.0.0.1:3000/api',
    headers: {

        'Content-Type': 'application/json',

    },
});

/*
  You can also intercept requests or responses here if you need to.
  For example, to add an auth token to every request:

  api.interceptors.request.use(config => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });
*/

export default api;