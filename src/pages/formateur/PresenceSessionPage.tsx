import { useState, useRef, useEffect } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { generateCode4 } from '@/lib/utils';
import { getDemoCollection } from '@/lib/demoData';
import type { Session } from '@/types';

interface StagRow {
  id: string;
  name: string;
  present: boolean;
  note: string;
}

export function PresenceSessionPage() {
  const [mode, setMode] = useState<'presentiel' | 'enligne'>('presentiel');
  const [rows, setRows] = useState<StagRow[]>(
    getDemoCollection<{ id: string; name: string }>('stagiaires').map((s) => ({
      id: s.id,
      name: s.name,
      present: false,
      note: '',
    }))
  );
  const [search, setSearch] = useState('');
  const [codeModal, setCodeModal] = useState(false);
  const [code, setCode] = useState('');
  const [detected, setDetected] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { data: sessions } = useCollection<Session>(COLLECTIONS.sessions);

  useEffect(() => {
    if (mode !== 'presentiel') return;
    let stream: MediaStream | null = null;
    navigator.mediaDevices?.getUserMedia({ video: true }).then((s) => {
      stream = s;
      if (videoRef.current) videoRef.current.srcObject = s;
    }).catch(() => {});
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [mode]);

  const filtered = rows.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()));

  const confirm = () => {
    if (mode === 'enligne') {
      setCode(generateCode4());
      setCodeModal(true);
    } else {
      toast.success('Séance enregistrée');
    }
  };

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Séance de présence</h1>
      <select className="w-full max-w-md h-10 px-3 border rounded-lg mb-4 text-sm">
        {sessions.map((s) => <option key={s.id}>{s.moduleName}</option>)}
      </select>
      <div className="flex gap-2 mb-6">
        {(['presentiel', 'enligne'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${
              mode === m ? 'bg-primary-400 text-white' : 'bg-white border border-neutral-200'
            }`}
          >
            {m === 'presentiel' ? 'Présentiel' : 'En Ligne'}
          </button>
        ))}
      </div>

      {mode === 'presentiel' ? (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <div className="relative aspect-video bg-neutral-900 rounded-xl overflow-hidden">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              {detected && (
                <div className="absolute bottom-4 left-4 bg-primary-400 text-white px-3 py-2 rounded-lg text-sm font-bold">
                  {detected}
                </div>
              )}
            </div>
            <Button className="w-full mt-3" onClick={() => setDetected('Youssef El Amrani')}>
              Simuler détection
            </Button>
          </Card>
          <Card>
            <h3 className="font-bold mb-3">Liste détectée</h3>
            {rows.slice(0, 4).map((r) => (
              <div key={r.id} className="flex justify-between py-2 border-b border-neutral-50">
                <span className="text-sm">{r.name}</span>
                <Badge variant={r.present ? 'success' : 'neutral'}>{r.present ? 'Présent' : '—'}</Badge>
              </div>
            ))}
          </Card>
          <div className="lg:col-span-2">
            <Card>
              <h3 className="font-bold mb-4">Override manuel</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-neutral-500 uppercase">
                    <th className="text-left py-2">Stagiaire</th>
                    <th>Statut</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.id} className="border-t border-neutral-50">
                      <td className="py-2 flex items-center gap-2">
                        <Avatar name={r.name} size={28} />
                        {r.name}
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...rows];
                            next[i].present = !next[i].present;
                            setRows(next);
                          }}
                          className={`px-3 py-1 rounded-full text-xs ${r.present ? 'bg-success/20 text-success' : 'bg-neutral-100'}`}
                        >
                          {r.present ? 'Présent' : 'Absent'}
                        </button>
                      </td>
                      <td>
                        <input
                          value={r.note}
                          onChange={(e) => {
                            const next = [...rows];
                            next[i].note = e.target.value;
                            setRows(next);
                          }}
                          className="w-full max-w-[120px] h-8 px-2 border rounded text-xs"
                          placeholder="Note"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <div className="flex gap-2 mb-4">
            <Button size="sm" onClick={() => setRows(rows.map((r) => ({ ...r, present: true })))}>Tous Présents</Button>
            <Button size="sm" variant="secondary" onClick={() => setRows(rows.map((r) => ({ ...r, present: false })))}>Tous Absents</Button>
          </div>
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} className="w-full h-10 pl-9 border rounded-lg text-sm" placeholder="Rechercher..." />
          </div>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {filtered.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2 border-b border-neutral-50">
                <div className="flex items-center gap-2">
                  <Avatar name={r.name} size={32} />
                  <span className="text-sm font-medium">{r.name}</span>
                </div>
                <div className="flex rounded-lg overflow-hidden border border-neutral-200">
                  {(['Présent', 'Absent'] as const).map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        const next = [...rows];
                        const idx = rows.findIndex((x) => x.id === r.id);
                        next[idx].present = label === 'Présent';
                        setRows(next);
                      }}
                      className={`px-3 py-1 text-xs ${
                        (label === 'Présent') === r.present ? 'bg-primary-400 text-white' : 'bg-white text-neutral-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
      <Button className="mt-6" onClick={confirm}>Confirmer la séance</Button>
      <Modal open={codeModal} onClose={() => setCodeModal(false)} title="Code de présence">
        <p className="text-center text-5xl font-bold text-primary-400 tracking-widest my-8">{code}</p>
        <p className="text-center text-sm text-neutral-500">Communiquez ce code aux stagiaires</p>
      </Modal>
    </div>
  );
}
