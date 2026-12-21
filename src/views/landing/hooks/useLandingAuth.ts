import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Cookies from 'js-cookie';
import { toast } from 'react-toastify';

import api from 'utils/api';
import { refreshSocketAuth } from 'utils/socket';
import useCustomizationStore from 'store/customizationStore';

export interface LoginValues {
  username: string;
  password: string;
}

type CompanyData = Parameters<ReturnType<typeof useCustomizationStore.getState>['setCompany']>[0];

interface LoginResponse {
  ok: boolean;
  message?: string;
  accessToken: string;
  photo?: { data: number[] };
  user: unknown;
  company: CompanyData;
  fullName: string;
  abonentsPrefix: string;
}

const uint8ArrayToBase64 = (uint8Array: Uint8Array): string => {
  let binary = '';
  uint8Array.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

export function useLandingAuth() {
  const navigate = useNavigate();
  const { setCompany, setMahallalar } = useCustomizationStore();

  const [loginValues, setLoginValues] = useState<LoginValues>({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const loginSectionRef = useRef<HTMLDivElement | null>(null);

  const existingToken = Cookies.get('accessToken');

  const scrollToLogin = (): void => {
    if (loginSectionRef.current) {
      loginSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const input = document.getElementById('greenzone-login-username');
      if (input) setTimeout(() => input.focus(), 400);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!loginValues.username || !loginValues.password) {
      toast.warning('Iltimos, login va parolni kiriting');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.post<LoginResponse>('/auth/login', {
        login: loginValues.username,
        password: loginValues.password
      });
      const data = response.data;
      if (!data.ok) {
        toast.error(data.message || 'Kirishda xatolik yuz berdi');
        return;
      }

      toast.success('Tizimga muvaffaqiyatli kirildi');
      Cookies.set('accessToken', data.accessToken);
      refreshSocketAuth(data.accessToken);

      if (data.photo) {
        const uint8Array = new Uint8Array(data.photo.data);
        const base64Image = `data:image/png;base64,${uint8ArrayToBase64(uint8Array)}`;
        localStorage.setItem('avatar', base64Image);
        delete data.photo;
      }

      localStorage.setItem('user', JSON.stringify(data.user));
      setCompany(data.company);
      setMahallalar([]);
      localStorage.setItem('fullName', data.fullName);
      localStorage.setItem('abonentsPrefix', data.abonentsPrefix);
      navigate('/');
    } catch (error: unknown) {
      console.error('Login xatosi:', error);
      if (!axios.isAxiosError(error) || !error.response) {
        toast.error("Server bilan aloqa o'rnatib bo'lmadi. Server ishlamayotgan bo'lishi mumkin yoki internet aloqangizni tekshiring.");
      } else {
        const status = error.response.status;
        const msg = (error.response.data as { message?: string } | undefined)?.message;
        if (status >= 500) {
          toast.error(msg || 'Serverda ichki xatolik yuz berdi (Server error). Iltimos, administratorga murojaat qiling.');
        } else if (status === 429) {
          toast.error("Juda ko'p urinish amalga oshirildi. Iltimos, birozdan so'ng qayta urinib ko'ring.");
        } else if (status === 401 || status === 400 || status === 403) {
          toast.error(msg || 'Login yoki parol noto‘g‘ri');
        } else {
          toast.error(msg || `Kutilmagan xatolik yuz berdi (${status})`);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    loginValues,
    setLoginValues,
    showPassword,
    setShowPassword,
    isSubmitting,
    loginSectionRef,
    existingToken,
    scrollToLogin,
    handleLoginSubmit
  };
}
