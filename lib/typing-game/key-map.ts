import type { KeyCode, KeyPosition, FingerId, ZoneId, KeyHeatmap, FingerEfficiency } from './types';

const FINGER_MAP: Record<KeyCode, FingerId> = {
  'Escape': 'L5', 'F1': 'L5', 'F2': 'L4', 'F3': 'L3', 'F4': 'L2', 'F5': 'L1', 'F6': 'R1', 'F7': 'R1', 'F8': 'R2', 'F9': 'R3', 'F10': 'R4', 'F11': 'R5', 'F12': 'R5',
  'Backquote': 'L5', 'Digit1': 'L5', 'Digit2': 'L4', 'Digit3': 'L3', 'Digit4': 'L2', 'Digit5': 'L1', 'Digit6': 'R1', 'Digit7': 'R1', 'Digit8': 'R2', 'Digit9': 'R3', 'Digit0': 'R4', 'Minus': 'R5', 'Equal': 'R5', 'Backspace': 'R5',
  'Tab': 'L5', 'KeyQ': 'L5', 'KeyW': 'L4', 'KeyE': 'L3', 'KeyR': 'L2', 'KeyT': 'L1', 'KeyY': 'R1', 'KeyU': 'R1', 'KeyI': 'R2', 'KeyO': 'R3', 'KeyP': 'R4', 'BracketLeft': 'R5', 'BracketRight': 'R5', 'Backslash': 'R5',
  'CapsLock': 'L5', 'KeyA': 'L5', 'KeyS': 'L4', 'KeyD': 'L3', 'KeyF': 'L2', 'KeyG': 'L1', 'KeyH': 'R1', 'KeyJ': 'R1', 'KeyK': 'R2', 'KeyL': 'R3', 'Semicolon': 'R4', 'Quote': 'R5', 'Enter': 'R5',
  'ShiftLeft': 'L5', 'KeyZ': 'L5', 'KeyX': 'L4', 'KeyC': 'L3', 'KeyV': 'L2', 'KeyB': 'L1', 'KeyN': 'R1', 'KeyM': 'R1', 'Comma': 'R2', 'Period': 'R3', 'Slash': 'R4', 'ShiftRight': 'R5',
  'ControlLeft': 'L5', 'MetaLeft': 'L4', 'AltLeft': 'L3', 'Space': 'L1', 'AltRight': 'R2', 'MetaRight': 'R3', 'ContextMenu': 'R4', 'ControlRight': 'R5',
  'ArrowUp': 'R2', 'ArrowDown': 'R3', 'ArrowLeft': 'R4', 'ArrowRight': 'R5',
  'Insert': 'R5', 'Home': 'R5', 'PageUp': 'R5', 'Delete': 'R5', 'End': 'R5', 'PageDown': 'R5',
  'NumLock': 'R5', 'NumpadDivide': 'R5', 'NumpadMultiply': 'R5', 'NumpadSubtract': 'R5',
  'Numpad7': 'R5', 'Numpad8': 'R4', 'Numpad9': 'R5', 'Numpad4': 'R4', 'Numpad5': 'R3', 'Numpad6': 'R5',
  'Numpad1': 'R4', 'Numpad2': 'R3', 'Numpad3': 'R5', 'Numpad0': 'R2', 'NumpadDecimal': 'R3', 'NumpadAdd': 'R5', 'NumpadEnter': 'R5',
};

