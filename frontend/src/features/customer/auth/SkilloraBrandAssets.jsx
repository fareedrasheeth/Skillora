import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  G,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * SkilloraMark — matches 03-library/147-mark.png & 23-welcome.png top lockup
 */
export function SkilloraBrandLockup({ style }) {
  const { colors, typography, radii, spacing } = useCustomerTheme();

  return (
    <View style={[styles.lockup, { gap: spacing.md }, style]}>
      <View
        style={[
          styles.markBox,
          { backgroundColor: '#6336DA', borderRadius: radii.control },
        ]}
      >
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <Path
            d="M11 3.5L13.1 9.4L19 11.5L13.1 13.6L11 19.5L8.9 13.6L3 11.5L8.9 9.4L11 3.5Z"
            stroke="#FFFFFF"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path
            d="M18.5 4V8M16.5 6H20.5"
            stroke="#FFFFFF"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Circle cx={5.8} cy={18.2} r={1.8} stroke="#FFFFFF" strokeWidth={1.8} />
        </Svg>
      </View>
      <Text
        style={[
          typography.h2,
          {
            color: colors.ink,
            letterSpacing: -0.8,
            includeFontPadding: false,
          },
        ]}
      >
        skillora
      </Text>
    </View>
  );
}

/**
 * SkilloraHouseIllustration — isometric house, palms & sparkles matching 03-library/01-house.png
 */
export function SkilloraHouseIllustration({ size = 250, style }) {
  return (
    <View style={[styles.illustrationWrap, style]}>
      <Svg width={size} height={size * 0.88} viewBox="0 0 320 280" fill="none">
        {/* Sparkles */}
        <Path
          d="M84 26L87.5 34.5L96 38L87.5 41.5L84 50L80.5 41.5L72 38L80.5 34.5L84 26Z"
          fill="#FFD15C"
        />
        <Path
          d="M286 154L289 161L296 164L289 167L286 174L283 167L276 164L283 161L286 154Z"
          fill="#FFD15C"
        />
        <Path
          d="M242 52L244.2 57.8L250 60L244.2 62.2L242 68L239.8 62.2L234 60L239.8 57.8L242 52Z"
          fill="#B6A4EE"
        />
        <Path
          d="M72 214L74.2 219.8L80 222L74.2 224.2L72 230L69.8 224.2L64 222L69.8 219.8L72 214Z"
          fill="#B6A4EE"
        />

        {/* Left Palm Tree */}
        <G>
          <Path
            d="M54 92C56 135 55 176 52 210L60 214C63 178 63 136 60 92H54Z"
            fill="#8D7AC9"
          />
          <Path
            d="M57 94C42 74 22 76 10 89C26 87 42 90 57 96Z"
            fill="#0B7B72"
          />
          <Path
            d="M57 95C36 90 22 98 15 113C30 105 44 102 58 98Z"
            fill="#075E58"
          />
          <Path
            d="M57 94C51 72 45 55 51 42C41 58 44 76 55 95Z"
            fill="#14A89B"
          />
          <Path
            d="M57 94C68 74 82 62 94 61C79 74 68 85 59 96Z"
            fill="#14A89B"
          />
          <Path
            d="M58 95C76 82 93 84 103 95C88 92 73 94 58 98Z"
            fill="#0B6D67"
          />
        </G>

        {/* Right Palm Tree */}
        <G>
          <Path
            d="M270 112C267 148 265 186 263 220L271 217C273 184 275 148 276 112H270Z"
            fill="#8D7AC9"
          />
          <Path
            d="M273 114C262 94 257 78 262 66C252 80 256 97 271 115Z"
            fill="#14A89B"
          />
          <Path
            d="M273 114C285 95 301 94 313 105C298 102 285 106 274 116Z"
            fill="#14A89B"
          />
          <Path
            d="M274 115C291 112 303 121 307 137C295 126 284 121 273 118Z"
            fill="#075E58"
          />
          <Path
            d="M272 115C255 104 239 107 230 118C244 114 258 115 272 118Z"
            fill="#0B6D67"
          />
        </G>

        {/* House Left Cream Wall */}
        <Polygon
          points="84,114 182,154 182,240 84,198"
          fill="#FFFDF5"
        />
        {/* House Right Violet Wall */}
        <Polygon
          points="182,154 250,114 250,200 182,240"
          fill="#B9A6EC"
        />
        {/* Gable Peak Triangle on Right */}
        <Polygon
          points="182,154 218,98 250,114"
          fill="#EAE4FF"
        />
        <Polygon
          points="182,154 218,118 250,114 250,132 182,172"
          fill="#8A70D6"
          opacity={0.55}
        />

        {/* Floor Trim Ledges */}
        <Polygon
          points="81,160 182,202 182,208 81,166"
          fill="#EAE4FF"
        />
        <Polygon
          points="182,202 253,160 253,166 182,208"
          fill="#856CD0"
        />

        {/* Coral Roof */}
        <Polygon
          points="78,108 116,56 218,98 180,152"
          fill="#F46A55"
        />
        <Polygon
          points="78,108 180,152 180,159 78,115"
          fill="#D9533F"
        />
        <Polygon
          points="116,56 218,98 256,114 254,120 217,104 180,159 180,152 218,98"
          fill="#FF8B79"
        />

        {/* Upper Left Windows */}
        <Polygon points="98,128 126,140 126,166 98,154" fill="#DDD7F3" />
        <Polygon points="101,131 112,136 112,159 101,154" fill="#23223A" />
        <Polygon points="114,137 123,141 123,163 114,159" fill="#23223A" />

        <Polygon points="140,146 168,158 168,184 140,172" fill="#DDD7F3" />
        <Polygon points="143,149 154,154 154,177 143,172" fill="#23223A" />
        <Polygon points="156,155 165,159 165,181 156,177" fill="#23223A" />

        {/* Lower Left Window */}
        <Polygon points="98,176 126,188 126,212 98,200" fill="#DDD7F3" />
        <Polygon points="101,179 112,184 112,205 101,200" fill="#23223A" />
        <Polygon points="114,185 123,189 123,209 114,205" fill="#23223A" />

        {/* Front Yellow Door & Step */}
        <Polygon points="140,192 166,203 166,236 140,225" fill="#DDD7F3" />
        <Polygon points="143,195 163,204 163,234 143,225" fill="#FFD35A" />
        <Rect x={158} y={214} width={2.4} height={7} rx={1} fill="#23223A" />
        <Polygon points="134,227 164,240 170,236 140,224" fill="#CFC6EE" />
        <Polygon points="134,227 164,240 164,245 134,232" fill="#9E8FD6" />

        {/* Right Wall Windows */}
        <Polygon points="196,154 216,142 216,166 196,178" fill="#23223A" />
        <Polygon points="226,136 242,126 242,150 226,160" fill="#23223A" />
        <Polygon points="224,184 240,174 240,196 224,206" fill="#23223A" />

        {/* Exterior AC Unit on Right Wall */}
        <Polygon points="193,194 212,183 218,186 199,197" fill="#FFFFFF" />
        <Polygon points="199,197 218,186 218,204 199,215" fill="#F2F0FA" />
        <Polygon points="193,194 199,197 199,215 193,212" fill="#D5CEE8" />
        <Path
          d="M203 201L214 195M203 206L214 200"
          stroke="#8D7AC9"
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  markBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
