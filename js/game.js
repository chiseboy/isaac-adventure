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
