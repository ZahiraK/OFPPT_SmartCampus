import { Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { Terrain } from '@/types';

interface TerrainCardProps {
  terrain: Terrain;
  onSelect: (terrain: Terrain) => void;
}

export function TerrainCard({ terrain, onSelect }: TerrainCardProps) {
  return (
    <Card
      hover
      onClick={() => onSelect(terrain)}
      className="overflow-hidden !p-0 group"
    >
      <div className="relative h-56 sm:h-64 md:h-72 lg:h-80 overflow-hidden">
        <img
          src={terrain.imageUrl}
          alt={terrain.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/80 via-neutral-900/20 to-transparent" />
        <span
          className={`absolute top-4 right-4 w-3.5 h-3.5 rounded-full ring-2 ring-white ${
            terrain.available ? 'bg-success' : 'bg-danger'
          }`}
        />
        <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
          <Badge
            variant={terrain.available ? 'success' : 'danger'}
            className="mb-2 bg-white/20 backdrop-blur-sm border-0 text-white"
          >
            {terrain.available ? 'Disponible' : 'Occupé'}
          </Badge>
          <h2 className="text-xl md:text-2xl font-bold">{terrain.name}</h2>
          <p className="flex items-center gap-1.5 text-sm text-white/90 mt-1">
            <Users size={16} />
            Capacité : {terrain.capacity} personnes
          </p>
        </div>
      </div>
    </Card>
  );
}
