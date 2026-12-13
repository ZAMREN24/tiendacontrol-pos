import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Store,
  User,
} from 'lucide-react';
import type { UserRole } from '../models/types';

interface LoginViewProps {
  submitting: boolean;
  error: string | null;
  infoMessage: string | null;
  onClearMessages: () => void;
  onSignIn: (email: string, password: string) => Promise<boolean>;
  onSignUp: (
    email: string,
    password: string,
    fullName: string,
    role: UserRole
  ) => Promise<boolean>;
}

export function LoginView({
  submitting,
  error,
  infoMessage,
  onClearMessages,
  onSignIn,
  onSignUp,
}: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('cajero');
  const [showPassword, setShowPassword] = useState(false);

  const handleModeChange = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    onClearMessages();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      await onSignIn(email, password);
    } else {
      await onSignUp(email, password, fullName, role);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 grid lg:grid-cols-12">
      {/* Left Brand & Value Proposition Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-slate-900 text-white p-12 flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
              <Store className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">
              TiendaControl POS
            </span>
          </div>

          <h1 className="font-display font-bold text-3xl xl:text-4xl leading-tight tracking-tight text-balance mb-5">
            Control total de inventario, vencimientos y caja en tiempo real.
          </h1>
          <p className="text-slate-300 text-base leading-relaxed max-w-md">
            Opera el punto de venta sin errores de stock, detecta mercancía próxima a vencerse
            con semáforo automático y audita el cuadre de efectivo en cada turno.
          </p>
        </div>

        <div className="space-y-4 border-t border-slate-800 pt-8">
          <div className="flex items-start gap-3">
            <span className="w-2 h-2 rounded-full bg-emerald-500 mt-2 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-white">Semáforo de Vencimientos</p>
              <p className="text-xs text-slate-400">
                Verde (&gt; 15 días), Amarillo (1–15 días) y Rojo (vencido o agotado).
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="w-2 h-2 rounded-full bg-amber-500 mt-2 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-white">Descuento de Stock Atómico</p>
              <p className="text-xs text-slate-400">
                Cada venta valida disponibilidad y actualiza el inventario al instante.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="w-2 h-2 rounded-full bg-sky-400 mt-2 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-white">Cuadre de Caja Transparente</p>
              <p className="text-xs text-slate-400">
                Compara automáticamente efectivo esperado vs. conteo físico al cierre.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-lg bg-slate-900 flex items-center justify-center text-white">
              <Store className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-lg text-slate-900">
              TiendaControl POS
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => handleModeChange('login')}
                className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('register')}
                className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Crear Cuenta
              </button>
            </div>

            <div className="mb-6">
              <h2 className="font-display font-bold text-2xl text-slate-900">
                {mode === 'login' ? 'Bienvenido de nuevo' : 'Registro de Usuario'}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {mode === 'login'
                  ? 'Ingresa tus credenciales para acceder según tu rol asignado.'
                  : 'Crea una cuenta y tu perfil se guardará automáticamente en Supabase.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="mb-5 flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm"
              >
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label
                      htmlFor="full-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Nombre completo
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="full-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ej. Laura Gómez"
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-medium text-slate-700 mb-1.5">
                      Rol inicial en la tienda
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setRole('cajero')}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          role === 'cajero'
                            ? 'border-slate-900 bg-slate-900/5 text-slate-900'
                            : 'border-slate-200 hover:border-slate-300 text-slate-600'
                        }`}
                      >
                        <p className="text-sm font-semibold">Cajero</p>
                        <p className="text-xs text-slate-500 mt-0.5">Caja y Punto de Venta</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('gerente')}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          role === 'gerente'
                            ? 'border-emerald-600 bg-emerald-50/70 text-slate-900'
                            : 'border-slate-200 hover:border-slate-300 text-slate-600'
                        }`}
                      >
                        <p className="text-sm font-semibold">Gerente</p>
                        <p className="text-xs text-slate-500 mt-0.5">Dashboard e Inventario</p>
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@tienda.com"
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                {submitting
                  ? 'Procesando...'
                  : mode === 'login'
                  ? 'Ingresar al Sistema'
                  : 'Crear Cuenta y Perfil'}
              </button>
            </form>

            {/* Helpful QA Testing Tip */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p>
                  <span className="font-medium text-slate-700">Pruebas rápidas de roles: </span>
                  Al iniciar sesión con una cuenta autenticada, el perfil se crea en la tabla{' '}
                  <code className="font-mono text-slate-700">profiles</code> y podrás alternar
                  entre <span className="font-medium text-slate-700">Cajero</span> y{' '}
                  <span className="font-medium text-slate-700">Gerente</span> desde la barra lateral.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
