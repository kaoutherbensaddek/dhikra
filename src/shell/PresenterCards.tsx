import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import { LogoMark } from '@/components/Logo';
import { Row, Txt } from '@/components/ui';

export type CardKind = 'title' | 'ecosystem' | 'honesty' | 'end';

const BG = '#0C2830';
const TEAL = '#7FE0D6';

export function PresenterCard({ kind }: { kind: CardKind }) {
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, backgroundColor: BG, alignItems: 'center', justifyContent: 'center' }}>
      {kind === 'title' && <TitleCard />}
      {kind === 'end' && <TitleCard end />}
      {kind === 'ecosystem' && <Ecosystem />}
      {kind === 'honesty' && <Honesty />}
    </View>
  );
}

function TitleCard({ end }: { end?: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 26 }}>
      <LogoMark size={end ? 150 : 170} inverted />
      <Txt size={118} weight="extrabold" color="#FFFFFF" scale={false} style={{ letterSpacing: 18 }}>
        DHIKRA
      </Txt>
      <Txt size={44} weight="semibold" color={TEAL} scale={false}>
        Remember more. Live independently.
      </Txt>
      <Txt size={26} color="#B9D4D9" scale={false} center style={{ maxWidth: 1200, marginTop: 10 }}>
        {end ? 'Smart glasses · smart earpiece · smart bracelet · one private phone hub' : 'An AI-assisted wearable ecosystem that helps people living with dementia stay independent and safe'}
      </Txt>
      <View style={{ marginTop: 26, borderWidth: 1.5, borderColor: '#3F6670', borderRadius: 999, paddingHorizontal: 22, paddingVertical: 10 }}>
        <Txt size={20} weight="semibold" color="#B9D4D9" scale={false}>
          {end ? 'Proof of concept · simulated AI & hardware · fictional demo data' : 'Interactive proof-of-concept · recorded from the running app'}
        </Txt>
      </View>
    </View>
  );
}

function Node({ x, y, icon, title, sub, big }: { x: number; y: number; icon: string; title: string; sub: string; big?: boolean }) {
  const s = big ? 200 : 150;
  return (
    <View style={{ position: 'absolute', left: x - 170, top: y - s / 2, width: 340, alignItems: 'center', gap: 12 }}>
      <View style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: big ? '#139E98' : '#163C45', borderWidth: 3, borderColor: TEAL, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={s * 0.42} color="#FFFFFF" stroke={1.8} />
      </View>
      <Txt size={30} weight="extrabold" color="#FFFFFF" center scale={false}>
        {title}
      </Txt>
      <Txt size={20} color="#B9D4D9" center scale={false}>
        {sub}
      </Txt>
    </View>
  );
}

function Ecosystem() {
  const hub = { x: 960, y: 560 };
  const nodes = [
    { x: 420, y: 330, icon: 'glasses', title: 'Smart glasses', sub: 'The eyes · camera for faces, objects & visual cues' },
    { x: 1500, y: 330, icon: 'ear', title: 'Smart earpiece', sub: 'The ears · spoken names, reminders & directions' },
    { x: 960, y: 900, icon: 'watch', title: 'Smart bracelet', sub: 'GPS · heart rate · blood pressure · SOS button' },
  ];
  return (
    <View style={{ width: 1920, height: 1080 }}>
      <Txt size={52} weight="extrabold" color="#FFFFFF" center scale={false} style={{ marginTop: 64 }}>
        One ecosystem, one private hub
      </Txt>
      <Txt size={24} color="#B9D4D9" center scale={false}>
        Wearables capture and deliver · the smartphone processes and stores everything locally
      </Txt>
      <Svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {nodes.map((n) => (
          <Path key={n.title} d={`M${hub.x} ${hub.y} L${n.x} ${n.y}`} stroke="#3F6670" strokeWidth={4} strokeDasharray="14 12" />
        ))}
        <Circle cx={hub.x} cy={hub.y} r={170} stroke="#1F4A54" strokeWidth={2} fill="none" />
      </Svg>
      {nodes.map((n) => (
        <Node key={n.title} {...n} />
      ))}
      <Node x={hub.x} y={hub.y} icon="phone" title="DHIKRA app" sub="Patient mode · Caregiver mode" big />
      <View style={{ position: 'absolute', left: 60, bottom: 50, backgroundColor: '#163C45', borderRadius: 16, paddingHorizontal: 20, paddingVertical: 12 }}>
        <Txt size={19} color="#D7C9FF" weight="semibold" scale={false}>
          Hardware is proposed · in this prototype every wearable is simulated in software
        </Txt>
      </View>
    </View>
  );
}

function Honesty() {
  const real = [
    'Full Patient & Caregiver app — every screen, form and button works',
    'Shared live state between both modes; saved locally on the device',
    'Shortest-path routing & turn-by-turn steps on the neighbourhood map',
    'Reminders engine, confirmations, snooze, unconfirmed-dose alerts',
    'Geofence, off-route, threshold, device & SOS alert logic',
    'Supervisor roles & permissions, emergency QR, privacy controls',
    'Text-to-speech output and English / French / Arabic interface',
  ];
  const sim = [
    'Face & object recognition (scripted results, simulated confidence)',
    'Speech understanding (keyword intents, no AI model)',
    'Glasses camera, earpiece audio & bracelet hardware',
    'GPS positions and walking movement',
    'Heart-rate & blood-pressure readings (no clinical validity)',
    'Calls, NFC writing and caregiver pairing (local only)',
    'Encrypted storage & encrypted sharing — proposed for production',
  ];
  return (
    <View style={{ width: 1920, height: 1080, padding: 90, gap: 34 }}>
      <Txt size={52} weight="extrabold" color="#FFFFFF" scale={false}>
        What is real, and what is simulated
      </Txt>
      <Row gap={40} align="flex-start">
        {[
          { title: 'Implemented & working', items: real, color: '#4CC38A', icon: 'checkCircle' },
          { title: 'Simulated or proposed', items: sim, color: '#C9B8FF', icon: 'flask' },
        ].map((col) => (
          <View key={col.title} style={{ flex: 1, backgroundColor: '#123640', borderRadius: 28, padding: 36, gap: 22 }}>
            <Row gap={12}>
              <Icon name={col.icon} size={34} color={col.color} />
              <Txt size={34} weight="extrabold" color={col.color} scale={false}>
                {col.title}
              </Txt>
            </Row>
            {col.items.map((it) => (
              <Row key={it} gap={14} align="flex-start">
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: col.color, marginTop: 12 }} />
                <Txt size={25} color="#E6F0F2" scale={false} style={{ flex: 1 }}>
                  {it}
                </Txt>
              </Row>
            ))}
          </View>
        ))}
      </Row>
      <Txt size={21} color="#B9D4D9" scale={false}>
        All people, numbers, places and health data are fictional. DHIKRA shows trends and caregiver-set limits — it never diagnoses or recommends treatment.
      </Txt>
    </View>
  );
}
