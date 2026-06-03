import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { DEMO_CREDENTIALS, ROLE_ROUTES } from '@/lib/constants';
import { STAGIAIRE_TEST_DEFAULT } from '@/lib/stagiaireAccounts';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { Role } from '@/types';
import logoIcon from '@/assets/logo-icon.png';
import logoFull from '@/assets/logo.png';

const roles: Role[] = ['stagiaire', 'formateur', 'admin', 'chefpole', 'gestionnaire'];

const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Minimum 6 caractères'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const [selectedRole, setSelectedRole] = useState<Role>('stagiaire');
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: STAGIAIRE_TEST_DEFAULT.email,
      password: STAGIAIRE_TEST_DEFAULT.password,
    },
  });

  const onRoleSelect = (role: Role) => {
    setSelectedRole(role);
    if (role === 'stagiaire') {
      setValue('email', STAGIAIRE_TEST_DEFAULT.email);
      setValue('password', STAGIAIRE_TEST_DEFAULT.password);
    } else {
      setValue('email', DEMO_CREDENTIALS[role].email);
      setValue('password', DEMO_CREDENTIALS[role].password);
    }
  };

  const onSubmit = async (data: LoginForm) => {
    const result = await login(data.email, data.password, selectedRole);
    if (result.success) {
      const routeRole = result.role ?? selectedRole;
      if (result.roleAdjusted) {
        toast.info(`Connecté en tant que ${t.roles[routeRole]}`);
      }
      toast.success('Connexion réussie');
      navigate(ROLE_ROUTES[routeRole]);
    } else {
      toast.error(result.error ?? 'Erreur de connexion');
    }
  };

  const demo =
    selectedRole === 'stagiaire'
      ? {
          email: STAGIAIRE_TEST_DEFAULT.email,
          password: STAGIAIRE_TEST_DEFAULT.password,
          name: `${STAGIAIRE_TEST_DEFAULT.displayName} (${STAGIAIRE_TEST_DEFAULT.stagiaireId})`,
        }
      : DEMO_CREDENTIALS[selectedRole];

  return (
    <div className="min-h-screen bg-dot-grid flex flex-col items-center justify-center p-4" style={{ backgroundColor: 'var(--bg-app)' }}>
      <img src={logoIcon} alt="CMC" className="w-20 h-20 object-contain mb-3" />
      <img src={logoFull} alt="Cités des Métiers et des Compétences" className="w-[200px] max-w-full mb-4" />
      <h1 className="text-2xl font-bold text-primary-400">{t.appName}</h1>
      <p className="text-sm text-neutral-400 mt-1 mb-8">{t.appSubtitle}</p>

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
                  : 'border-neutral-200 text-neutral-600 hover:border-primary-300'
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

        <div className="mt-4 p-3 rounded-lg bg-neutral-50 border border-neutral-100">
          <p className="text-xs font-medium text-neutral-500 mb-1">{t.demoCredentials}</p>
          <p className="text-xs text-neutral-600">
            {demo.email} / {demo.password}
          </p>
          {selectedRole === 'stagiaire' && (
            <p className="text-xs text-neutral-500 mt-1">
              Lié à <strong>stag-005 Omar Benali</strong> — marquez-le absent en séance, puis vérifiez la
              cloche.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
