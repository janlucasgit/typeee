// Standard touch-typing finger assignment for a QWERTY keyboard.
// Maps each lowercase character to the finger that should press it.
export const KEY_FINGER = {
  // number row
  '`': 'left-pinky', '1': 'left-pinky', '2': 'left-ring', '3': 'left-middle',
  '4': 'left-index', '5': 'left-index', '6': 'right-index', '7': 'right-index',
  '8': 'right-middle', '9': 'right-ring', '0': 'right-pinky',
  '-': 'right-pinky', '=': 'right-pinky',
  // top row
  'q': 'left-pinky', 'w': 'left-ring', 'e': 'left-middle', 'r': 'left-index',
  't': 'left-index', 'y': 'right-index', 'u': 'right-index', 'i': 'right-middle',
  'o': 'right-ring', 'p': 'right-pinky', '[': 'right-pinky', ']': 'right-pinky',
  '\\': 'right-pinky',
  // home row
  'a': 'left-pinky', 's': 'left-ring', 'd': 'left-middle', 'f': 'left-index',
  'g': 'left-index', 'h': 'right-index', 'j': 'right-index', 'k': 'right-middle',
  'l': 'right-ring', ';': 'right-pinky', "'": 'right-pinky',
  // bottom row
  'z': 'left-pinky', 'x': 'left-ring', 'c': 'left-middle', 'v': 'left-index',
  'b': 'left-index', 'n': 'right-index', 'm': 'right-index', ',': 'right-middle',
  '.': 'right-ring', '/': 'right-pinky',
  // space
  ' ': 'thumb',
};

export function fingerFor(ch) {
  if (ch == null) return 'unknown';
  return KEY_FINGER[ch.toLowerCase()] || 'unknown';
}

export const FINGERS = [
  'left-pinky', 'left-ring', 'left-middle', 'left-index',
  'thumb',
  'right-index', 'right-middle', 'right-ring', 'right-pinky',
];
