/** Sound and touch. */
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { getSave } from './store';

const SOUNDS = {
  place: require('../assets/sounds/place.wav'),
  turn: require('../assets/sounds/turn.wav'),
  lift: require('../assets/sounds/lift.wav'),
  lit1: require('../assets/sounds/lit1.mp3'),
  lit2: require('../assets/sounds/lit2.mp3'),
  lit3: require('../assets/sounds/lit3.mp3'),
  lit4: require('../assets/sounds/lit4.mp3'),
  win: require('../assets/sounds/win.mp3'),
  wake: require('../assets/sounds/wake.mp3'),
  gem: require('../assets/sounds/gem.mp3'),
  trumpet: require('../assets/sounds/trumpet.mp3'),
};
export type Sound = keyof typeof SOUNDS;

const players: Partial<Record<Sound, AudioPlayer>> = {};
const load = (name: Sound) => (players[name] ??= createAudioPlayer(SOUNDS[name]));
let music: AudioPlayer | undefined;

// Play along with whatever the player is already listening to, and respect the silent switch.
setAudioModeAsync({ interruptionMode: 'mixWithOthers', playsInSilentMode: false }).catch(() => {});

/** Loads the sounds a puzzle needs, so the first tap isn't late. */
export const warmUp = () => (['place', 'turn', 'lift', 'lit1', 'lit2', 'lit3', 'lit4', 'win', 'wake'] as const).forEach(load);

export function play(name: Sound) {
  if (!getSave().sound) return;
  const player = load(name);
  player.seekTo(0).catch(() => {});
  player.play();
}

/** Starts or stops the music to match the setting. Browsers only allow this after a first touch. */
export function syncMusic() {
  if (!getSave().music) return music?.pause();
  if (!music) {
    music = createAudioPlayer(require('../assets/sounds/music.mp3'));
    music.loop = true;
    music.volume = 0.3;
  }
  if (music.paused) music.play();
}

export function buzz(kind: 'tick' | 'thud' | 'yes' | 'no') {
  if (!getSave().haptics) return;
  const { Success, Warning } = Haptics.NotificationFeedbackType;
  const done =
    kind === 'tick' ? Haptics.selectionAsync()
    : kind === 'thud' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    : Haptics.notificationAsync(kind === 'yes' ? Success : Warning);
  done.catch(() => {}); // no motor, no problem
}
