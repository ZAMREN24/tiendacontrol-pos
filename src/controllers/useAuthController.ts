import { useCallback, useEffect, useState } from 'react';
import type { AppView, Profile, UserRole } from '../models/types';
import { authService } from '../services/authService';
import { getSupabaseClient, isSupabaseConfigured } from '../services/supabaseClient';

export function useAuthController() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<AppView>('pos');

  const syncInitialViewForRole = useCallback((role: UserRole) => {
    setActiveView(role === 'gerente' ? 'dashboard' : 'pos');
  }, []);

  const loadSession = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError('Falta configurar las variables de entorno de Supabase.');
      return;
    }

    setLoading(true);
    try {
      const current = await authService.getCurrentProfile();
      setProfile(current);
      if (current) {
        syncInitialViewForRole(current.role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al validar la sesión.');
    } finally {
      setLoading(false);
    }
  }, [syncInitialViewForRole]);

  useEffect(() => {
    loadSession();

    if (!isSupabaseConfigured) return;
    const supabase = getSupabaseClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setProfile(null);
        setActiveView('pos');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadSession]);

  const clearMessages = useCallback(() => {
    setError(null);
    setInfoMessage(null);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      clearMessages();
      if (!email.trim() || !password) {
        setError('Ingresa tu correo electrónico y contraseña.');
        return false;
      }

      setSubmitting(true);
      try {
        const res = await authService.signIn(email, password);
        if (res.error || !res.profile) {
          setError(res.error || 'No se pudo iniciar sesión.');
          return false;
        }
        setProfile(res.profile);
        syncInitialViewForRole(res.profile.role);
        return true;
      } finally {
        setSubmitting(false);
      }
    },
    [clearMessages, syncInitialViewForRole]
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName: string,
      role: UserRole
    ): Promise<boolean> => {
      clearMessages();
      if (!fullName.trim() || !email.trim() || !password) {
        setError('Completa nombre, correo y contraseña para registrarte.');
        return false;
      }
      if (password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.');
        return false;
      }

      setSubmitting(true);
      try {
        const res = await authService.signUp(email, password, fullName, role);
        if (res.error) {
          setError(res.error);
          return false;
        }
        if (res.requiresEmailConfirmation) {
          setInfoMessage(res.message || 'Revisa tu correo para confirmar la cuenta.');
          return true;
        }
        if (res.profile) {
          setProfile(res.profile);
          syncInitialViewForRole(res.profile.role);
          return true;
        }
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [clearMessages, syncInitialViewForRole]
  );

  const switchRole = useCallback(
    async (targetRole: UserRole) => {
      if (!profile || profile.role === targetRole) return;
      clearMessages();
      setSubmitting(true);
      try {
        const updated = await authService.switchAuthenticatedRole(profile.id, targetRole);
        setProfile(updated);
        syncInitialViewForRole(updated.role);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudo cambiar el rol en Supabase.'
        );
      } finally {
        setSubmitting(false);
      }
    },
    [clearMessages, profile, syncInitialViewForRole]
  );

  const navigate = useCallback(
    (nextView: AppView) => {
      if (!profile) return;
      if (profile.role === 'cajero' && nextView !== 'pos') {
        setActiveView('pos');
        return;
      }
      setActiveView(nextView);
    },
    [profile]
  );

  const signOut = useCallback(async () => {
    clearMessages();
    await authService.signOut();
    setProfile(null);
    setActiveView('pos');
  }, [clearMessages]);

  return {
    profile,
    loading,
    submitting,
    error,
    infoMessage,
    activeView,
    clearMessages,
    signIn,
    signUp,
    switchRole,
    navigate,
    signOut,
  };
}
