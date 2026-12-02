import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export const LOGO_LIME = '#C4F561';

/** 1ZUMDA belgisi: lime "1" va oq "Z". */
export function Logo({ size = 40, plate = true }: { size?: number; plate?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityLabel="1ZUMDA">
      {plate ? (
        <>
          <Defs>
            <LinearGradient id="plate" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#07140C" />
              <Stop offset="1" stopColor="#1F6B3A" />
            </LinearGradient>
          </Defs>
          <Rect width="1024" height="1024" rx="232" fill="url(#plate)" />
        </>
      ) : null}
      <Path
        d="M307 402 L377 342 L377 682"
        stroke={LOGO_LIME}
        strokeWidth="72"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M477 362 L717 362 L477 682 L717 682"
        stroke="#FFFFFF"
        strokeWidth="72"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
