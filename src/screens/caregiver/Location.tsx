import { useState } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/Icon';
import { MapView } from '@/components/MapView';
import { Scene } from '@/components/Scene';
import { Badge, Banner, Button, Card, Chip, Divider, Field, ListRow, Row, SectionTitle, SimBadge, Stepper, Toggle, Txt } from '@/components/ui';
import { Screen, useNav, useOverlay, type ScreenProps } from '@/nav/Phone';
import { computeRoute, dist, fmtDistance, fmtLatLng, pathLength, walkMinutes } from '@/sim/geo';
import { uid, useStore } from '@/store/useStore';
import type { Place, Pt, SafeZone } from '@/store/types';
import { usePalette, useNow } from '@/theme';
import { ago, fmtTime } from '@/utils/time';
import { Gate } from './common';
import { usePatientStatus } from './Dashboard';

export function CgMap() {
  const p = usePalette();
  const nav = useNav();
  const now = useNow(1000);
  const status = usePatientStatus();
  const sharedPos = useStore((s) => s.sharedPos);
  const sharedT = useStore((s) => s.sharedT);
  const trail = useStore((s) => s.trail);
  const navState = useStore((s) => s.nav);
  const places = useStore((s) => s.places);
  const zones = useStore((s) => s.zones);
  const bracelet = useStore((s) => s.devices.find((d) => d.id === 'bracelet')!);
  const [sel, setSel] = useState<Place | null>(null);
  const dest = places.find((x) => x.id === navState.destId);
  return (
    <Screen title="Location" subtitle="Simulated GPS from the bracelet">
      <Gate perm="location">
        <Badge label={status.label} fg={status.fg} bg={status.bg} icon={status.icon} />
        <MapView mode="caregiver" showTrail onPlacePress={setSel} focusPlace={sel?.id ?? navState.destId} />
        <Row between>
          <Txt size={12.5} muted>
            {bracelet.connected && bracelet.gps ? `Live · updated ${ago(sharedT, now)}` : `GPS unavailable · last known ${ago(sharedT, now)}`}
          </Txt>
          <SimBadge />
        </Row>
        <Txt size={12} faint>
          {fmtLatLng(sharedPos)}
        </Txt>
        {navState.active && navState.mode === 'guided' && dest && (
          <Card style={{ gap: 6 }}>
            <Row gap={8}>
              <Icon name="navigation" size={18} color={p.info} />
              <Txt size={15} weight="bold">
                Guided walk to {dest.name}
              </Txt>
            </Row>
            <Txt size={13} muted>
              {fmtDistance(Math.max(0, navState.total - navState.progress))} remaining · {navState.status === 'offroute' ? 'off route — rerouting' : 'on route'}
            </Txt>
          </Card>
        )}
        {sel && (
          <Card style={{ gap: 8 }}>
            <Row gap={10}>
              <Scene kind={sel.scene} height={56} style={{ width: 76, borderRadius: 10 }} />
              <View style={{ flex: 1 }}>
                <Txt size={16} weight="bold">
                  {sel.name}
                </Txt>
                <Txt size={12.5} muted>
                  {sel.address} · {fmtDistance(pathLength(computeRoute(sharedPos, sel)))} from Ahmed
                </Txt>
              </View>
            </Row>
            <Row gap={8}>
              <Badge label={sel.approved ? 'Approved destination' : 'Not approved'} fg={sel.approved ? p.success : p.textMuted} bg={sel.approved ? p.successSoft : p.surface2} />
              <Badge label={zones.some((z) => z.active && dist(z, sel) <= z.r) ? 'Inside safe zone' : 'Outside safe zone'} fg={p.textMuted} bg={p.surface2} />
            </Row>
            <Button label="Edit place" size="sm" kind="secondary" onPress={() => nav.push('cg_placeEdit', { id: sel.id })} />
          </Card>
        )}
        <SectionTitle title="Safe zones" action="Manage" onAction={() => nav.push('cg_places')} />
        {zones.map((z) => (
          <Card key={z.id} onPress={() => nav.push('cg_zoneEdit', { id: z.id })}>
            <ListRow icon="shield" title={z.name} subtitle={`Radius ${z.r} m · ${z.active ? 'active' : 'paused'}`} right={<Badge label={dist(z, sharedPos) <= z.r ? 'Ahmed inside' : 'Ahmed outside'} fg={dist(z, sharedPos) <= z.r ? p.success : p.danger} bg={dist(z, sharedPos) <= z.r ? p.successSoft : p.dangerSoft} />} />
          </Card>
        ))}
        <SectionTitle title="Movement history" />
        <Card style={{ gap: 0 }}>
          {[...trail]
            .reverse()
            .slice(0, 6)
            .map((t, i) => {
              const at = places.find((x) => dist(x, t) < 40);
              return (
                <View key={`${t.t}-${i}`}>
                  {i > 0 && <Divider />}
                  <ListRow icon="pin" title={at ? at.name : fmtLatLng(t)} subtitle={fmtTime(t.t)} />
                </View>
              );
            })}
        </Card>
      </Gate>
    </Screen>
  );
}

