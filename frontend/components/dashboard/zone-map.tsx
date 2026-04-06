import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface ZoneData {
  id: string;
  name: string;
  occupied: number;
  total: number;
}

const mockZones: ZoneData[] = [
  { id: '1', name: 'Zone A', occupied: 4, total: 5 },
  { id: '2', name: 'Zone B', occupied: 2, total: 4 },
  { id: '3', name: 'Zone C', occupied: 1, total: 4 },
  { id: '4', name: 'Zone D', occupied: 4, total: 4 },
];

export function ZoneMap() {
  const getZoneColor = (occupied: number, total: number) => {
    const ratio = occupied / total;
    if (ratio >= 0.8) return 'from-red-500/20 to-red-500/10 border-red-500/30';
    if (ratio >= 0.5) return 'from-amber-500/20 to-amber-500/10 border-amber-500/30';
    return 'from-emerald-500/20 to-emerald-500/10 border-emerald-500/30';
  };

  const getZoneDotColor = (occupied: number, total: number) => {
    const ratio = occupied / total;
    if (ratio >= 0.8) return 'bg-red-400';
    if (ratio >= 0.5) return 'bg-amber-400';
    return 'bg-emerald-400';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Zone Capacity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {mockZones.map((zone) => (
            <div
              key={zone.id}
              className={`glass p-4 rounded-xl border ${getZoneColor(zone.occupied, zone.total).split(' ').slice(2).join(' ')} hover:scale-105 transition-transform duration-300`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white/90">{zone.name}</h3>
                <span className="text-sm text-white/60">
                  {zone.occupied}/{zone.total}
                </span>
              </div>
              <div className="flex space-x-1">
                {Array.from({ length: zone.total }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                      i < zone.occupied ? getZoneDotColor(zone.occupied, zone.total) : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
              <div className="mt-3 h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${getZoneDotColor(zone.occupied, zone.total)}`}
                  style={{ width: `${(zone.occupied / zone.total) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
