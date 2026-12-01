// رسم التصاميم الفاخرة بالتطبيق — نفس شجرة SVG مال الويب (shared/lux.js)
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Path, Circle, Ellipse, Rect, Line, Defs, LinearGradient, RadialGradient, Stop, Pattern } from 'react-native-svg';
import { luxTree } from '../shared/lux';

const MAP = { g: G, path: Path, circle: Circle, ellipse: Ellipse, rect: Rect, line: Line, defs: Defs, linearGradient: LinearGradient, radialGradient: RadialGradient, stop: Stop, pattern: Pattern };
let seq = 0;
const render = (node, i) => {
  const Comp = MAP[node.t];
  if (!Comp) return null;
  return <Comp key={i} {...node.a}>{node.c.map(render)}</Comp>;
};

function LuxArt({ design, w, h }) {
  const uid = (seq = (seq + 1) % 1e6);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={w} height={h}>{luxTree(design.lux, w, h, `n${uid}`).map(render)}</Svg>
    </View>
  );
}
export default memo(LuxArt, (a, b) => a.design.id === b.design.id && a.w === b.w && a.h === b.h);