export const KEY_LAYOUT: KeyPosition[] = [
  { code: 'Escape', display: 'Esc', x: 15, y: 20, width: 1.2, height: 1, finger: 'L5', zone: 1, isModifier: false, isFringe: true },
  { code: 'F1', display: 'F1', x: 75, y: 20, width: 1, height: 1, finger: 'L5', zone: 1, isModifier: false, isFringe: true },
  { code: 'F2', display: 'F2', x: 125, y: 20, width: 1, height: 1, finger: 'L4', zone: 1, isModifier: false, isFringe: true },
  { code: 'F3', display: 'F3', x: 175, y: 20, width: 1, height: 1, finger: 'L3', zone: 1, isModifier: false, isFringe: true },
  { code: 'F4', display: 'F4', x: 225, y: 20, width: 1, height: 1, finger: 'L2', zone: 1, isModifier: false, isFringe: true },
  { code: 'F5', display: 'F5', x: 275, y: 20, width: 1, height: 1, finger: 'L1', zone: 1, isModifier: false, isFringe: true },
  { code: 'F6', display: 'F6', x: 335, y: 20, width: 1, height: 1, finger: 'R1', zone: 1, isModifier: false, isFringe: true },
  { code: 'F7', display: 'F7', x: 385, y: 20, width: 1, height: 1, finger: 'R1', zone: 1, isModifier: false, isFringe: true },
  { code: 'F8', display: 'F8', x: 445, y: 20, width: 1, height: 1, finger: 'R2', zone: 1, isModifier: false, isFringe: true },
  { code: 'F9', display: 'F9', x: 505, y: 20, width: 1, height: 1, finger: 'R3', zone: 1, isModifier: false, isFringe: true },
  { code: 'F10', display: 'F10', x: 555, y: 20, width: 1, height: 1, finger: 'R4', zone: 1, isModifier: false, isFringe: true },
  { code: 'F11', display: 'F11', x: 615, y: 20, width: 1, height: 1, finger: 'R5', zone: 1, isModifier: false, isFringe: true },
  { code: 'F12', display: 'F12', x: 665, y: 20, width: 1, height: 1, finger: 'R5', zone: 1, isModifier: false, isFringe: true },
  { code: 'Backquote', display: '`~', x: 15, y: 70, width: 1.2, height: 1, finger: 'L5', zone: 3, isModifier: false, isFringe: true },
  { code: 'Digit1', display: '1!', x: 75, y: 70, width: 1, height: 1, finger: 'L5', zone: 2, isModifier: false, isFringe: false },
  { code: 'Digit2', display: '2@', x: 125, y: 70, width: 1, height: 1, finger: 'L4', zone: 2, isModifier: false, isFringe: false },
  { code: 'Digit3', display: '3#', x: 175, y: 70, width: 1, height: 1, finger: 'L3', zone: 2, isModifier: false, isFringe: false },
  { code: 'Digit4', display: '4$', x: 225, y: 70, width: 1, height: 1, finger: 'L2', zone: 2, isModifier: false, isFringe: false },
  { code: 'Digit5', display: '5%', x: 275, y: 70, width: 1, height: 1, finger: 'L1', zone: 2, isModifier: false, isFringe: false },
  { code: 'Digit6', display: '6^', x: 325, y: 70, width: 1, height: 1, finger: 'R1', zone: 2, isModifier: false, isFringe: false },
  { code: 'Digit7', display: '7&', x: 375, y: 70, width: 1, height: 1, finger: 'R1', zone: 2, isModifier: false, isFringe: false },
  { code: 'Digit8', display: '8*', x: 425, y: 70, width: 1, height: 1, finger: 'R2', zone: 2, isModifier: false, isFringe: false },
  { code: 'Digit9', display: '9(', x: 475, y: 70, width: 1, height: 1, finger: 'R3', zone: 2, isModifier: false, isFringe: false },
  { code: 'Digit0', display: '0)', x: 525, y: 70, width: 1, height: 1, finger: 'R4', zone: 2, isModifier: false, isFringe: false },
  { code: 'Minus', display: '-_', x: 575, y: 70, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'Equal', display: '=+', x: 625, y: 70, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'Backspace', display: '⌫', x: 685, y: 70, width: 1.8, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'Tab', display: 'Tab', x: 15, y: 120, width: 1.5, height: 1, finger: 'L5', zone: 3, isModifier: true, isFringe: true },
  { code: 'KeyQ', display: 'Q', x: 95, y: 120, width: 1, height: 1, finger: 'L5', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyW', display: 'W', x: 145, y: 120, width: 1, height: 1, finger: 'L4', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyE', display: 'E', x: 195, y: 120, width: 1, height: 1, finger: 'L3', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyR', display: 'R', x: 245, y: 120, width: 1, height: 1, finger: 'L2', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyT', display: 'T', x: 295, y: 120, width: 1, height: 1, finger: 'L1', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyY', display: 'Y', x: 345, y: 120, width: 1, height: 1, finger: 'R1', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyU', display: 'U', x: 395, y: 120, width: 1, height: 1, finger: 'R1', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyI', display: 'I', x: 445, y: 120, width: 1, height: 1, finger: 'R2', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyO', display: 'O', x: 495, y: 120, width: 1, height: 1, finger: 'R3', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyP', display: 'P', x: 545, y: 120, width: 1, height: 1, finger: 'R4', zone: 2, isModifier: false, isFringe: false },
  { code: 'BracketLeft', display: '[{', x: 595, y: 120, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'BracketRight', display: ']}', x: 645, y: 120, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'Backslash', display: '\\|', x: 695, y: 120, width: 1.3, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'CapsLock', display: '⇪', x: 15, y: 170, width: 1.8, height: 1, finger: 'L5', zone: 3, isModifier: true, isFringe: true },
  { code: 'KeyA', display: 'A', x: 105, y: 170, width: 1, height: 1, finger: 'L5', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyS', display: 'S', x: 155, y: 170, width: 1, height: 1, finger: 'L4', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyD', display: 'D', x: 205, y: 170, width: 1, height: 1, finger: 'L3', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyF', display: 'F', x: 255, y: 170, width: 1, height: 1, finger: 'L2', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyG', display: 'G', x: 305, y: 170, width: 1, height: 1, finger: 'L1', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyH', display: 'H', x: 355, y: 170, width: 1, height: 1, finger: 'R1', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyJ', display: 'J', x: 405, y: 170, width: 1, height: 1, finger: 'R1', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyK', display: 'K', x: 455, y: 170, width: 1, height: 1, finger: 'R2', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyL', display: 'L', x: 505, y: 170, width: 1, height: 1, finger: 'R3', zone: 2, isModifier: false, isFringe: false },
  { code: 'Semicolon', display: ';:', x: 555, y: 170, width: 1, height: 1, finger: 'R4', zone: 3, isModifier: false, isFringe: true },
  { code: 'Quote', display: '\'"', x: 605, y: 170, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'Enter', display: '↵', x: 655, y: 170, width: 2.2, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'ShiftLeft', display: '⇧', x: 15, y: 220, width: 2.2, height: 1, finger: 'L5', zone: 3, isModifier: true, isFringe: true },
  { code: 'KeyZ', display: 'Z', x: 105, y: 220, width: 1, height: 1, finger: 'L5', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyX', display: 'X', x: 155, y: 220, width: 1, height: 1, finger: 'L4', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyC', display: 'C', x: 205, y: 220, width: 1, height: 1, finger: 'L3', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyV', display: 'V', x: 255, y: 220, width: 1, height: 1, finger: 'L2', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyB', display: 'B', x: 305, y: 220, width: 1, height: 1, finger: 'L1', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyN', display: 'N', x: 355, y: 220, width: 1, height: 1, finger: 'R1', zone: 2, isModifier: false, isFringe: false },
  { code: 'KeyM', display: 'M', x: 405, y: 220, width: 1, height: 1, finger: 'R1', zone: 2, isModifier: false, isFringe: false },
  { code: 'Comma', display: ',<', x: 455, y: 220, width: 1, height: 1, finger: 'R2', zone: 5, isModifier: false, isFringe: false },
  { code: 'Period', display: '.>', x: 505, y: 220, width: 1, height: 1, finger: 'R3', zone: 5, isModifier: false, isFringe: false },
  { code: 'Slash', display: '/?', x: 555, y: 220, width: 1, height: 1, finger: 'R4', zone: 5, isModifier: false, isFringe: false },
  { code: 'ShiftRight', display: '⇧', x: 605, y: 220, width: 2.7, height: 1, finger: 'R5', zone: 3, isModifier: true, isFringe: true },
  { code: 'ControlLeft', display: 'Ctrl', x: 15, y: 270, width: 1.3, height: 1, finger: 'L5', zone: 3, isModifier: true, isFringe: true },
  { code: 'MetaLeft', display: '⌘', x: 85, y: 270, width: 1.3, height: 1, finger: 'L4', zone: 3, isModifier: true, isFringe: true },
  { code: 'AltLeft', display: 'Alt', x: 155, y: 270, width: 1.3, height: 1, finger: 'L3', zone: 3, isModifier: true, isFringe: true },
  { code: 'Space', display: 'Space', x: 240, y: 270, width: 6.5, height: 1, finger: 'L1', zone: 2, isModifier: false, isFringe: false },
  { code: 'AltRight', display: 'Alt', x: 620, y: 270, width: 1.3, height: 1, finger: 'R2', zone: 3, isModifier: true, isFringe: true },
  { code: 'MetaRight', display: '⌘', x: 690, y: 270, width: 1.3, height: 1, finger: 'R3', zone: 3, isModifier: true, isFringe: true },
  { code: 'ContextMenu', display: '☰', x: 760, y: 270, width: 1.3, height: 1, finger: 'R4', zone: 3, isModifier: true, isFringe: true },
  { code: 'ControlRight', display: 'Ctrl', x: 830, y: 270, width: 1.3, height: 1, finger: 'R5', zone: 3, isModifier: true, isFringe: true },
  { code: 'ArrowUp', display: '↑', x: 830, y: 120, width: 1, height: 1, finger: 'R2', zone: 4, isModifier: false, isFringe: true },
  { code: 'ArrowDown', display: '↓', x: 830, y: 170, width: 1, height: 1, finger: 'R3', zone: 4, isModifier: false, isFringe: true },
  { code: 'ArrowLeft', display: '←', x: 780, y: 170, width: 1, height: 1, finger: 'R4', zone: 4, isModifier: false, isFringe: true },
  { code: 'ArrowRight', display: '→', x: 880, y: 170, width: 1, height: 1, finger: 'R5', zone: 4, isModifier: false, isFringe: true },
  { code: 'Insert', display: 'Ins', x: 780, y: 70, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'Home', display: 'Home', x: 830, y: 70, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'PageUp', display: 'PgUp', x: 880, y: 70, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'Delete', display: 'Del', x: 780, y: 20, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'End', display: 'End', x: 830, y: 20, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'PageDown', display: 'PgDn', x: 880, y: 20, width: 1, height: 1, finger: 'R5', zone: 3, isModifier: false, isFringe: true },
  { code: 'NumLock', display: 'Num⇩', x: 950, y: 70, width: 1, height: 1, finger: 'R5', zone: 4, isModifier: false, isFringe: true },
  { code: 'NumpadDivide', display: '/', x: 1000, y: 70, width: 1, height: 1, finger: 'R5', zone: 4, isModifier: false, isFringe: true },
  { code: 'NumpadMultiply', display: '*', x: 1050, y: 70, width: 1, height: 1, finger: 'R5', zone: 4, isModifier: false, isFringe: true },
  { code: 'NumpadSubtract', display: '-', x: 1100, y: 70, width: 1, height: 1, finger: 'R5', zone: 4, isModifier: false, isFringe: true },
  { code: 'Numpad7', display: '7', x: 950, y: 120, width: 1, height: 1, finger: 'R5', zone: 4, isModifier: false, isFringe: false },
  { code: 'Numpad8', display: '8', x: 1000, y: 120, width: 1, height: 1, finger: 'R4', zone: 4, isModifier: false, isFringe: false },
  { code: 'Numpad9', display: '9', x: 1050, y: 120, width: 1, height: 1, finger: 'R5', zone: 4, isModifier: false, isFringe: false },
  { code: 'NumpadAdd', display: '+', x: 1100, y: 120, width: 1, height: 2.1, finger: 'R5', zone: 4, isModifier: false, isFringe: true },
  { code: 'Numpad4', display: '4', x: 950, y: 170, width: 1, height: 1, finger: 'R4', zone: 4, isModifier: false, isFringe: false },
  { code: 'Numpad5', display: '5', x: 1000, y: 170, width: 1, height: 1, finger: 'R3', zone: 4, isModifier: false, isFringe: false },
  { code: 'Numpad6', display: '6', x: 1050, y: 170, width: 1, height: 1, finger: 'R5', zone: 4, isModifier: false, isFringe: false },
  { code: 'Numpad1', display: '1', x: 950, y: 220, width: 1, height: 1, finger: 'R4', zone: 4, isModifier: false, isFringe: false },
  { code: 'Numpad2', display: '2', x: 1000, y: 220, width: 1, height: 1, finger: 'R3', zone: 4, isModifier: false, isFringe: false },
  { code: 'Numpad3', display: '3', x: 1050, y: 220, width: 1, height: 1, finger: 'R5', zone: 4, isModifier: false, isFringe: false },
  { code: 'NumpadEnter', display: '↵', x: 1100, y: 195, width: 1, height: 2.6, finger: 'R5', zone: 4, isModifier: false, isFringe: true },
  { code: 'Numpad0', display: '0', x: 950, y: 270, width: 2.1, height: 1, finger: 'R2', zone: 4, isModifier: false, isFringe: false },
  { code: 'NumpadDecimal', display: '.', x: 1050, y: 270, width: 1, height: 1, finger: 'R3', zone: 4, isModifier: false, isFringe: false },
];

export const getKeyPosition = (code: KeyCode): KeyPosition | undefined => 
  KEY_LAYOUT.find(k => k.code === code);

export const getFingerForKey = (code: KeyCode): FingerId => 
  FINGER_MAP[code] || 'R5';

export const getKeysForZone = (zone: ZoneId): KeyPosition[] => 
  KEY_LAYOUT.filter(k => k.zone === zone);

export const getKeysForFinger = (finger: FingerId): KeyPosition[] => 
  KEY_LAYOUT.filter(k => k.finger === finger);

export const getAllKeyCodes = (): KeyCode[] => 
  KEY_LAYOUT.map(k => k.code);

export const createEmptyHeatmap = (): KeyHeatmap => {
  const heatmap: Partial<KeyHeatmap> = {};
  for (const key of KEY_LAYOUT) {
    heatmap[key.code] = {
      code: key.code,
      totalHits: 0,
      totalMisses: 0,
      totalLatencyMs: 0,
      avgLatencyMs: 0,
      maxLatencyMs: 0,
      minLatencyMs: Infinity,
      lastAttemptAt: 0,
      masteryLevel: 'needs_focus',
    };
  }
  return heatmap as KeyHeatmap;
};

export const createEmptyFingerEfficiency = (): FingerEfficiency[] => {
  const fingers: FingerId[] = ['L5', 'L4', 'L3', 'L2', 'L1', 'R1', 'R2', 'R3', 'R4', 'R5'];
  return fingers.map(finger => ({
    finger,
    assignedKeys: getKeysForFinger(finger).map(k => k.code),
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    accuracy: 0,
    avgLatencyMs: 0,
    loadPercentage: 0,
    fatigueScore: 0,
    weaknessFlags: [],
  }));
};