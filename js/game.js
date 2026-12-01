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

const game = new Phaser.Game(config);

const soundtrack = document.getElementById('soundtrack');
const musicToggle = document.getElementById('music-toggle');
let musicEnabled = true;

soundtrack.volume = 0.42;
soundtrack.addEventListener('playing', () => { musicToggle.textContent = 'Mute music'; });
soundtrack.addEventListener('pause', () => { musicToggle.textContent = 'Play music'; });

function startSoundtrack(event) {
    if (event?.target === musicToggle || !musicEnabled || !soundtrack.paused) return;
    soundtrack.play().catch(() => {
        // A later click or keypress can retry if the browser blocks playback.
    });
}

document.addEventListener('click', startSoundtrack);
document.addEventListener('keydown', startSoundtrack);
musicToggle.addEventListener('click', () => {
    musicEnabled = soundtrack.paused;
    if (musicEnabled) {
        startSoundtrack();
    } else {
        soundtrack.pause();
    }
});
