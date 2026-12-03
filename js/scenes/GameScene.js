class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');

        this.worldWidth = 4200;
        this.worldHeight = 720;

        this.walkTop = 410;
        this.walkBottom = 650;

        this.enemies = [];
    }

    preload() {
        this.load.image('white-outback', 'assets/sprites/white-outback.png');

        for (const type of ['punk', 'skater', 'rusher']) {
            for (const pose of ['idle', 'walk-01', 'walk-02', 'windup', 'strike', 'hurt']) {
                const key = `${type}-${pose}`;
                this.load.image(key, `assets/sprites/${key}.png`);
            }
        }

        for (const pose of ['isaac-jump', 'isaac-jump-kick']) {
            this.load.image(pose, `assets/sprites/${pose}.png`);
        }

        for (let house = 1; house <= 9; house++) {
            this.load.image(`house-${house}`, `assets/background/house-${house}.png`);
        }

        this.load.image('isaac-hurt', 'assets/sprites/isaac-hurt.png');

        for (const frame of ['01', '02', '03']) {
            const key = `isaac-idle-matched-${frame}`;
            this.load.image(key, `assets/sprites/${key}.png`);

            const punchKey = `isaac-punch-${frame}`;
            this.load.image(punchKey, `assets/sprites/${punchKey}.png`);
        }

        for (const pose of ['step-in', 'drive', 'retract', 'settle']) {
            const key = `isaac-punch-${pose}`;
            this.load.image(key, `assets/sprites/${key}.png`);
        }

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
        this.score = 0;
        this.isPaused = false;
        this.isGameOver = false;

        this.physics.world.setBounds(
            0,
            this.walkTop,
            this.worldWidth,
            this.walkBottom - this.walkTop
        );

        this.drawNeighborhood();
        this.createSkyMotion();

        if (!this.anims.exists('punk-walk')) this.createAnimations();

        this.controls = new Controls(this);

        this.player = new Player(
            this,
            360,
            545
        );

        this.enemies = [];
        this.nextEncounter = 0;
        this.encounterBounds = null;
        this.boss = null;

        this.createHUD();
        this.createStreetTraffic();
        startSoundtrack();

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
            'Walk right and clear the block →',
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

        const gamepad = this.input.gamepad;
        if (gamepad && !this.controls.pad) {
            const showConnected = () => this.gamepadText.setText('GAMEPAD: CONNECTED');
            gamepad.once('connected', showConnected);
            this.events.once('shutdown', () => gamepad.off('connected', showConnected));
        }
    }

    createAnimations() {
        for (const type of ['punk', 'skater', 'rusher']) {
            this.anims.create({
                key: `${type}-walk`,
                frames: ['walk-01', 'idle', 'walk-02', 'idle'].map(
                    pose => ({ key: `${type}-${pose}` })
                ),
                frameRate: 8,
                repeat: -1
            });
        }

        this.anims.create({
            key: 'isaac-idle-breathe',
            frames: [
                { key: 'isaac-idle-matched-01' },
                { key: 'isaac-idle-matched-02' },
                { key: 'isaac-idle-matched-03' }
            ],
            frameRate: 3,
            yoyo: true,
            repeat: -1
        });

        this.anims.create({
            key: 'isaac-punch',
            frames: [
                { key: 'isaac-punch-step-in', duration: 20 },
                { key: 'isaac-punch-01', duration: 50 },
                { key: 'isaac-punch-drive', duration: 25 },
                { key: 'isaac-punch-02', duration: 35 },
                { key: 'isaac-punch-retract', duration: 25 },
                { key: 'isaac-punch-03', duration: 45 },
                { key: 'isaac-punch-settle', duration: 20 }
            ],
            frameRate: 25
        });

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
    }

    spawnRival(side, y, options, extraDistance = 0) {
        const camera = this.cameras.main;
        const edge = side < 0 ? camera.scrollX : camera.scrollX + camera.width;
        const x = edge + side * (110 + extraDistance);
        const enemy = new Enemy(this, x, y, options);
        this.enemies.push(enemy);
        if (enemy.isCharger) {
            this.boss = enemy;
            this.createBossHUD();
        }
        const collider = this.physics.add.collider(
            this.player.container, enemy.container, undefined,
            () => enemy.knockdownElapsed === null
        );
        enemy.container.once('destroy', () => {
            if (collider.world) collider.destroy();
        });
    }

    canEnemyAttack(attacker) {
        return !this.enemies.some(enemy =>
            enemy !== attacker && !enemy.isDead && enemy.attackElapsed !== null
        );
    }

    updateEncounters() {
        if (this.player.health <= 0 || this.enemies.some(enemy => !enemy.isDead)) return;

        if (this.encounterBounds) this.setEncounterBoundary(null);
        const { x, y } = this.player.container;
        const lane = offset => Phaser.Math.Clamp(y + offset, this.walkTop + 20, this.walkBottom - 20);
        let stopAt = null;
        switch (this.nextEncounter) {
            case 0:
                this.spawnRival(1, 520);
                stopAt = 1080;
                break;
            case 1:
                if (x < 1350) return;
                this.spawnRival(-1, lane(-30), { flankSide: -1 });
                this.spawnRival(1, lane(30), { flankSide: 1, type: 'skater' });
                stopAt = 1920;
                break;
            case 2:
                if (x < 2250) return;
                this.spawnRival(-1, lane(25), { flankSide: -1, type: 'skater' });
                this.spawnRival(1, lane(-38), { flankSide: 1 });
                this.spawnRival(1, lane(55), { flankSide: 1, type: 'skater' }, 150);
                stopAt = 2830;
                break;
            case 3:
                if (x < 3100 || this.traffic.car) return;
                this.spawnRival(1, 540, { type: 'rusher' });
                stopAt = 3820;
                break;
            case 4:
                this.add.text(640, 245, 'BLOCK CLEARED', {
                    fontFamily: 'Arial',
                    fontSize: '34px',
                    fontStyle: 'bold',
                    color: '#ffffff',
                    stroke: '#243341',
                    strokeThickness: 7
                }).setOrigin(0.5).setScrollFactor(0).setDepth(10001);
                break;
            default:
                return;
        }
        if (stopAt !== null) this.setEncounterBoundary(stopAt);
        this.nextEncounter++;
    }

    setEncounterBoundary(right) {
        this.encounterBounds = right === null ? null :
            new Phaser.Geom.Rectangle(0, this.walkTop, right, this.walkBottom - this.walkTop);
        this.player.body.setBoundsRectangle(this.encounterBounds);
    }

    drawNeighborhood() {
        const skyHeight = 298;
        const skyKey = 'neighborhood-sky';
        if (!this.textures.exists(skyKey)) {
            const sky = this.textures.createCanvas(skyKey, 2, skyHeight);
            const context = sky.getContext();
            const gradient = context.createLinearGradient(0, 0, 0, skyHeight);
            gradient.addColorStop(0, '#8bd1f1');
            gradient.addColorStop(1, '#bbe8f3');
            context.fillStyle = gradient;
            context.fillRect(0, 0, 2, skyHeight);
            sky.refresh();
        }
        this.add.image(0, 0, skyKey)
            .setOrigin(0)
            .setDisplaySize(this.worldWidth, skyHeight)
            .setDepth(-101);

        const terrain = this.add.graphics().setDepth(-100);
        const bands = [
            [skyHeight, 85, 0x8cc45b],
            [383, 93, 0xdbd5c8],
            [476, 9, 0x9c9da0],
            [485, 163, 0x454b55],
            [648, 8, 0x747b85],
            [656, 64, 0xd4cec4]
        ];
        for (const [top, height, color] of bands) {
            terrain.fillStyle(color).fillRect(0, top, this.worldWidth, height);
        }

        const landscaping = this.add.graphics().setDepth(-85);
        const trees = this.add.graphics().setDepth(-81);
        const pavement = this.add.graphics().setDepth(-79);
        const lots = [
            { driveway: null, walk: -20 },
            { driveway: 90, walk: 0 },
            { driveway: 95, walk: -25, ranch: true },
            { driveway: 96, walk: -8 },
            { driveway: -97, walk: 20, ranch: true },
            { driveway: 91, walk: -12, ranch: true },
            { driveway: 99, walk: -18 },
            { driveway: 94, walk: -24 },
            { driveway: 103, walk: -25 }
        ];
        const lotWidth = 400;
        const loopWidth = lotWidth * lots.length;

        // Repeat complete lots, including the verge at each edge of the block.
        for (let block = 0; block < this.worldWidth; block += loopWidth) {
            lots.forEach(({ driveway, walk, ranch }, index) => {
                const x = block + (index + 0.5) * lotWidth;
                if (x - lotWidth / 2 >= this.worldWidth) {
                    return;
                }

                const path = x + walk;
                landscaping.fillStyle(0xe2d8bd).fillPoints([
                    { x: path - 9, y: 318 }, { x: path + 9, y: 318 },
                    { x: path + 17, y: 385 }, { x: path - 17, y: 385 }
                ], true);
                if (driveway !== null) {
                    const drive = x + driveway;
                    landscaping.fillStyle(0xcfcabc).fillPoints([
                        { x: drive - 48, y: 317 }, { x: drive + 48, y: 317 },
                        { x: drive + 64, y: 388 }, { x: drive - 64, y: 388 }
                    ], true);
                }

                const house = this.add.image(x, 329, `house-${index + 1}`);
                house.setOrigin(0.5, 1).setDepth(-82);
                house.setScale(Math.min(340 / house.width, (ranch ? 165 : 247) / house.height));

                // Keep the tree at the same offset from each lot edge so the join repeats.
                const tree = x - 192;
                const crownY = 230 + (index % 3) * 13;
                landscaping.fillStyle(0x76a950).fillEllipse(tree + 6, 365, 105, 22);
                trees.fillStyle(0x8c6242).fillRoundedRect(tree - 6, crownY, 12, 132 - (index % 3) * 13, 5);
                trees.fillStyle(0x4c9653).fillEllipse(tree + 4, crownY, 94, 98);
                trees.fillStyle(0x72b65c).fillEllipse(tree - 14, crownY - 17, 67, 63);
                trees.fillStyle(0x91c76b).fillEllipse(tree - 23, crownY - 27, 43, 36);
            });
        }

        for (let x = 0; x < this.worldWidth; x += 100) {
            pavement.fillStyle(0xb6b1a8).fillRect(x, 387, 2, 88);
        }
        for (let x = 100; x < this.worldWidth; x += 200) {
            pavement.fillStyle(0xf2ce67).fillRoundedRect(x - 47, 568, 94, 6, 3);
        }
    }

    createSkyMotion() {
        this.clouds = this.add.graphics().setScrollFactor(0).setDepth(-99);
        this.cloudPeriod = this.cameras.main.width + 300;
        this.cloudDrift = 0;
        this.birds = [];
        this.nextFlockIn = 2300;

        for (let offset = 0; offset <= this.cloudPeriod; offset += this.cloudPeriod) {
            for (const [x, y, scale] of [[230, 76, 1], [735, 61, 0.72], [1230, 99, 1.2]]) {
                const center = x + offset;
                this.clouds.fillStyle(0xf4fcff, 0.76)
                    .fillEllipse(center, y + 6, 132 * scale, 30 * scale)
                    .fillEllipse(center - 16 * scale, y - 7 * scale, 75 * scale, 42 * scale)
                    .fillEllipse(center + 29 * scale, y, 66 * scale, 34 * scale);
            }
        }
    }

    updateSkyMotion(delta) {
        const camera = this.cameras.main;
        const seconds = delta / 1000;
        this.cloudDrift = (this.cloudDrift + 8 * seconds) % this.cloudPeriod;
        this.clouds.x = -((camera.scrollX * 0.18 + this.cloudDrift) % this.cloudPeriod);

        this.nextFlockIn -= delta;
        if (this.nextFlockIn <= 0) {
            this.spawnFlock(camera.width);
            this.nextFlockIn = Phaser.Math.Between(8500, 16500);
        }

        for (let i = this.birds.length - 1; i >= 0; i--) {
            const bird = this.birds[i];
            bird.x += bird.speed * seconds;
            bird.age += seconds;
            if ((bird.speed > 0 && bird.x > camera.width + 32) ||
                (bird.speed < 0 && bird.x < -32)) {
                bird.sprite.destroy();
                this.birds.splice(i, 1);
                continue;
            }

            bird.sprite.x = bird.x;
            bird.sprite.y = bird.altitude + Math.sin(bird.age * 1.5 + bird.phase) * 7;
            const wingY = Math.sin(bird.age * 19 + bird.phase) * 5;
            bird.sprite.clear().lineStyle(2, 0x405d70, 0.78).beginPath();
            bird.sprite.moveTo(-8, wingY);
            bird.sprite.lineTo(-3, wingY * 0.55 - 1);
            bird.sprite.lineTo(0, 0);
            bird.sprite.lineTo(4, wingY * 0.55 - 1);
            bird.sprite.lineTo(8, wingY);
            bird.sprite.strokePath();
        }
    }

    spawnFlock(screenWidth) {
        const random = Phaser.Math.Between;
        const direction = random(0, 1) ? 1 : -1;
        const entry = direction > 0 ? -24 : screenWidth + 24;
        const altitude = random(38, 106);
        const speed = random(86, 126);
        const count = random(2, 4);
        for (let i = 0; i < count; i++) {
            const sprite = this.add.graphics().setScrollFactor(0).setDepth(-98);
            this.birds.push({
                sprite,
                x: entry - direction * i * random(21, 34),
                altitude: altitude + (i % 2 === 0 ? -1 : 1) * i * 6,
                speed: direction * (speed + random(-4, 4)),
                phase: i * 1.7,
                age: 0
            });
        }
    }

    createStreetTraffic() {
        this.traffic = { car: null, direction: 1, width: 460, wait: 8500, hitTargets: new Set() };
        this.trafficWarning = this.add.text(
            this.cameras.main.width / 2, 651, 'Car approaching →',
            { fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold',
                color: '#fff1c4', backgroundColor: '#2c2331', padding: { x: 12, y: 6 } }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(10001).setVisible(false);
    }

    updateStreetTraffic(time, delta) {
        const traffic = this.traffic;
        if (this.boss && !this.boss.isDead) {
            this.trafficWarning.setVisible(false);
            return;
        }

        const camera = this.cameras.main;
        const fromLeft = traffic.direction > 0;
        const lane = fromLeft ? 600 : 527;
        const left = camera.scrollX;
        const right = left + camera.width;
        const offscreen = traffic.width / 2 + 55;
        if (!traffic.car) {
            traffic.wait -= delta;
            this.trafficWarning.setVisible(traffic.wait <= 1400);
            if (traffic.wait > 0) return;

            const shadow = this.add.ellipse(0, 5, traffic.width * 0.88, 36, 0x000000, 0.25);
            const wagon = this.add.image(0, 10, 'white-outback').setOrigin(0.5, 1);
            wagon.setScale(traffic.width / wagon.width).setFlipX(!fromLeft);
            traffic.car = this.add.container(fromLeft ? left - offscreen : right + offscreen,
                lane + 23, [shadow, wagon]).setDepth(lane + 0.5);
            traffic.hitTargets.clear();
            this.trafficWarning.setVisible(false);
            return;
        }

        const previousX = traffic.car.x;
        traffic.car.x += traffic.direction * 510 * delta / 1000;
        const player = this.player;
        // Check the moving front bumper so a well-timed jump can clear the strike.
        const bumperOffset = traffic.width * 0.45 * traffic.direction;
        const frontBefore = (previousX + bumperOffset) * traffic.direction;
        const frontNow = (traffic.car.x + bumperOffset) * traffic.direction;
        const touchesBumper = actor => {
            const { x, y } = actor.container;
            const alongLane = x * traffic.direction;
            return !traffic.hitTargets.has(actor) && Math.abs(y - lane) <= 32 &&
                alongLane >= frontBefore - 36 && alongLane <= frontNow + 12;
        };

        let carHit = false;
        if (player.jumpHeight < 46 && touchesBumper(player)) {
            traffic.hitTargets.add(player);
            player.takeDamage(18, player.container.x - traffic.direction);
            camera.shake(110, 0.005);
            carHit = true;
        }

        for (const enemy of this.enemies) {
            if (enemy.isDead || enemy.knockdownElapsed !== null || !touchesBumper(enemy)) continue;
            traffic.hitTargets.add(enemy);
            const previousHealth = enemy.health;
            enemy.takeDamage(30, enemy.container.x - traffic.direction, time);
            if (enemy.health < previousHealth) carHit = true;
        }
        if (carHit) playHitSound('hit-car', 0.74);

        if (fromLeft ? traffic.car.x > right + offscreen : traffic.car.x < left - offscreen) {
            traffic.car.destroy();
            traffic.car = null;
            traffic.direction *= -1;
            traffic.wait = Phaser.Math.Between(14000, 22000);
            this.trafficWarning.setText(traffic.direction > 0 ? 'Car approaching →' : '← Car approaching');
        }
    }

    createHUD() {
        this.encounterHint = this.add.text(
            this.cameras.main.width / 2, 684, 'Defeat the rivals to continue',
            { fontFamily: 'Arial', fontSize: '18px', color: '#ffffff', backgroundColor: '#1b2734',
                padding: { x: 12, y: 6 } }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(10001).setVisible(false);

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
                this.controls.pad ? 'GAMEPAD: CONNECTED' : 'GAMEPAD: press any button to connect',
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

    createBossHUD() {
        const width = 318;
        const x = this.cameras.main.width - width - 18;
        const panel = this.add.container(x, 18).setDepth(10002);
        const background = this.add.rectangle(0, 0, width, 78, 0x000000, 0.55).setOrigin(0);
        const label = this.add.text(16, 12, 'RUSHER', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        });
        const track = this.add.rectangle(16, 43, 286, 16, 0x402b38).setOrigin(0);
        this.bossHealthBar = this.add.rectangle(16, 43, 286, 16, 0xf18a57).setOrigin(0);
        panel.add([background, label, track, this.bossHealthBar]);
        panel.setScrollFactor(0, 0, true);
    }

    updateHUD() {
        if (!this.player) {
            return;
        }

        this.encounterHint.setVisible(Boolean(this.encounterBounds &&
            this.player.container.x >= this.encounterBounds.right - 125));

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

        if (this.boss) {
            const bossRatio = Phaser.Math.Clamp(this.boss.health / this.boss.maxHealth, 0, 1);
            this.bossHealthBar.setScale(bossRatio, 1);
        }
    }

    tryPlayerAttack(alreadyHit) {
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
        let landed = false;

        this.enemies.forEach(
            enemy => {
                if (
                    !enemy ||
                    enemy.isDead ||
                    alreadyHit?.has(enemy) ||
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
                    alreadyHit?.add(enemy);
                    const previousHealth = enemy.health;
                    enemy.takeDamage(20, this.player.container.x, now);
                    if (enemy.health >= previousHealth) return;
                    landed = true;
                    this.showPunchImpact(
                        Phaser.Math.Clamp(enemy.container.x, attackRect.left, attackRect.right),
                        enemy.container.y - 20
                    );
                    this.cameras.main.shake(
                        70,
                        0.0045
                    );
                }
            }
        );
        if (landed) {
            playHitSound(alreadyHit ? 'hit-kick' : 'hit-punch');
        }
    }

    showPunchImpact(x, y) {
        const flash = this.add.star(x, y, 6, 4, 14, 0xffdc83);
        flash.setStrokeStyle(2, 0xfff5d2);
        flash.setDepth(this.player.container.depth + 1);
        this.tweens.add({
            targets: flash,
            alpha: 0,
            scale: 1.6,
            duration: 100,
            onComplete: () => flash.destroy()
        });
    }

    togglePause() {
        this.isPaused =
            !this.isPaused;

        this.pauseText.setVisible(
            this.isPaused
        );

        if (this.isPaused) {
            this.physics.world.pause();
            this.player.sprite.anims.pause();
        } else {
            this.physics.world.resume();
            this.player.sprite.anims.resume();
        }
        for (const enemy of this.enemies) {
            if (enemy.isDead) continue;
            const animation = enemy.sprite.anims;
            if (this.isPaused) animation.pause();
            else animation.resume();
        }
    }

    update(time, delta) {
        this.controls.update();

        const menuPressed = this.controls.pauseJustPressed(this.isGameOver);
        if (this.isGameOver) {
            if (menuPressed) this.scene.restart();
            return;
        }
        if (menuPressed) this.togglePause();

        if (this.isPaused) {
            return;
        }

        this.updateSkyMotion(delta);
        this.player.update(
            this.controls,
            time,
            delta
        );

        // Keep Isaac inside the beat-'em-up movement band.
        this.player.container.y =
            Phaser.Math.Clamp(
                this.player.container.y,
                this.walkTop + 20,
                this.walkBottom - 20
            );

        this.updateEncounters();
        this.updateStreetTraffic(time, delta);
        this.enemies.forEach(
            enemy => {
                if (
                    enemy &&
                    !enemy.isDead
                ) {
                    enemy.update(
                        this.player,
                        time,
                        delta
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

        if (this.player.health <= 0) this.showGameOver();
    }

    showGameOver() {
        this.isGameOver = true;
        this.encounterHint.setVisible(false);
        this.trafficWarning.setVisible(false);
        this.physics.world.pause();
        for (const enemy of this.enemies) {
            if (!enemy.isDead) enemy.sprite.anims.pause();
        }

        this.add.text(
            this.cameras.main.width / 2,
            260,
            'ISAAC IS DOWN\nPress Start or R to restart',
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
            .setScrollFactor(0)
            .setDepth(30000);
    }
}
