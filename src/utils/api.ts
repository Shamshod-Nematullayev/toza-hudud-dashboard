import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';
import { SERVER_URL } from 'store/constant';
import { toast } from 'react-toastify';
import useCustomizationStore from 'store/customizationStore';
import { refreshSocketAuth } from 'utils/socket';

interface RetryConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

const api = axios.create({
  baseURL: SERVER_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': true
  }
});

api.interceptors.request.use((config) => {
  const accessToken = Cookies.get('accessToken');

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  const targetCompanyId = localStorage.getItem('targetCompanyId');
  if (targetCompanyId) {
    config.headers['x-target-company-id'] = targetCompanyId;
  }

  return config;
});

let isRefreshing = false;
let failedQueue: {
  resolve: (value?: unknown) => void;
  reject: (error: unknown) => void;
}[] = [];

const processQueue = (error: unknown, token?: string) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });

  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest = error.config as RetryConfig | undefined;

    if (error.response?.status === 403) {
      toast.error("Sizning ushbu amaliyotni bajarish uchun huquqingiz yo'q");
    }

    // Online Mahalla yoki tashqi integratsiya 401 xatosi bo'lsa, Greenzone sessiyasini buzmaslik
    const isOnlineMahallaReq = originalRequest?.url?.includes('/online-mahalla') || originalRequest?.headers?.['skip-auth-redirect'];

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isOnlineMahallaReq) {
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: unknown) => {
              originalRequest.headers!.Authorization = `Bearer ${token}`;
              resolve(api(originalRequest));
            },
            reject
          });
        });
      }

      isRefreshing = true;

      try {
        const { data } = await axios.post(SERVER_URL + '/auth/refresh-token', {}, { withCredentials: true });
        Cookies.set('accessToken', data.accessToken, {
          sameSite: 'lax',
          secure: window.location.protocol === 'https:'
        });
        refreshSocketAuth(data.accessToken);

        api.defaults.headers.common.Authorization = 'Bearer ' + data.accessToken;

        processQueue(null, data.accessToken);

        return api(originalRequest);
      } catch (err) {
        console.log(error);
        processQueue(err);

        Cookies.remove('accessToken');
        refreshSocketAuth(null);

        toast.error('Session expired. Please login again.');
        useCustomizationStore.getState().logOut();
        window.location.href = '/pages/login/login';

        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    if (
      (error.response?.status === 400 || error.response?.status === 404 || error.response?.status === 500 || (error.response?.status === 401 && isOnlineMahallaReq)) &&
      !Boolean(error.config?.headers?.['hide-error'])
    ) {
      // @ts-ignore
      const message = error.response?.data?.message || error.message || 'Xatolik kuzatildi';
      toast.error(message, { toastId: message });
    }

    return Promise.reject(error);
  }
);

export default api;
