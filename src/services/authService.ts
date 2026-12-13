import type { Profile, UserRole } from '../models/types';
import { getSupabaseClient } from './supabaseClient';

export interface AuthActionResult {
  profile: Profile | null;
  requiresEmailConfirmation?: boolean;
  message?: string;
  error?: string;
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada o confirma el enlace de verificación.';
  }
  if (lower.includes('user already registered')) {
    return 'Este correo ya está registrado. Intenta iniciar sesión.';
  }
  if (lower.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (lower.includes('rate limit')) {
    return 'Demasiados intentos en poco tiempo. Espera unos segundos e intenta de nuevo.';
  }
  return message;
}

async function fetchOrCreateProfile(
  userId: string,
  fallbackName: string,
  fallbackRole: UserRole
): Promise<Profile> {
  const supabase = getSupabaseClient();

  const { data: existing, error: fetchError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`No se pudo consultar el perfil: ${fetchError.message}`);
  }

  if (existing) {
    return existing as Profile;
  }

  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        full_name: fallbackName,
        role: fallbackRole,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (insertError) {
    throw new Error(`No se pudo crear automáticamente el perfil: ${insertError.message}`);
  }

  return inserted as Profile;
}

export const authService = {
  async getCurrentProfile(): Promise<Profile | null> {
    const supabase = getSupabaseClient();
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session?.user) {
      return null;
    }

    const user = session.user;
    const metaName =
      (user.user_metadata?.full_name as string | undefined) ||
      user.email?.split('@')[0] ||
      'Usuario';
    const metaRole: UserRole =
      user.user_metadata?.role === 'gerente' ? 'gerente' : 'cajero';

    return fetchOrCreateProfile(user.id, metaName, metaRole);
  },

  async signIn(email: string, password: string): Promise<AuthActionResult> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { profile: null, error: translateAuthError(error.message) };
    }

    if (!data.user) {
      return { profile: null, error: 'No se pudo obtener la sesión del usuario.' };
    }

    const metaName =
      (data.user.user_metadata?.full_name as string | undefined) ||
      data.user.email?.split('@')[0] ||
      'Usuario';
    const metaRole: UserRole =
      data.user.user_metadata?.role === 'gerente' ? 'gerente' : 'cajero';

    try {
      const profile = await fetchOrCreateProfile(data.user.id, metaName, metaRole);
      return { profile };
    } catch (err) {
      return {
        profile: null,
        error: err instanceof Error ? err.message : 'Error cargando el perfil.',
      };
    }
  },

  async signUp(
    email: string,
    password: string,
    fullName: string,
    role: UserRole
  ): Promise<AuthActionResult> {
    const supabase = getSupabaseClient();
    const cleanName = fullName.trim() || email.split('@')[0] || 'Usuario';

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: cleanName,
          role,
        },
      },
    });

    if (error) {
      return { profile: null, error: translateAuthError(error.message) };
    }

    if (data.session && data.user) {
      try {
        const profile = await fetchOrCreateProfile(data.user.id, cleanName, role);
        return { profile };
      } catch (err) {
        return {
          profile: null,
          error: err instanceof Error ? err.message : 'Cuenta creada, pero falló la creación del perfil.',
        };
      }
    }

    return {
      profile: null,
      requiresEmailConfirmation: true,
      message:
        'Cuenta creada. Revisa tu correo electrónico para confirmar la cuenta y luego inicia sesión (tu perfil se creará automáticamente con el rol elegido).',
    };
  },

  async switchAuthenticatedRole(userId: string, newRole: UserRole): Promise<Profile> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId)
      .select('*')
      .single();

    if (error) {
      throw new Error(`No se pudo cambiar el rol en Supabase: ${error.message}`);
    }

    return data as Profile;
  },

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
  },
};