export function CgPlaces() {
  const p = usePalette();
  const nav = useNav();
  const places = useStore((s) => s.places);
  const zones = useStore((s) => s.zones);
  return (
    <Screen title="Places & safe zones" right={<Button label="Add" icon="plus" size="sm" onPress={() => nav.push('cg_placeEdit', {})} />}>
      <SectionTitle title="Destinations" />
      <Card style={{ gap: 0 }}>
        {places.map((pl, i) => (
          <View key={pl.id}>
            {i > 0 && <Divider />}
            <ListRow icon={pl.icon} title={pl.name} subtitle={`${pl.address} · ${pl.approved ? 'approved for navigation' : 'not approved'}`} onPress={() => nav.push('cg_placeEdit', { id: pl.id })} />
          </View>
        ))}
      </Card>
      <SectionTitle title="Safe zones" action="Add zone" onAction={() => nav.push('cg_zoneEdit', {})} />
      {zones.length === 0 ? <Banner tone="warning" icon="shield" title="No safe zones" body="Add a safe zone to be alerted if Ahmed leaves it." /> : null}
      {zones.map((z) => (
        <Card key={z.id} onPress={() => nav.push('cg_zoneEdit', { id: z.id })}>
          <ListRow icon="shield" iconColor={p.accent} iconBg={p.accentSoft} title={z.name} subtitle={`${z.r} m radius · ${z.active ? 'active' : 'paused'}`} />
        </Card>
      ))}
    </Screen>
  );
}

