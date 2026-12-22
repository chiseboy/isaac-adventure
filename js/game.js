const config = {
    type: Phaser.AUTO,

    parent: 'game',

    width: 1280,
    height: 720,

    backgroundColor: '#000000',

    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },

    input: {
        gamepad: true
    },

    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },

    scene: [
        GameScene
    ]
};

const soundtrack = document.getElementById('soundtrack');
const musicToggle = document.getElementById('music-toggle');
let musicEnabled = true;
let effectsContext;
const effects = new Map([
    ['hit-punch', 'mp3'],
    ['hit-kick', 'mp3'],
    ['hit-isaac', 'wav'],
    ['hit-car', 'wav']
].map(([name, format]) => {
    const url = `assets/audio/${name}.${format}?v=3`;
    const clip = new Audio(url);
    clip.preload = 'auto';
    return [name, { url, clip, buffer: null }];
}));

soundtrack.volume = 0.2;
soundtrack.addEventListener('playing', () => {
    musicToggle.textContent = 'Mute music';
    enableEffects();
});
soundtrack.addEventListener('pause', () => { musicToggle.textContent = 'Play music'; });

function enableEffects() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!effectsContext) {
        effectsContext = new AudioContext();
        for (const effect of effects.values()) {
            fetch(effect.url).then(response => {
                if (!response.ok) throw new Error(`Could not load sound: ${response.status}`);
                return response.arrayBuffer();
            }).then(bytes => effectsContext.decodeAudioData(bytes)).then(buffer => {
                effect.buffer = buffer;
            }).catch(error => console.warn(error));
        }
    }
    if (effectsContext.state !== 'running') {
        effectsContext.resume().catch(() => {});
    }
}

function playHitSound(name, volume = 0.85) {
    const effect = effects.get(name);
    if (!effect) return;
    if (effectsContext?.state !== 'running' || !effect.buffer) {
        effect.clip.volume = volume;
        effect.clip.currentTime = 0;
        effect.clip.play().catch(() => {});
        return;
    }
    const source = effectsContext.createBufferSource();
    const gain = effectsContext.createGain();
    source.buffer = effect.buffer;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(effectsContext.destination);
    source.onended = () => {
        source.disconnect();
        gain.disconnect();
    };
    source.start();
}

function selectSoundtrack(stage) {
    const source = stage === 3 ? 'assets/audio/neon-arcade.wav' : 'assets/audio/protovision.mp3';
    if (soundtrack.getAttribute('src') === source) return;
    soundtrack.pause();
    soundtrack.src = source;
}

function startSoundtrack() {
    if (!musicEnabled || !soundtrack.paused) return;
    soundtrack.play().catch(() => {
        // A later click or keypress can retry if the browser blocks playback.
    });
}

function startGameAudio(event) {
    enableEffects();
    if (event.target !== musicToggle) startSoundtrack();
}

document.addEventListener('click', startGameAudio, true);
document.addEventListener('keydown', startGameAudio, true);
musicToggle.addEventListener('click', () => {
    musicEnabled = soundtrack.paused;
    if (musicEnabled) {
        startSoundtrack();
    } else {
        soundtrack.pause();
    }
});

const game = new Phaser.Game(config);
