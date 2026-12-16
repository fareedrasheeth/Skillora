import {
  AirVent,
  Droplets,
  Hammer,
  PaintRoller,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react-native';

const CATEGORY_ICON_MAP = {
  AirVent,
  Droplets,
  Zap,
  PaintRoller,
  Hammer,
  Sparkles,
  Wrench,
};

export function getCategoryIcon(iconName) {
  return CATEGORY_ICON_MAP[iconName] || Wrench;
}