export function CgPlaceEdit({ params }: ScreenProps) {
  const p = usePalette();
  const nav = useNav();
  const overlay = useOverlay();
  const existing = useStore((s) => s.places.find((x) => x.id === params.id));
  const upsert = useStore((s) => s.upsertPlace);
  const del = useStore((s) => s.deletePlace);
  const home = useStore((s) => s.places.find((x) => x.id === 'home')!);
  const [name, setName] = useState(existing?.name ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [desc, setDesc] = useState(existing?.description ?? '');
  const [approved, setApproved] = useState(existing?.approved ?? true);
  const [pt, setPt] = useState<Pt | null>(existing ? { x: existing.x, y: existing.y } : null);
  const [err, setErr] = useState<string | undefined>();
  const route = pt ? computeRoute(home, pt) : null;
  return (
    <Screen title={existing ? 'Edit place' : 'New destination'}>
      <Field label="Name" value={name} onChange={(v) => { setName(v); setErr(undefined); }} placeholder="e.g. Bakery" error={err} />
      <Field label="Address / note" value={address} onChange={setAddress} placeholder="Street name" />
      <Field label="Description Ahmed will hear" value={desc} onChange={setDesc} multiline placeholder="The bakery with the red door…" />
      <Txt size={13} weight="bold" muted>
        Tap the map to set the location
      </Txt>
      <MapView mode="caregiver" onPick={setPt} pickPreview={pt} routePath={route ?? undefined} />
      {pt ? (
        <Txt size={12.5} muted>
          {fmtLatLng(pt)} · {route ? `${fmtDistance(pathLength(route))} from home, ~${walkMinutes(pathLength(route))} min walk` : ''}
        </Txt>
      ) : (
        <Txt size={12.5} color={p.warning}>
          No location chosen yet
        </Txt>
      )}
      <Toggle label="Approved for navigation" sub="Ahmed can ask DHIKRA to guide him here" value={approved} onChange={setApproved} />
      <Button
        label="Save place"
        icon="check"
        onPress={() => {
          if (!name.trim()) return setErr('Please enter a name');
          if (!pt) return overlay.toast('Tap the map to choose a location', 'warning');
          upsert({ id: existing?.id ?? uid('pl'), name: name.trim(), address: address || 'Custom place', description: desc || name, approved, x: pt.x, y: pt.y, icon: existing?.icon ?? 'pin', scene: existing?.scene ?? 'default' });
          overlay.toast('Place saved');
          nav.back();
        }}
      />
      {existing && existing.id !== 'home' && (
        <Button
          label="Delete place"
          kind="ghost"
          icon="trash"
          onPress={() => {
            del(existing.id);
            nav.back();
          }}
        />
      )}
    </Screen>
  );
}

export function CgZoneEdit({ params }: ScreenProps) {
  const nav = useNav();
  const overlay = useOverlay();
  const existing = useStore((s) => s.zones.find((z) => z.id === params.id));
  const places = useStore((s) => s.places);
  const upsert = useStore((s) => s.upsertZone);
  const del = useStore((s) => s.deleteZone);
  const [z, setZ] = useState<SafeZone>(existing ?? { id: uid('zone'), name: 'New safe zone', x: 300, y: 650, r: 250, active: true });
  return (
    <Screen title={existing ? 'Edit safe zone' : 'New safe zone'}>
      <Field label="Zone name" value={z.name} onChange={(v) => setZ({ ...z, name: v })} />
      <Txt size={13} weight="bold" muted>
        Centre — tap the map or pick a place
      </Txt>
      <Row wrap gap={6}>
        {places.map((pl) => (
          <Chip key={pl.id} label={pl.name} active={pl.x === z.x && pl.y === z.y} onPress={() => setZ({ ...z, x: pl.x, y: pl.y })} />
        ))}
      </Row>
      <ZonePreview z={z} onPick={(pt) => setZ({ ...z, ...pt })} />
      <Row between>
        <Txt size={14} weight="semibold">
          Radius
        </Txt>
        <Stepper value={z.r} min={100} max={900} step={50} onChange={(r) => setZ({ ...z, r })} format={(n) => `${n} m`} />
      </Row>
      <Toggle label="Zone active" value={z.active} onChange={(v) => setZ({ ...z, active: v })} />
      <Button
        label="Save zone"
        icon="check"
        onPress={() => {
          upsert(z);
          overlay.toast('Safe zone saved');
          nav.back();
        }}
      />
      {existing && <Button label="Delete zone" kind="ghost" icon="trash" onPress={() => { del(z.id); nav.back(); }} />}
    </Screen>
  );
}

function ZonePreview({ z, onPick }: { z: SafeZone; onPick: (p: Pt) => void }) {
  // Render the real map with a temporary zone override by passing it through a tiny wrapper.
  const zones = useStore((s) => s.zones);
  const others = zones.filter((x) => x.id !== z.id);
  return (
    <View>
      <MapView mode="caregiver" onPick={onPick} pickPreview={{ x: z.x, y: z.y }} showZones={false} />
      <View pointerEvents="none" style={{ position: 'absolute', left: `${((z.x - z.r) / 1000) * 100}%`, top: `${((z.y - z.r) / 800) * 100}%`, width: `${((2 * z.r) / 1000) * 100}%`, height: `${((2 * z.r) / 800) * 100}%`, borderRadius: 9999, borderWidth: 2, borderStyle: 'dashed', borderColor: '#139E98', backgroundColor: 'rgba(19,158,152,0.08)' }} />
      {others.length ? (
        <Txt size={11.5} faint>
          {others.length} other zone(s) hidden in this preview
        </Txt>
      ) : null}
    </View>
  );
}
