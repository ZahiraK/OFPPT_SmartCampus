import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { getDemoCredentials, ROLE_ROUTES } from '@/lib/constants';
import { getEstablishment, getRolesForEstablishment, applyEstablishmentTheme } from '@/lib/establishments';
import { STAGIAIRE_TEST_DEFAULT } from '@/lib/stagiaireAccounts';
import { useEstablishmentStore } from '@/store/establishmentStore';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { Role } from '@/types';

const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Minimum 6 caractères'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { establishmentId, clearEstablishment } = useEstablishmentStore();
  const config = establishmentId ? getEstablishment(establishmentId) : null;
  const roles = establishmentId ? getRolesForEstablishment(establishmentId) : [];

  const [selectedRole, setSelectedRole] = useState<Role>('stagiaire');
  const [showPassword, setShowPassword] = useState(false);

  const creds = establishmentId ? getDemoCredentials(establishmentId) : null;
  const defaultCreds = creds?.stagiaire ?? { email: '', password: '' };

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: defaultCreds.email, password: defaultCreds.password },
  });

  useEffect(() => {
    if (!establishmentId) {
      navigate('/', { replace: true });
      return;
    }
    applyEstablishmentTheme(establishmentId);
    const firstRole = roles[0] ?? 'stagiaire';
    setSelectedRole(firstRole);
    const demo = getDemoCredentials(establishmentId)[firstRole as keyof ReturnType<typeof getDemoCredentials>];
    if (demo) {
      setValue('email', demo.email);
      setValue('password', demo.password);
    }
  }, [establishmentId, navigate, roles, setValue]);

  if (!establishmentId || !config) return null;

  const onRoleSelect = (role: Role) => {
    setSelectedRole(role);
    if (role === 'stagiaire' && establishmentId === 'cmc') {
      setValue('email', STAGIAIRE_TEST_DEFAULT.email);
      setValue('password', STAGIAIRE_TEST_DEFAULT.password);
    } else {
      const demo = getDemoCredentials(establishmentId)[role as keyof ReturnType<typeof getDemoCredentials>];
      if (demo) {
        setValue('email', demo.email);
        setValue('password', demo.password);
      }
    }
  };

  const onSubmit = async (data: LoginForm) => {
    const result = await login(data.email, data.password, selectedRole);
    if (result.success) {
      const routeRole = (result.role ?? selectedRole) as Role;
      if (result.roleAdjusted) {
        toast.info(`Connecté en tant que ${t.roles[routeRole]}`);
      }
      toast.success('Connexion réussie');
      navigate(ROLE_ROUTES[routeRole]);
    } else {
      toast.error(result.error ?? 'Erreur de connexion');
    }
  };

  const demoCreds = getDemoCredentials(establishmentId)[selectedRole as keyof ReturnType<typeof getDemoCredentials>];
  const demo =
    selectedRole === 'stagiaire' && establishmentId === 'cmc'
      ? {
          email: STAGIAIRE_TEST_DEFAULT.email,
          password: STAGIAIRE_TEST_DEFAULT.password,
          name: `${STAGIAIRE_TEST_DEFAULT.displayName} (${STAGIAIRE_TEST_DEFAULT.stagiaireId})`,
        }
      : demoCreds;

  return (
    <div
      className="min-h-screen relative bg-dot-grid flex flex-col items-center justify-center p-4"
      style={{ backgroundColor: 'var(--bg-app)' }}
    >
      <button
        type="button"
        onClick={() => {
          clearEstablishment();
          navigate('/');
        }}
        className="absolute top-4 left-4 flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-700"
      >
        <ArrowLeft size={16} />
        Changer d&apos;espace
      </button>

      {config.logo && (
        <img
          src={config.logo}
          alt={config.logoAlt}
          className={cn(
            'mb-3 object-contain',
            establishmentId === 'ofppt' ? 'h-20 w-auto max-w-[200px]' : 'w-20 h-20'
          )}
        />
      )}

      <h1 className="text-2xl font-bold text-primary-400">{config.appName}</h1>
      <p className="text-sm text-neutral-400 mt-1 mb-8 text-center max-w-md leading-relaxed">
        {config.appSubtitle}
      </p>

      <Card className="w-full max-w-md">
        <p className="text-sm font-medium text-neutral-600 mb-3">{t.selectRole}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-6">
          {roles.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => onRoleSelect(role)}
              className={cn(
                'px-3 py-2 rounded-full text-xs font-medium border transition-colors',
                selectedRole === role
                  ? 'bg-primary-400 text-white border-primary-400'
                  : 'border-neutral-200 text-neutral-600 hover:border-primary-300 hover:bg-primary-50'
              )}
            >
              {t.roles[role]}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label={t.email} type="email" error={errors.email?.message} {...register('email')} />
          <div className="relative">
            <Input
              label={t.password}
              type={showPassword ? 'text' : 'password'}
              error={errors.password?.message}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[34px] text-neutral-400 hover:text-neutral-600"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {t.login}
          </Button>
        </form>

        {demo && (
          <div className="mt-4 p-3 rounded-lg bg-neutral-50 border border-neutral-100">
            <p className="text-xs font-medium text-neutral-500 mb-1">{t.demoCredentials}</p>
            <p className="text-xs text-neutral-600">
              {demo.email} / {demo.password}
            </p>
            {selectedRole === 'stagiaire' && establishmentId === 'cmc' && (
              <p className="text-xs text-neutral-500 mt-1">
                Lié à <strong>stag-005 Omar Benali</strong> — marquez-le absent en séance, puis vérifiez la
                cloche.
              </p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
