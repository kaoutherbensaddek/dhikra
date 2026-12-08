import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/** Flat illustrations used as placeholder "photos" for places and memories (no real photos). */
export function Scene({ kind, style, height = 140 }: { kind: string; style?: StyleProp<ViewStyle>; height?: number }) {
  return (
    <View style={[{ height, borderRadius: 16, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
        {render(kind)}
      </Svg>
    </View>
  );
}

const sky = (c = '#CFE8F0') => <Rect x={0} y={0} width={320} height={200} fill={c} />;
const ground = (c = '#BFDDB8', y = 150) => <Rect x={0} y={y} width={320} height={200 - y} fill={c} />;
const sun = (x = 262, y = 44, c = '#F6D27A') => <Circle cx={x} cy={y} r={18} fill={c} />;
const tree = (x: number, y: number, s = 1) => (
  <G key={`t${x}`}>
    <Rect x={x - 3 * s} y={y} width={6 * s} height={24 * s} fill="#8A6A4A" />
    <Circle cx={x} cy={y - 4 * s} r={18 * s} fill="#6FAE7A" />
    <Circle cx={x - 10 * s} cy={y + 4 * s} r={12 * s} fill="#5E9F6B" />
  </G>
);

function render(kind: string) {
  switch (kind) {
    case 'home':
      return (
        <G>
          {sky()}
          {sun()}
          {ground()}
          <Rect x={90} y={80} width={140} height={80} fill="#F4EBDD" />
          <Path d="M80 84 L160 36 L240 84 Z" fill="#C6735A" />
          <Rect x={146} y={112} width={30} height={48} rx={3} fill="#2F6FA0" />
          <Rect x={104} y={100} width={30} height={26} fill="#A8D3E6" />
          <Rect x={190} y={100} width={30} height={26} fill="#A8D3E6" />
          {tree(262, 120, 1.1)}
          <Circle cx={252} cy={112} r={3} fill="#F2D24B" />
          <Circle cx={270} cy={122} r={3} fill="#F2D24B" />
        </G>
      );
    case 'park':
      return (
        <G>
          {sky()}
          {sun(60, 40)}
          {ground('#AED7A4', 120)}
          {tree(50, 100, 1.2)}
          {tree(270, 96, 1.3)}
          <Ellipse cx={160} cy={150} rx={56} ry={14} fill="#8FC3DD" />
          <Rect x={152} y={112} width={16} height={38} fill="#D9E3E6" />
          <Ellipse cx={160} cy={112} rx={22} ry={6} fill="#C3D0D4" />
          <Path d="M160 104 C150 90 150 84 160 78 C170 84 170 90 160 104" fill="#A9D7EA" />
          <Rect x={210} y={150} width={44} height={6} rx={2} fill="#4E8F5C" />
          <Rect x={214} y={156} width={4} height={12} fill="#4E8F5C" />
          <Rect x={246} y={156} width={4} height={12} fill="#4E8F5C" />
        </G>
      );
    case 'mosque':
      return (
        <G>
          {sky('#DCECF3')}
          {ground('#E4DCCB')}
          <Rect x={90} y={96} width={150} height={64} fill="#F7F4EE" />
          <Path d="M120 98 C120 64 210 64 210 98 Z" fill="#E9E2D3" />
          <Rect x={250} y={46} width={20} height={114} fill="#F7F4EE" />
          <Path d="M246 50 L260 26 L274 50 Z" fill="#139E98" />
          <Rect x={150} y={120} width={30} height={40} rx={15} fill="#139E98" />
          <Rect x={104} y={112} width={18} height={24} rx={9} fill="#A8D3E6" />
          <Rect x={208} y={112} width={18} height={24} rx={9} fill="#A8D3E6" />
        </G>
      );
    case 'grocery':
      return (
        <G>
          {sky()}
          {ground('#D9D4C7')}
          <Rect x={70} y={70} width={180} height={90} fill="#F4EBDD" />
          <Path d="M60 70 L260 70 L250 96 L70 96 Z" fill="#3E9A62" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Rect key={i} x={72 + i * 30} y={70} width={14} height={26} fill="#F4F1E7" opacity={0.6} />
          ))}
          <Rect x={86} y={110} width={70} height={40} fill="#A8D3E6" />
          <Rect x={176} y={108} width={34} height={52} fill="#7C5A3E" />
          <Circle cx={100} cy={140} r={7} fill="#F29A4A" />
          <Circle cx={116} cy={141} r={7} fill="#E8574A" />
          <Circle cx={132} cy={140} r={7} fill="#F2C94C" />
        </G>
      );
    case 'clinic':
      return (
        <G>
          {sky()}
          {ground('#D8DEE0')}
          <Rect x={80} y={60} width={160} height={100} fill="#FFFFFF" />
          <Rect x={80} y={60} width={160} height={14} fill="#2F7FB5" />
          <Rect x={148} y={86} width={24} height={8} fill="#E35D52" />
          <Rect x={156} y={78} width={8} height={24} fill="#E35D52" />
          <Rect x={146} y={118} width={30} height={42} fill="#A8D3E6" />
          <Rect x={96} y={110} width={30} height={22} fill="#CFE6F1" />
          <Rect x={194} y={110} width={30} height={22} fill="#CFE6F1" />
        </G>
      );
    case 'house2':
      return (
        <G>
          {sky('#E6EEF6')}
          {ground()}
          <Rect x={100} y={74} width={130} height={86} fill="#FFFFFF" />
          <Rect x={92} y={66} width={146} height={12} fill="#D8CFC0" />
          <Rect x={150} y={112} width={30} height={48} fill="#8C6A4A" />
          <Rect x={112} y={92} width={26} height={22} fill="#A8D3E6" />
          <Rect x={192} y={92} width={26} height={22} fill="#A8D3E6" />
          <Path d="M40 160 L40 130 M52 160 L52 130 M64 160 L64 130 M76 160 L76 130 M34 136 L82 136" stroke="#FFFFFF" strokeWidth={4} />
          {tree(270, 118)}
        </G>
      );
    case 'wedding':
      return (
        <G>
          {sky('#F6E7EA')}
          {ground('#CFE3C4')}
          <Path d="M60 160 L60 70 C60 40 260 40 260 70 L260 160" stroke="#E7B8C2" strokeWidth={8} fill="none" />
          {[70, 110, 150, 190, 230].map((x) => (
            <Circle key={x} cx={x} cy={56 + Math.abs(160 - x) * 0.05} r={7} fill="#F2A9B8" />
          ))}
          <Circle cx={140} cy={98} r={14} fill="#D4A37F" />
          <Path d="M118 160 L126 112 L154 112 L162 160 Z" fill="#FFFFFF" />
          <Path d="M126 92 C126 76 154 76 154 92 L156 116 L124 116 Z" fill="#FFFFFF" opacity={0.9} />
          <Circle cx={184} cy={98} r={13} fill="#C99368" />
          <Rect x={170} y={112} width={28} height={48} rx={6} fill="#2F4A63" />
        </G>
      );
    case 'sea':
      return (
        <G>
          {sky('#D8ECF5')}
          {sun(70, 50, '#F7C873')}
          <Rect x={0} y={110} width={320} height={90} fill="#6FB2D2" />
          <Path d="M0 120 Q40 112 80 120 T160 120 T240 120 T320 120" stroke="#A9D6EA" strokeWidth={3} fill="none" />
          <Path d="M190 104 L250 104 L240 118 L200 118 Z" fill="#C6735A" />
          <Path d="M218 104 L218 70 L240 100 Z" fill="#FFFFFF" />
          <Rect x={20} y={78} width={60} height={40} fill="#FFFFFF" />
          <Rect x={42} y={98} width={14} height={20} fill="#2F6FA0" />
        </G>
      );
    case 'beach':
      return (
        <G>
          {sky('#D6EEF7')}
          {sun(260, 40, '#F7C873')}
          <Rect x={0} y={92} width={320} height={60} fill="#5FA9CC" />
          <Rect x={0} y={150} width={320} height={50} fill="#EBD7A8" />
          <Path d="M0 150 Q80 140 160 150 T320 150" fill="#EBD7A8" />
          <Circle cx={130} cy={118} r={9} fill="#C99368" />
          <Circle cx={160} cy={124} r={6} fill="#C99368" />
          <Path d="M60 150 L70 100" stroke="#8A6A4A" strokeWidth={3} />
          <Path d="M40 104 C50 84 90 84 100 104 Z" fill="#E8574A" />
        </G>
      );
    case 'train':
      return (
        <G>
          {sky('#EEE7DC')}
          <Rect x={0} y={150} width={320} height={50} fill="#C9BBA4" />
          <Rect x={0} y={152} width={320} height={4} fill="#7B6A55" />
          <Rect x={60} y={96} width={150} height={50} rx={8} fill="#2F6FA0" />
          <Rect x={210} y={110} width={50} height={36} rx={6} fill="#24587F" />
          <Rect x={76} y={106} width={26} height={18} fill="#CFE6F1" />
          <Rect x={112} y={106} width={26} height={18} fill="#CFE6F1" />
          <Rect x={148} y={106} width={26} height={18} fill="#CFE6F1" />
          <Rect x={90} y={80} width={14} height={16} fill="#24587F" />
          <Circle cx={96} cy={66} r={8} fill="#FFFFFF" opacity={0.8} />
          {[86, 130, 174, 236].map((x) => (
            <Circle key={x} cx={x} cy={148} r={9} fill="#2E3B41" />
          ))}
        </G>
      );
    case 'dinner':
      return (
        <G>
          <Rect x={0} y={0} width={320} height={200} fill="#F4E9DA" />
          <Rect x={20} y={30} width={80} height={60} fill="#CFE6F1" />
          <Ellipse cx={160} cy={150} rx={130} ry={34} fill="#C6735A" />
          <Ellipse cx={160} cy={144} rx={124} ry={28} fill="#F7F1E6" />
          <Ellipse cx={160} cy={140} rx={30} ry={10} fill="#E9B44C" />
          <Circle cx={90} cy={140} r={12} fill="#FFFFFF" stroke="#D8CFC0" />
          <Circle cx={230} cy={140} r={12} fill="#FFFFFF" stroke="#D8CFC0" />
          {[70, 120, 200, 250].map((x, i) => (
            <G key={x}>
              <Circle cx={x} cy={84} r={12} fill={['#D4A37F', '#C99368', '#E0B48F', '#BF8B66'][i]} />
              <Rect x={x - 14} y={96} width={28} height={24} rx={8} fill={['#139E98', '#2F5D8A', '#E7A94B', '#7A5A9E'][i]} />
            </G>
          ))}
        </G>
      );
    case 'Living room':
    case 'room-living':
      return (
        <G>
          <Rect x={0} y={0} width={320} height={200} fill="#EFE6D8" />
          <Rect x={0} y={140} width={320} height={60} fill="#C9AE8E" />
          <Rect x={30} y={30} width={70} height={50} fill="#CFE6F1" />
          <Rect x={150} y={88} width={140} height={50} rx={10} fill="#4E8FB5" />
          <Rect x={140} y={110} width={160} height={36} rx={10} fill="#3F7699" />
          <Rect x={60} y={124} width={80} height={10} rx={3} fill="#8C6A4A" />
          <Rect x={66} y={134} width={6} height={22} fill="#8C6A4A" />
          <Rect x={128} y={134} width={6} height={22} fill="#8C6A4A" />
        </G>
      );
    case 'Kitchen':
      return (
        <G>
          <Rect x={0} y={0} width={320} height={200} fill="#EEF2EC" />
          <Rect x={0} y={120} width={320} height={80} fill="#D8CFC0" />
          <Rect x={0} y={112} width={320} height={12} fill="#B9AE9C" />
          <Rect x={30} y={30} width={110} height={40} fill="#FFFFFF" stroke="#D8DEE0" />
          <Rect x={200} y={20} width={90} height={60} fill="#CFE6F1" />
          <Rect x={160} y={86} width={30} height={26} rx={6} fill="#C6735A" />
        </G>
      );
    case 'Bedroom':
      return (
        <G>
          <Rect x={0} y={0} width={320} height={200} fill="#E8EAF3" />
          <Rect x={0} y={150} width={320} height={50} fill="#BBA88E" />
          <Rect x={70} y={100} width={180} height={56} rx={8} fill="#FFFFFF" />
          <Rect x={70} y={70} width={20} height={86} fill="#8C6A4A" />
          <Rect x={86} y={110} width={160} height={46} rx={8} fill="#7A9CC9" />
          <Rect x={262} y={118} width={36} height={38} fill="#8C6A4A" />
        </G>
      );
    default:
      return (
        <G>
          <Rect x={0} y={0} width={320} height={200} fill="#E8EEF0" />
          <Rect x={0} y={150} width={320} height={50} fill="#D2C6B4" />
          <Rect x={120} y={30} width={80} height={120} fill="#B48A60" />
          <Circle cx={190} cy={92} r={4} fill="#E9C46A" />
        </G>
      );
  }
}
