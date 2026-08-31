class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');

        this.worldWidth = 4200;
        this.worldHeight = 720;

        this.walkTop = 410;
        this.walkBottom = 650;

        this.enemies = [];
        this.score = 0;
        this.isPaused = false;
    }

    preload() {
        this.load.image(
            'isaac-idle',
            'assets/sprites/isaac-idle.png'
        );

        this.load.image(
            'isaac-walk-01',
            'assets/sprites/isaac-walk-01.png'
        );

        this.load.image(
            'isaac-walk-02',
            'assets/sprites/isaac-walk-02.png'
        );

        this.load.image(
            'isaac-walk-03',
            'assets/sprites/isaac-walk-03.png'
        );

        this.load.image(
            'isaac-walk-04',
            'assets/sprites/isaac-walk-04.png'
        );

        this.load.image(
            'isaac-walk-05',
            'assets/sprites/isaac-walk-05.png'
        );

        this.load.image(
            'isaac-walk-06',
            'assets/sprites/isaac-walk-06.png'
        );
    }

    create() {
        this.physics.world.setBounds(
            0,
            this.walkTop,
            this.worldWidth,
            this.walkBottom - this.walkTop
        );

        this.drawNeighborhood();

        this.anims.create({
            key: 'isaac-walk',

            frames: [
                { key: 'isaac-walk-01' },
                { key: 'isaac-walk-02' },
                { key: 'isaac-walk-03' },
                { key: 'isaac-walk-04' },
                { key: 'isaac-walk-05' },
                { key: 'isaac-walk-06' }
            ],

            frameRate: 10,
            repeat: -1
        });

        this.controls = new Controls(this);

        this.player = new Player(
            this,
            360,
            545
        );

        this.enemies = [
            new Enemy(
                this,
                980,
                520,
                'PUNK'
            )
        ];

        this.physics.add.collider(
            this.player.container,
            this.enemies.map(
                enemy => enemy.container
            )
        );

        this.createHUD();

        this.cameras.main.setBounds(
            0,
            0,
            this.worldWidth,
            this.worldHeight
        );

        this.cameras.main.startFollow(
            this.player.container,
            true,
            0.09,
            0.09
        );

        this.cameras.main.setDeadzone(
            260,
            140
        );

        this.add.text(
            360,
            330,
            'Walk right and find trouble →',
            {
                fontFamily: 'Arial',
                fontSize: '24px',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#000000',
                strokeThickness: 5
            }
        )
            .setOrigin(0.5)
            .setDepth(999);

        this.input.gamepad?.once(
            'connected',
            () => {
                this.gamepadText.setText(
                    'GAMEPAD: CONNECTED'
                );
            }
        );
    }

    drawNeighborhood() {
        this.add.rectangle(
            this.worldWidth / 2,
            180,
            this.worldWidth,
            360,
            0x8ecff2
        )
            .setDepth(-100);

        // Grass / front yards
        this.add.rectangle(
            this.worldWidth / 2,
            360,
            this.worldWidth,
            180,
            0x73af52
        )
            .setDepth(-90);

        // Sidewalk
        this.add.rectangle(
            this.worldWidth / 2,
            430,
            this.worldWidth,
            95,
            0xc5c7c9
        )
            .setDepth(-80);

        // Curb
        this.add.rectangle(
            this.worldWidth / 2,
            478,
            this.worldWidth,
            9,
            0x85888b
        )
            .setDepth(-79);

        // Street
        this.add.rectangle(
            this.worldWidth / 2,
            565,
            this.worldWidth,
            170,
            0x3e4247
        )
            .setDepth(-78);

        // Bottom sidewalk
        this.add.rectangle(
            this.worldWidth / 2,
            681,
            this.worldWidth,
            62,
            0xb7b9bb
        )
            .setDepth(-77);

        // Road center markings
        for (
            let x = 120;
            x < this.worldWidth;
            x += 220
        ) {
            this.add.rectangle(
                x,
                570,
                110,
                7,
                0xf1cf57
            )
                .setDepth(-76);
        }

        // Houses
        const houseColors = [
            0xf0d2a0,
            0xc6d8ec,
            0xe8b7aa,
            0xd9c3ea
        ];

        for (
            let i = 0;
            i < 12;
            i++
        ) {
            const x =
                260 +
                (i * 350);

            const houseColor =
                houseColors[
                    i %
                    houseColors.length
                ];

            this.add.rectangle(
                x,
                250,
                230,
                170,
                houseColor
            )
                .setStrokeStyle(
                    5,
                    0x5b4a3e
                )
                .setDepth(-70);

            this.add.triangle(
                x,
                125,
                -125,
                55,
                0,
                -55,
                125,
                55,
                0x7d4f39
            )
                .setDepth(-69);

            this.add.rectangle(
                x,
                305,
                44,
                86,
                0x6f4a33
            )
                .setDepth(-68);

            this.add.rectangle(
                x - 72,
                245,
                48,
                52,
                0x92c8e8
            )
                .setStrokeStyle(
                    4,
                    0xffffff
                )
                .setDepth(-68);

            this.add.rectangle(
                x + 72,
                245,
                48,
                52,
                0x92c8e8
            )
                .setStrokeStyle(
                    4,
                    0xffffff
                )
                .setDepth(-68);

            // Small tree
            this.add.rectangle(
                x + 135,
                350,
                16,
                86,
                0x6b4d2e
            )
                .setDepth(-67);

            this.add.circle(
                x + 135,
                302,
                48,
                0x3d8a42
            )
                .setDepth(-66);
        }

        // Foreground objects for depth
        for (
            let x = 650;
            x < this.worldWidth;
            x += 900
        ) {
            const bin =
                this.add.rectangle(
                    x,
                    625,
                    38,
                    52,
                    0x315f48
                )
                    .setStrokeStyle(
                        3,
                        0x173025
                    );

            bin.setDepth(625);
        }
    }

    createHUD() {
        this.hudBg =
            this.add.rectangle(
                18,
                18,
                360,
                96,
                0x000000,
                0.55
            )
                .setOrigin(0)
                .setScrollFactor(0)
                .setDepth(10000);

        this.healthLabel =
            this.add.text(
                36,
                31,
                'ISAAC',
                {
                    fontFamily: 'Arial',
                    fontSize: '18px',
                    fontStyle: 'bold',
                    color: '#ffffff'
                }
            )
                .setScrollFactor(0)
                .setDepth(10001);

        this.healthBack =
            this.add.rectangle(
                36,
                59,
                240,
                20,
                0x441111
            )
                .setOrigin(0)
                .setScrollFactor(0)
                .setDepth(10001);

        this.healthBar =
            this.add.rectangle(
                36,
                59,
                240,
                20,
                0x39b54a
            )
                .setOrigin(0)
                .setScrollFactor(0)
                .setDepth(10002);

        this.healthText =
            this.add.text(
                286,
                58,
                '100',
                {
                    fontFamily: 'Arial',
                    fontSize: '16px',
                    fontStyle: 'bold',
                    color: '#ffffff'
                }
            )
                .setScrollFactor(0)
                .setDepth(10002);

        this.gamepadText =
            this.add.text(
                36,
                86,
                'GAMEPAD: press any button to connect',
                {
                    fontFamily: 'Arial',
                    fontSize: '13px',
                    color: '#d8e2ec'
                }
            )
                .setScrollFactor(0)
                .setDepth(10002);

        this.pauseText =
            this.add.text(
                640,
                360,
                'PAUSED',
                {
                    fontFamily: 'Arial',
                    fontSize: '54px',
                    fontStyle: 'bold',
                    color: '#ffffff',
                    stroke: '#000000',
                    strokeThickness: 8
                }
            )
                .setOrigin(0.5)
                .setScrollFactor(0)
                .setDepth(20000)
                .setVisible(false);
    }

    updateHUD() {
        if (!this.player) {
            return;
        }

        const ratio =
            Phaser.Math.Clamp(
                this.player.health /
                this.player.maxHealth,
                0,
                1
            );

        this.healthBar.width =
            240 *
            ratio;

        this.healthText.setText(
            String(
                this.player.health
            )
        );
    }

    tryPlayerAttack() {
        if (
            !this.player ||
            !this.player.isAttacking
        ) {
            return;
        }

        const attackRect =
            this.player.getAttackRect();

        const now =
            this.time.now;

        this.enemies.forEach(
            enemy => {
                if (
                    !enemy ||
                    enemy.isDead ||
                    !enemy.container.active
                ) {
                    return;
                }

                const enemyRect =
                    new Phaser.Geom.Rectangle(
                        enemy.container.x - 24,
                        enemy.container.y - 45,
                        48,
                        82
                    );

                if (
                    Phaser.Geom.Intersects.RectangleToRectangle(
                        attackRect,
                        enemyRect
                    )
                ) {
                    enemy.takeDamage(
                        20,
                        this.player.container.x,
                        now
                    );

                    this.cameras.main.shake(
                        70,
                        0.0035
                    );
                }
            }
        );
    }

    togglePause() {
        this.isPaused =
            !this.isPaused;

        this.pauseText.setVisible(
            this.isPaused
        );

        if (this.isPaused) {
            this.physics.world.pause();
        } else {
            this.physics.world.resume();
        }
    }

    update(time) {
        this.controls.update();

        if (
            this.controls.pauseJustPressed()
        ) {
            this.togglePause();
        }

        if (this.isPaused) {
            return;
        }

        this.player.update(
            this.controls,
            time
        );

        // Keep Isaac inside the beat-'em-up movement band.
        this.player.container.y =
            Phaser.Math.Clamp(
                this.player.container.y,
                this.walkTop + 20,
                this.walkBottom - 20
            );

        this.enemies.forEach(
            enemy => {
                if (
                    enemy &&
                    !enemy.isDead
                ) {
                    enemy.update(
                        this.player,
                        time
                    );

                    enemy.container.y =
                        Phaser.Math.Clamp(
                            enemy.container.y,
                            this.walkTop + 20,
                            this.walkBottom - 20
                        );
                }
            }
        );

        this.updateHUD();

        if (
            this.player.health <= 0
        ) {
            this.add.text(
                this.cameras.main.midPoint.x,
                260,
                'ISAAC IS DOWN\nRefresh to try again',
                {
                    fontFamily: 'Arial',
                    fontSize: '34px',
                    fontStyle: 'bold',
                    align: 'center',
                    color: '#ffffff',
                    stroke: '#000000',
                    strokeThickness: 7
                }
            )
                .setOrigin(0.5)
                .setDepth(30000);

            this.scene.pause();
        }
    }
}