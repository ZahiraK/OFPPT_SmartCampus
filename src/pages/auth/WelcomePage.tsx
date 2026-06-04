import { useNavigate } from 'react-router-dom';
import { Building2, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { useEstablishmentStore } from '@/store/establishmentStore';
import { ESTABLISHMENTS } from '@/lib/establishments';
import { OFPPT_LOGO } from '@/lib/themeColors';
import type { EstablishmentId } from '@/types';

export function WelcomePage() {
  const navigate = useNavigate();
  const { setEstablishment } = useEstablishmentStore();

  const enterSpace = (id: EstablishmentId) => {
    setEstablishment(id);
    navigate('/login');
  };

  const cmc = ESTABLISHMENTS.cmc;
  const ofppt = ESTABLISHMENTS.ofppt;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-8"
      style={{ backgroundColor: 'var(--bg-app)' }}
    >
      <p className="text-sm font-medium text-neutral-500 mb-2">Plateforme unifiée</p>
      <h1 className="text-2xl sm:text-3xl font-bold text-neutral-800 text-center mb-2">
        Choisissez votre espace
      </h1>
      <p className="text-sm text-neutral-500 text-center max-w-lg mb-10">
        Une seule application pour le CMC et l&apos;OFPPT — interface et services adaptés à votre
        établissement.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
        <Card
          hover
          onClick={() => enterSpace('cmc')}
          className="relative overflow-hidden border-2 border-transparent hover:border-primary-400 transition-all cursor-pointer group"
        >
          <div className="flex flex-col items-center text-center p-4">
            <img src={cmc.logo} alt={cmc.logoAlt} className="w-20 h-20 object-contain mb-4" />
            <h2 className="text-lg font-bold text-primary-400">Espace CMC</h2>
            <p className="text-xs text-neutral-500 mt-1">{cmc.appSubtitle}</p>
            <p className="text-xs text-neutral-600 mt-3 leading-relaxed">{cmc.poleCountLabel}</p>
            <p className="text-[11px] text-neutral-400 mt-1">{cmc.filiereCountLabel}</p>
            <ul className="text-[11px] text-neutral-500 mt-4 space-y-1 text-left w-full">
              <li>· Stagiaires, formateurs, admin</li>
              <li>· Chefs de pôle & gestionnaires</li>
              <li>· FabLab, terrains, événements</li>
            </ul>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-400 mt-5 group-hover:gap-2 transition-all">
              Entrer <ArrowRight size={14} />
            </span>
          </div>
        </Card>

        <Card
          hover
          onClick={() => enterSpace('ofppt')}
          className="relative overflow-hidden border-2 border-transparent transition-all cursor-pointer group hover:border-[var(--ofppt-logo-blue,#004b91)]"
        >
          <div className="flex flex-col items-center text-center p-4">
            <img
              src={ofppt.logo}
              alt={ofppt.logoAlt}
              className="h-20 w-auto max-w-[180px] object-contain mb-4"
            />
            <h2 className="text-lg font-bold" style={{ color: OFPPT_LOGO.blue }}>
              Espace OFPPT
            </h2>
            <p className="text-xs text-neutral-500 mt-1 text-center leading-snug px-1">
              OFPPT — Formation professionnelle
            </p>
            <p className="text-[10px] text-neutral-400 mt-1 text-center line-clamp-2 px-1">
              {ofppt.appSubtitle}
            </p>
            <p className="text-xs text-neutral-600 mt-2">{ofppt.poleCountLabel}</p>
            <p className="text-[11px] text-neutral-400 mt-1">{ofppt.filiereCountLabel}</p>
            <ul className="text-[11px] text-neutral-500 mt-4 space-y-1 text-left w-full">
              <li>· Stagiaires, formateurs, admin</li>
              <li>· Gestionnaire (sans chef de pôle)</li>
              <li>· Cours, notes, présence, événements</li>
            </ul>
            <span
              className="inline-flex items-center gap-1 text-xs font-semibold mt-5 group-hover:gap-2 transition-all"
              style={{ color: OFPPT_LOGO.blue }}
            >
              Entrer <ArrowRight size={14} />
            </span>
          </div>
        </Card>
      </div>

      <p className="text-[11px] text-neutral-400 mt-10 flex items-center gap-1.5">
        <Building2 size={12} />
        Hackathon OFPPT · SmartCampus multi-établissements
      </p>
    </div>
  );
}
