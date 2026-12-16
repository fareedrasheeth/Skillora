import React from 'react';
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

export function CategoryIcon({ name, size = 20, color, strokeWidth = 1.85 }) {
  const Icon = CATEGORY_ICON_MAP[name] || Wrench;
  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}
