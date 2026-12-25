class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');

        this.worldWidth = 4200;
        this.worldHeight = 720;
        this.stageNames = ['THE NEIGHBORHOOD', 'THE SCHOOLYARD', 'NEON ARCADE', 'CONSTRUCTION ZONE', 'CARNIVAL CHAOS'];

        this.walkTop = 410;
        this.walkBottom = 650;

        this.enemies = [];
    }

    preload() {
        this.load.image('title-art', 'assets/background/title-art.jpg');
        for (const scene of ['construction', 'carnival']) {
            for (let section = 1; section <= 3; section++) {
                const key = `${scene}-${section}`;
                this.load.image(key, `assets/background/${key}.jpg`);
            }
        }
        for (const hazard of ['forklift', 'bumper-car']) {
            this.load.image(hazard, `assets/sprites/${hazard}.png`);
        }
        this.load.image('moving-cloud', 'assets/background/moving-cloud.png');
        this.load.image('neon-arcade', 'assets/background/neon-arcade.jpg');
        this.load.image('arcade-entrance', 'assets/background/arcade-entrance.jpg');
        this.load.image('arcade-games', 'assets/background/arcade-games.jpg');
        this.load.image('school-campus', 'assets/background/sanchez-elementary.jpg?v=2');
        this.load.image('school-wing', 'assets/background/sanchez-school-wing.jpg');
        this.load.image('school-parking', 'assets/background/sanchez-school-parking.jpg');
        for (const vehicle of ['parked-blue', 'parked-silver', 'parked-red', 'school-bus']) {
            this.load.image(vehicle, `assets/sprites/${vehicle}.png`);
        }
        for (const type of ['maple', 'oak']) {
            this.load.image(`tree-${type}`, `assets/background/tree-${type}.png`);
        }
        this.load.image('white-outback', 'assets/sprites/white-outback.png');
        for (const prop of ['trash-can', 'trash-can-broken', 'health-pizza', 'arcade-cabinet', 'arcade-cabinet-broken', 'construction-crate', 'construction-crate-broken', 'carnival-booth', 'carnival-booth-broken']) {
            this.load.image(prop, `assets/sprites/${prop}.png`);
        }

        for (const type of ['punk', 'skater', 'rusher', 'sprinter', 'guard', 'captain', 'rival', 'brawler', 'highscorer', 'worker', 'hardhat', 'foreman', 'jester', 'strongman', 'ringmaster']) {
            for (const pose of ['idle', 'walk-01', 'walk-02', 'windup', 'strike', 'hurt']) {
                const key = `${type}-${pose}`;
                this.load.image(key, `assets/sprites/${key}.png`);
            }
        }

        for (const type of ['rusher', 'captain', 'highscorer', 'foreman', 'ringmaster']) {
            this.load.image(`${type}-down`, `assets/sprites/${type}-down.png`);
        }

        for (const pose of ['isaac-jump', 'isaac-jump-kick']) {
            this.load.image(pose, `assets/sprites/${pose}.png`);
        }
        for (const pose of ['isaac-kick-ready', 'isaac-kick-strike', 'isaac-kick-recover', 'isaac-block']) {
            this.load.image(pose, `assets/sprites/${pose}.png`);
        }
        for (const pose of ['windup', 'right', 'back', 'left']) {
            this.load.image(`isaac-spin-${pose}`, `assets/sprites/isaac-spin-${pose}.png`);
        }
        for (const pose of ['ready', 'jump', 'land', 'pose']) {
            this.load.image(`isaac-victory-${pose}`, `assets/sprites/isaac-victory-${pose}.png`);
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

        for (const pose of ['step-in', 'drive', 'retract', 'settle', 'cross', 'finisher']) {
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

    create(data = {}) {
        this.stage = Number.isInteger(data.stage) && data.stage >= 1 && data.stage <= this.stageNames.length ? data.stage : 1;
        this.walkTop = this.stage === 2 ? 430 : 410;
        this.parkedVehicles = [];
        this.jugglingBalls = [];
        this.stageStartScore = data.score ?? 0;
        this.stageStartHealth = data.health ?? 100;
        this.stageStartSpecial = data.special ?? 0;
        this.score = this.stageStartScore;
        this.enemyScore = 0;
        this.comboScore = 0;
        this.bonusScore = 0;
        this.isPaused = false;
        this.isGameOver = false;

        this.physics.world.setBounds(
            0,
            this.walkTop,
            this.worldWidth,
            this.walkBottom - this.walkTop
        );

        if (this.stage === 5) this.drawCarnival();
        else if (this.stage === 4) this.drawConstruction();
        else if (this.stage === 3) this.drawArcade();
        else {
            if (this.stage === 2) this.drawSchool();
            else this.drawNeighborhood();
            this.createSkyMotion();
        }

        if (!this.anims.exists('punk-walk')) this.createAnimations();

        this.controls = new Controls(this);

        this.player = new Player(
            this,
            360,
            this.stage === 2 ? 590 : 545
        );
        this.player.health = this.stageStartHealth;
        this.player.specialMeter = this.stageStartSpecial;
        if (this.parkedVehicles.length) {
            this.physics.add.collider(this.player.container, this.parkedVehicles.map(vehicle => vehicle.zone));
        }

        this.enemies = [];
        this.nextEncounter = 0;
        this.victoryRemaining = 0;
        this.encounterBounds = null;
        this.boss = null;

        this.createHUD();
        this.createStreetTraffic();
        this.createBreakables();
        this.updateHUD();
        selectSoundtrack(this.stage);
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

        const gamepad = this.input.gamepad;
        if (gamepad && !this.controls.pad) {
            const showConnected = () => this.gamepadText.setText('CONTROLLER CONNECTED');
            gamepad.once('connected', showConnected);
            this.events.once('shutdown', () => gamepad.off('connected', showConnected));
        }

        this.physics.world.pause();
        this.titleElements = null;
        this.introRemaining = 0;
        if (data.skipTitle) this.showLevelIntro();
        else this.showTitleScreen();
    }

    showTitleScreen() {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;
        const art = this.add.image(width / 2, height / 2, 'title-art');
        art.setScale(Math.max(width / art.width, height / art.height));
        const name = this.add.text(82, 139, "ISAAC'S", {
            fontFamily: 'Arial Black, Arial', fontSize: '102px', fontStyle: 'bold',
            color: '#fff3dc', stroke: '#35253b', strokeThickness: 6
        });
        const subtitle = this.add.text(86, 251, 'ADVENTURE', {
            fontFamily: 'Arial Black, Arial', fontSize: '60px', fontStyle: 'bold',
            color: '#ffb950', stroke: '#35253b', strokeThickness: 5
        });
        this.titleStage = 1;
        this.titleMenuDirection = 0;
        const heading = this.add.text(84, 374, 'SELECT STAGE', {
            fontFamily: 'Arial Black, Arial', fontSize: '21px', fontStyle: 'bold', color: '#f4e9de'
        });
        this.titleStageOptions = this.stageNames.map((name, index) => {
            const label = `${index + 1}  ${name}`;
            const stage = index + 1;
            const y = 398 + index * 47;
            const button = this.add.rectangle(82, y, 385, 40, 0x263049).setOrigin(0);
            const text = this.add.text(274, y + 20, label, {
                fontFamily: 'Arial Black, Arial', fontSize: '23px', fontStyle: 'bold', color: '#f4e9de'
            }).setOrigin(0.5);
            button.setInteractive({ useHandCursor: true })
                .on('pointerover', () => this.selectTitleStage(stage))
                .on('pointerup', () => this.startSelectedStage(stage));
            return { button, text };
        });
        const controls = this.add.text(84, 642, touchMode.matches ? 'Tap a stage to play' : '↑ / ↓ or D-pad · Enter / Start / A', {
            fontFamily: 'Arial', fontSize: '20px', color: '#f4e9de'
        });
        this.titleElements = [art, name, subtitle, heading,
            ...this.titleStageOptions.flatMap(({ button, text }) => [button, text]), controls];
        this.titleElements.forEach((element, index) => element.setScrollFactor(0).setDepth(30000 + index));
        this.selectTitleStage(1);
    }

    selectTitleStage(stage) {
        this.titleStage = stage;
        this.titleStageOptions.forEach(({ button, text }, index) => {
            const selected = index + 1 === stage;
            button.setFillStyle(selected ? 0xf9b950 : 0x263049);
            button.setStrokeStyle(2, selected ? 0xffe2a3 : 0x75879a);
            text.setColor(selected ? '#242138' : '#f4e9de');
        });
    }

    startSelectedStage(stage) {
        if (stage === this.stage) this.showLevelIntro();
        else this.scene.restart({ stage, skipTitle: true });
    }

    showLevelIntro() {
        if (this.titleElements) {
            this.titleElements.forEach(element => element.destroy());
            this.titleElements = null;
        }
        if (this.introRemaining > 0) return;

        this.introRemaining = 2400;
        const width = this.cameras.main.width;
        const school = this.stage === 2;
        const panel = this.arcadePanel(width / 2 - 342, 230, 684, school ? 190 : 166, 0xffcb76);
        const stage = this.arcadeText(width / 2, 244, `STAGE ${this.stage}`, '23px', '#ffcb76').setOrigin(0.5, 0);
        const name = this.arcadeText(width / 2, 279,
            school ? 'ROBERTO G. SÁNCHEZ\nELEMENTARY SCHOOL' : this.stageNames[this.stage - 1],
            school ? '32px' : '48px').setOrigin(0.5, 0).setAlign('center');
        const objective = this.arcadeText(width / 2, school ? 372 : 348,
            [
                'GET READY · HEAD RIGHT TO CLEAR THE BLOCK →',
                'GET READY · HEAD RIGHT TO CLEAR THE CAMPUS →',
                'GET READY · BEAT THE HIGH SCORER →',
                'WATCH FOR FORKLIFTS · BEAT THE FOREMAN →',
                'DODGE THE BUMPER CARS · BEAT THE RINGMASTER →'
            ][this.stage - 1], '21px', '#bfd4e7').setOrigin(0.5, 0);
        this.introElements = [panel, stage, name, objective];
        this.introElements.forEach((element, index) => element.setScrollFactor(0).setDepth(30000 + index));
        startSoundtrack();
    }

    createAnimations() {
        for (const type of ['punk', 'skater', 'rusher', 'sprinter', 'guard', 'captain', 'rival', 'brawler', 'highscorer', 'worker', 'hardhat', 'foreman', 'jester', 'strongman', 'ringmaster']) {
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
            key: 'isaac-cross',
            frames: [
                { key: 'isaac-punch-03' },
                { key: 'isaac-punch-drive' },
                { key: 'isaac-punch-cross', duration: 40 },
                { key: 'isaac-punch-retract' },
                { key: 'isaac-punch-03' }
            ],
            frameRate: 20
        });

        this.anims.create({
            key: 'isaac-finisher',
            frames: [
                { key: 'isaac-punch-01', duration: 25 },
                { key: 'isaac-punch-drive' },
                { key: 'isaac-punch-finisher', duration: 75 },
                { key: 'isaac-punch-retract' },
                { key: 'isaac-punch-settle' }
            ],
            frameRate: 20
        });

        this.anims.create({
            key: 'isaac-standing-kick',
            frames: [
                { key: 'isaac-kick-ready', duration: 45 },
                { key: 'isaac-kick-strike', duration: 65 },
                { key: 'isaac-kick-recover', duration: 65 },
                { key: 'isaac-idle-matched-01' }
            ],
            frameRate: 16
        });

        this.anims.create({
            key: 'isaac-spin-kick',
            frames: [
                { key: 'isaac-spin-windup', duration: 60 },
                { key: 'isaac-spin-right' },
                { key: 'isaac-spin-back' },
                { key: 'isaac-spin-left' },
                { key: 'isaac-kick-recover', duration: 45 },
                { key: 'isaac-idle-matched-01' }
            ],
            frameRate: 14
        });

        this.anims.create({
            key: 'isaac-victory',
            frames: [
                { key: 'isaac-victory-ready', duration: 150 },
                { key: 'isaac-victory-jump', duration: 100 },
                { key: 'isaac-victory-land', duration: 180 },
                { key: 'isaac-victory-pose', duration: 1100 }
            ],
            frameRate: 8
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
        const spawnY = this.stage === 2 ? Math.max(y, this.schoolVehicleAisleY) : y;
        const enemy = new Enemy(this, x, spawnY, options);
        this.enemies.push(enemy);
        if (enemy.isBoss) {
            this.boss = enemy;
            this.createBossHUD();
        }
        const collider = this.physics.add.collider(
            this.player.container, enemy.container, undefined,
            () => enemy.knockdownElapsed === null
        );
        const parkingCollider = this.parkedVehicles.length ?
            this.physics.add.collider(enemy.container, this.parkedVehicles.map(vehicle => vehicle.zone)) : null;
        enemy.container.once('destroy', () => {
            if (collider.world) collider.destroy();
            if (parkingCollider?.world) parkingCollider.destroy();
        });
    }

    canEnemyAttack(attacker) {
        return !this.enemies.some(enemy =>
            enemy !== attacker && !enemy.isDead && enemy.attackElapsed !== null
        );
    }

    updateEncounters() {
        if (this.player.health <= 0 || this.enemies.some(enemy => !enemy.isDead)) return;

        if (this.encounterBounds && this.nextEncounter !== 4) this.setEncounterBoundary(null);
        const { x, y } = this.player.container;
        const lane = offset => Phaser.Math.Clamp(y + offset, this.walkTop + 20, this.walkBottom - 20);
        const quick = ['punk', 'sprinter', 'rival', 'worker', 'jester'][this.stage - 1];
        const heavy = ['skater', 'guard', 'brawler', 'hardhat', 'strongman'][this.stage - 1];
        let stopAt = null;
        switch (this.nextEncounter) {
            case 0:
                if (x < 760) return;
                this.spawnRival(1, 520, { type: quick });
                if (this.stage >= 3) this.spawnRival(-1, 590, { type: heavy });
                stopAt = 1180;
                break;
            case 1:
                if (x < 1350) return;
                this.spawnRival(-1, lane(-30), { flankSide: -1, type: quick });
                this.spawnRival(1, lane(30), { flankSide: 1, type: heavy });
                if (this.stage >= 2) this.spawnRival(1, lane(-60), { flankSide: 1, type: quick }, 160);
                stopAt = 1920;
                break;
            case 2:
                if (x < 2250) return;
                this.spawnRival(-1, lane(25), { flankSide: -1, type: heavy });
                this.spawnRival(1, lane(-38), { flankSide: 1, type: quick });
                this.spawnRival(1, lane(55), { flankSide: 1, type: heavy }, 150);
                if (this.stage >= 2) this.spawnRival(-1, lane(-55), { flankSide: -1, type: quick }, 155);
                if (this.stage >= 3) this.spawnRival(1, lane(5), { type: heavy }, 280);
                stopAt = 2830;
                break;
            case 3:
                if (x < 3100 || this.traffic.car) return;
                this.spawnRival(1, 540, { type: ['rusher', 'captain', 'highscorer', 'foreman', 'ringmaster'][this.stage - 1] });
                stopAt = 3820;
                break;
            case 4:
                this.startVictory();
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
        const camera = this.cameras.main;
        const visibleWorldWidth = right === null ? this.worldWidth :
            Math.min(this.worldWidth, Math.max(camera.width, right + 86));
        camera.setBounds(0, 0, visibleWorldWidth, this.worldHeight);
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
                landscaping.fillStyle(0x76a950).fillEllipse(tree + 5, 365, 130, 24);
                const treeKey = index % 2 === 0 ? 'tree-maple' : 'tree-oak';
                const shadeTree = this.add.image(tree, 365, treeKey)
                    .setOrigin(0.5, 1).setDepth(-81);
                const height = [220, 245, 232][index % 3];
                shadeTree.setScale(height / shadeTree.height);
                shadeTree.setFlipX(index % 4 >= 2);
            });
        }

        for (let x = 0; x < this.worldWidth; x += 100) {
            pavement.fillStyle(0xb6b1a8).fillRect(x, 387, 2, 88);
        }
        for (let x = 100; x < this.worldWidth; x += 200) {
            pavement.fillStyle(0xf2ce67).fillRoundedRect(x - 47, 568, 94, 6, 3);
        }
    }

    drawSchool() {
        const sections = ['school-campus', 'school-wing', 'school-parking'];
        const sectionWidth = this.worldWidth / sections.length;
        sections.forEach((key, index) => {
            this.add.image(index * sectionWidth, 0, key).setOrigin(0)
                .setDisplaySize(sectionWidth, 430).setDepth(-101);
        });

        // Plant shade trees across the joins in the campus panorama.
        for (let i = 1; i < sections.length; i++) {
            const x = i * sectionWidth;
            this.add.ellipse(x + 5, 394, 96, 17, 0x315b2b, 0.26).setDepth(-100);
            const tree = this.add.image(x, 396, i === 1 ? 'tree-maple' : 'tree-oak')
                .setOrigin(0.5, 1).setDepth(-100);
            tree.setScale(210 / tree.height);
        }

        const lot = this.add.graphics().setDepth(-100);
        lot.fillStyle(0xc9c3b7).fillRect(0, 430, this.worldWidth, 38);
        lot.fillStyle(0x9b9da0).fillRect(0, 468, this.worldWidth, 7);
        lot.fillStyle(0x51545b).fillRect(0, 475, this.worldWidth, 245);
        lot.fillStyle(0x74757a).fillRect(0, 475, this.worldWidth, 3);

        for (let x = 0; x < this.worldWidth; x += 100) {
            lot.lineStyle(2, 0xa5a19a, 0.65).lineBetween(x, 431, x, 467);
        }

        // Keep the drive aisle open throughout and mark the parking bays on either side.
        const bayEdges = [35, 300, 535, 780, 1005, 1280, 2180, 2455, 2730, 3005, 3280, 3555, 3830, 4105];
        for (const x of bayEdges) {
            lot.lineStyle(3, 0xe7c75f, 0.85).lineBetween(x + 28, 484, x - 32, 568);
            lot.lineBetween(x + 32, 640, x - 28, 717);
        }

        // Reserve a curbside bay for the parked school bus.
        lot.lineStyle(3, 0xe7c75f, 0.85).strokeRect(1360, 480, 800, 88);

        // Perspective-tapered zebra stripes connect the entrance to the opposite side of the lot.
        const crossingX = 646;
        for (let i = -2; i <= 2; i++) {
            const top = crossingX + i * 22;
            const bottom = crossingX + i * 30;
            lot.fillStyle(0xefeee3, 0.86).fillPoints([
                { x: top - 6, y: 482 },
                { x: top + 6, y: 482 },
                { x: bottom + 9, y: 709 },
                { x: bottom - 9, y: 709 }
            ], true);

            // Short scuffs and chips keep the paint grounded in the asphalt texture.
            for (const fraction of [0.19 + (i + 2) * 0.018, 0.55, 0.82 - (i + 2) * 0.017]) {
                const y = 482 + 227 * fraction;
                const center = top + (bottom - top) * fraction;
                lot.fillStyle(0x51545b, 0.32).fillRect(center - 3, y, 4, 2);
            }
        }
        for (let x = 350; x < this.worldWidth; x += 410) {
            lot.lineStyle(1, 0x3e4147, 0.5).lineBetween(x, 475, x + 28, 720);
        }

        this.drawParkedSchoolVehicles();
    }

    drawParkedSchoolVehicles() {
        const vehicles = [
            { key: 'parked-blue', x: 165, width: 245 },
            { key: 'parked-silver', x: 435, width: 252 },
            { key: 'parked-red', x: 865, width: 235 },
            { key: 'parked-blue', x: 1140, width: 245 },
            { key: 'school-bus', x: 1770, width: 740 },
            { key: 'parked-silver', x: 2315, width: 252 },
            { key: 'parked-red', x: 2590, width: 235 },
            { key: 'parked-blue', x: 3140, width: 245 },
            { key: 'parked-silver', x: 3415, width: 252 },
            { key: 'parked-red', x: 3690, width: 235 }
        ];
        const groundY = 559;
        const shadows = this.add.graphics().setDepth(-90);
        this.schoolVehicleAisleY = groundY + 10;

        for (const { key, x, width } of vehicles) {
            const bus = key === 'school-bus';
            const vehicle = this.add.image(x, groundY, key).setOrigin(0.5, 1).setDepth(groundY - 23);
            const scale = width / vehicle.width;
            vehicle.setDisplaySize(width, vehicle.height * scale * (bus ? 1 : 0.94));
            const contactScale = width / (bus ? 580 : 160);

            shadows.fillStyle(0x24262d, 0.33);
            if (bus) {
                shadows.fillRoundedRect(x - width * 0.45, groundY - 28 * contactScale, width * 0.9, 29 * contactScale, 8);
                shadows.fillStyle(0x17191e, 0.49)
                    .fillEllipse(x - width * 0.21, groundY - 2, 44 * contactScale, 8 * contactScale)
                    .fillEllipse(x + width * 0.39, groundY - 2, 44 * contactScale, 8 * contactScale);
            } else {
                // Follow the diagonal tire positions, rather than projecting a wide oval in front.
                shadows.fillPoints([
                    { x: x - width * 0.44, y: groundY - 9 * contactScale },
                    { x: x - width * 0.12, y: groundY - 46 * contactScale },
                    { x: x + width * 0.37, y: groundY - 48 * contactScale },
                    { x: x + width * 0.45, y: groundY - 31 * contactScale },
                    { x: x + width * 0.18, y: groundY + 1 },
                    { x: x - width * 0.37, y: groundY + 1 }
                ], true);
                shadows.fillStyle(0x17191e, 0.52)
                    .fillEllipse(x - width * 0.36, groundY - 6 * contactScale, 23 * contactScale, 7 * contactScale)
                    .fillEllipse(x + width * 0.18, groundY - 1, 23 * contactScale, 7 * contactScale)
                    .fillEllipse(x + width * 0.41, groundY - 34 * contactScale, 21 * contactScale, 6 * contactScale);
            }

            const footprintWidth = width * (bus ? 0.96 : 0.82);
            const footprintTop = 474;
            const footprintDepth = groundY - footprintTop;
            const zone = this.add.zone(x, footprintTop + footprintDepth / 2, footprintWidth, footprintDepth);
            this.physics.add.existing(zone, true);
            this.parkedVehicles.push({
                zone,
                left: x - footprintWidth / 2,
                right: x + footprintWidth / 2
            });
        }
    }

    steerAroundParkedVehicles(actor, dx, dy) {
        if (!this.parkedVehicles.length) return { x: dx, y: dy };
        const { x, y } = actor;
        const aisle = this.schoolVehicleAisleY;
        if (y >= aisle && y + dy >= aisle) return { x: dx, y: dy };

        const blocked = this.parkedVehicles.some(vehicle => {
            const left = vehicle.left - 23;
            const right = vehicle.right + 23;
            if (Math.abs(dx) < 0.01) return x > left && x < right && Math.min(y, y + dy) < aisle;
            const entry = Math.max(0, Math.min((left - x) / dx, (right - x) / dx));
            const exit = Math.min(1, Math.max((left - x) / dx, (right - x) / dx));
            return entry <= exit && Math.min(y + dy * entry, y + dy * exit) < aisle;
        });
        if (!blocked) return { x: dx, y: dy };

        // Use the open drive aisle when a car lies between a rival and Isaac.
        return y < aisle ? { x: 0, y: aisle - y + 8 } : { x: dx, y: 0 };
    }

    drawArcade() {
        const rooms = ['arcade-entrance', 'arcade-games', 'neon-arcade'];
        const roomWidth = this.worldWidth / rooms.length;
        const carpetTop = 440;
        rooms.forEach((key, index) => {
            const background = this.add.image(index * roomWidth, 0, key).setOrigin(0).setDepth(-101);
            // Trim the decorative floor from the panorama, leaving only a narrow contact strip.
            const visibleHeight = Math.round(background.height * 560 / 724);
            background.setDisplaySize(roomWidth, carpetTop * background.height / visibleHeight);
            background.setCrop(0, 0, background.width, visibleHeight);
        });

        // The structural columns now end at the same ground line as the cabinets.
        const columns = this.add.graphics().setDepth(-100);
        for (let x = roomWidth; x < this.worldWidth; x += roomWidth) {
            columns.fillStyle(0x15152f).fillRect(x - 18, 0, 36, 423);
            columns.fillStyle(0x36306b).fillRect(x - 12, 8, 24, 407);
            columns.fillStyle(0x493c7e).fillRect(x - 10, 8, 5, 407);
            columns.fillStyle(0x2b2057).fillRect(x - 24, 415, 48, 13);
            columns.fillStyle(0x53bbd9, 0.85).fillRect(x - 22, 79, 44, 4);
            columns.fillStyle(0xb745b5, 0.85).fillRect(x - 22, 86, 44, 4);
        }

        const carpetKey = 'arcade-carpet';
        if (!this.textures.exists(carpetKey)) {
            const source = this.textures.get('neon-arcade').getSourceImage();
            const stripTop = Math.round(source.height * 0.913);
            const stripHeight = Math.round(source.height * 0.077);
            const carpet = this.textures.createCanvas(carpetKey, roomWidth, 38);
            carpet.getContext().drawImage(source, 0, stripTop,
                source.width, stripHeight, 0, 0, roomWidth, 38);
            carpet.refresh();
        }
        this.add.tileSprite(0, carpetTop, this.worldWidth, this.worldHeight - carpetTop, carpetKey)
            .setOrigin(0).setDepth(-99).setTint(0x9b91b4);

    }

    drawConstruction() {
        this.drawStagePanorama('construction', 430);
        const ground = this.add.graphics().setDepth(-100);
        ground.fillStyle(0x805036).fillRect(0, 430, this.worldWidth, 290);
        ground.fillStyle(0xa2734c).fillRect(0, 465, this.worldWidth, 196);
        ground.fillStyle(0x8d5e40).fillRect(0, 661, this.worldWidth, 59);
        ground.lineStyle(4, 0xd4b77a, 0.55).lineBetween(0, 465, this.worldWidth, 465);
        ground.lineBetween(0, 661, this.worldWidth, 661);
        for (let x = 0; x < this.worldWidth; x += 31) {
            const y = 442 + (x * 17 % 269);
            ground.fillStyle(0x544c40, 0.28).fillEllipse(x, y, 5 + x % 10, 3);
            ground.fillStyle(0xc5a27b, 0.24).fillEllipse(x + 14, 445 + (x * 23 % 266), 9, 3);
        }
        for (let x = 40; x < this.worldWidth; x += 185) {
            ground.lineStyle(3, 0x4b433b, 0.2).lineBetween(x, 511, x + 58, 517);
            ground.lineBetween(x + 30, 615, x + 94, 621);
        }
    }

    drawCarnival() {
        this.drawStagePanorama('carnival', 440);
        const pavement = this.add.graphics().setDepth(-100);
        pavement.fillStyle(0x34304c).fillRect(0, 440, this.worldWidth, 280);
        pavement.fillStyle(0x403957).fillRect(0, 440, this.worldWidth, 34);
        pavement.fillStyle(0x2d2a41).fillRect(0, 660, this.worldWidth, 60);
        pavement.lineStyle(3, 0x73648c, 0.5).lineBetween(0, 474, this.worldWidth, 474);
        pavement.lineBetween(0, 660, this.worldWidth, 660);
        for (let y = 480; y < 720; y += 38) {
            for (let x = -(y % 76 === 0 ? 48 : 0); x < this.worldWidth; x += 96) {
                pavement.lineStyle(1, 0x1d1c32, 0.38).strokeRect(x, y, 96, 38);
            }
        }
        for (let x = 140; x < this.worldWidth; x += 490) {
            pavement.fillStyle(0xc74e82, 0.09).fillEllipse(x, 495, 260, 78);
            pavement.fillStyle(0x47bfd3, 0.10).fillEllipse(x + 220, 492, 205, 63);
        }
    }

    drawStagePanorama(prefix, height) {
        const width = this.worldWidth / 3;
        for (let i = 0; i < 3; i++) {
            this.add.image(i * width, 0, `${prefix}-${i + 1}`)
                .setOrigin(0).setDisplaySize(width, height).setDepth(-101);
        }
    }

    createSkyMotion() {
        this.cloudPeriod = this.cameras.main.width + 420;
        this.cloudDrift = 0;
        this.birds = [];
        this.nextFlockIn = 2300;

        const layout = [
            { x: 230, y: 67, width: 205, flip: false },
            { x: 735, y: 47, width: 160, flip: true },
            { x: 1230, y: 77, width: 245, flip: false }
        ];
        this.clouds = layout.map(({ x, y, width, flip }) => {
            const sprite = this.add.image(x, y, 'moving-cloud')
                .setScrollFactor(0).setDepth(-99).setFlipX(flip).setAlpha(0.91);
            sprite.setScale(width / sprite.width);
            return { sprite, x };
        });
    }

    updateSkyMotion(delta) {
        const camera = this.cameras.main;
        const seconds = delta / 1000;
        this.cloudDrift = (this.cloudDrift + 8 * seconds) % this.cloudPeriod;
        const offset = camera.scrollX * 0.18 + this.cloudDrift;
        const margin = 200;
        for (const cloud of this.clouds) {
            const wrapped = ((cloud.x - offset + margin) % this.cloudPeriod + this.cloudPeriod) % this.cloudPeriod;
            cloud.sprite.x = wrapped - margin;
        }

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

    createBreakables() {
        const styles = {
            3: { key: 'arcade-cabinet', width: 132, height: 200, brokenWidth: 150, brokenHeight: 145 },
            4: { key: 'construction-crate', width: 122, height: 105, brokenWidth: 135, brokenHeight: 66 },
            5: { key: 'carnival-booth', width: 182, height: 200, brokenWidth: 175, brokenHeight: 112 }
        };
        const themed = styles[this.stage];
        const style = themed || { key: 'trash-can', width: 60, height: 78, brokenWidth: 100, brokenHeight: 45 };
        const locations = themed ? [
            [650, 445], [1210, 445], [1850, 445], [2500, 445], [2970, 445]
        ] : this.stage === 2 ? [
            [735, 452], [1340, 450], [2110, 615], [2960, 450]
        ] : [
            [610, 450], [1230, 458], [2180, 450], [3010, 458]
        ];
        this.trashCans = locations.map(([x, y], index) => {
            const shadow = themed ? this.add.ellipse(x, y + 20, style.width * 0.85, 28, 0x080615, 0.55)
                .setDepth(y - 1) : null;
            const sprite = this.add.image(x, y + 23, style.key).setOrigin(0.5, 1);
            sprite.setScale(Math.min(style.width / sprite.width, style.height / sprite.height)).setDepth(y);
            return { x, y, sprite, shadow, style, broken: false, pickup: null,
                pickupKind: themed && index % 2 === 1 ? 'points' : 'health' };
        });
    }

    breakTrashCans(attackRect) {
        let brokeCan = false;
        for (const can of this.trashCans) {
            if (can.broken) continue;
            const width = can.style.key === 'trash-can' ? 52 : can.sprite.displayWidth * 0.86;
            const bounds = new Phaser.Geom.Rectangle(can.x - width / 2, can.y - 35, width, 70);
            if (!Phaser.Geom.Intersects.RectangleToRectangle(attackRect, bounds)) continue;

            can.broken = true;
            brokeCan = true;
            can.sprite.setTexture(`${can.style.key}-broken`);
            can.sprite.setScale(Math.min(can.style.brokenWidth / can.sprite.width,
                can.style.brokenHeight / can.sprite.height));
            if (can.shadow) can.shadow.setScale(1.2, 0.8);
            this.showPunchImpact(can.x, can.y - 18);

            if (can.pickupKind === 'points') {
                can.pickup = this.add.circle(can.x, can.y + 4, 15, 0xffc654)
                    .setStrokeStyle(4, 0xfff1aa).setDepth(can.y + 1);
            } else {
                const pizza = this.add.image(can.x, can.y + 4, 'health-pizza').setDepth(can.y + 1);
                pizza.setScale(42 / Math.max(pizza.width, pizza.height));
                can.pickup = pizza;
            }
        }
        return brokeCan;
    }

    updateHealthPickups(time) {
        const player = this.player;
        if (player.health <= 0) return;
        for (const can of this.trashCans) {
            if (!can.pickup) continue;
            can.pickup.y = can.y + 4 + Math.sin(time / 190) * 4;
            if ((can.pickupKind === 'health' && player.health >= player.maxHealth) || player.jumpHeight >= 30 ||
                Math.abs(player.container.x - can.x) > 35 ||
                Math.abs(player.container.y - can.y) > 34) continue;

            const points = can.pickupKind === 'points';
            const restored = Math.min(25, player.maxHealth - player.health);
            if (points) {
                this.score += 250;
                this.bonusScore += 250;
            } else player.health += restored;
            can.pickup.destroy();
            can.pickup = null;
            const text = this.add.text(can.x, can.y - 42, points ? '+250 POINTS' : `+${restored} HP`, {
                fontFamily: 'Avenir Next Condensed, Arial Black, Arial', fontSize: '24px', fontStyle: 'bold italic',
                color: points ? '#ffdf83' : '#9df49d', stroke: '#213d29', strokeThickness: 4
            }).setOrigin(0.5).setDepth(1000);
            this.tweens.add({
                targets: text, y: text.y - 25, alpha: 0,
                duration: 700, onComplete: () => text.destroy()
            });
        }
    }

    createStreetTraffic() {
        const hazards = {
            1: { texture: 'white-outback', width: 460, speed: 510, damage: 18, enemyDamage: 30, label: 'CAR COMING' },
            4: { texture: 'forklift', width: 350, speed: 395, damage: 22, enemyDamage: 36, label: 'FORKLIFT!' },
            5: { texture: 'bumper-car', width: 230, speed: 560, damage: 19, enemyDamage: 32, label: 'BUMPER CAR!' }
        };
        this.traffic = { car: null, direction: 1, wait: 8500, hitTargets: new Set(), ...hazards[this.stage] };
        const panel = this.arcadePanel(0, 0, 246, 48, 0xff7b57);
        this.trafficArrow = this.arcadeText(26, 24, '◀', '28px', '#ffca74').setOrigin(0.5);
        this.trafficLabel = this.arcadeText(139, 24, this.traffic.label || 'CAR COMING', '25px', '#fff3dc').setOrigin(0.5);
        this.trafficWarning = this.add.container(18, 626, [panel, this.trafficArrow, this.trafficLabel])
            .setScrollFactor(0, 0, true).setDepth(10005).setVisible(false);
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
            const wagon = this.add.image(0, 10, traffic.texture).setOrigin(0.5, 1);
            wagon.setScale(traffic.width / wagon.width).setFlipX(!fromLeft);
            traffic.car = this.add.container(fromLeft ? left - offscreen : right + offscreen,
                lane + 23, [shadow, wagon]).setDepth(lane + 0.5);
            traffic.hitTargets.clear();
            this.trafficWarning.setVisible(false);
            return;
        }

        const previousX = traffic.car.x;
        traffic.car.x += traffic.direction * traffic.speed * delta / 1000;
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
            player.takeDamage(traffic.damage, player.container.x - traffic.direction, false);
            camera.shake(110, 0.005);
            carHit = true;
        }

        for (const enemy of this.enemies) {
            if (enemy.isDead || enemy.knockdownElapsed !== null || !touchesBumper(enemy)) continue;
            traffic.hitTargets.add(enemy);
            const previousHealth = enemy.health;
            enemy.takeDamage(traffic.enemyDamage, enemy.container.x - traffic.direction, time);
            if (enemy.health < previousHealth) carHit = true;
        }
        if (carHit) playHitSound('hit-car', 0.74);

        if (fromLeft ? traffic.car.x > right + offscreen : traffic.car.x < left - offscreen) {
            traffic.car.destroy();
            traffic.car = null;
            traffic.direction *= -1;
            traffic.wait = Phaser.Math.Between(14000, 22000);
            const nextFromLeft = traffic.direction > 0;
            this.trafficArrow.setText(nextFromLeft ? '◀' : '▶');
            this.trafficArrow.x = nextFromLeft ? 26 : 220;
            this.trafficLabel.x = nextFromLeft ? 139 : 107;
            this.trafficWarning.x = nextFromLeft ? 18 : camera.width - 246 - 18;
        }
    }

    arcadePanel(x, y, width, height, accent, depth = 10000) {
        const points = [
            { x: 0, y: 12 }, { x: 12, y: 0 }, { x: width - 16, y: 0 },
            { x: width, y: 16 }, { x: width, y: height - 12 },
            { x: width - 12, y: height }, { x: 12, y: height }, { x: 0, y: height - 12 }
        ];
        const panel = this.add.graphics().setPosition(x, y).setScrollFactor(0).setDepth(depth);
        panel.fillStyle(0x080d18, 0.65).fillPoints(
            points.map(point => ({ x: point.x + 4, y: point.y + 5 })), true
        );
        panel.fillStyle(0x142035, 0.96).fillPoints(points, true);
        panel.lineStyle(2, 0x67778c, 0.9).strokePoints(points, true);
        panel.lineStyle(4, accent).lineBetween(13, 1, Math.min(width - 17, 94), 1);
        panel.lineStyle(3, accent).lineBetween(width - 45, height - 1, width - 13, height - 1);
        return panel;
    }

    arcadeText(x, y, text, size, color = '#fff3dc', depth = 10001) {
        return this.add.text(x, y, text, {
            fontFamily: 'Avenir Next Condensed, Arial Black, Arial', fontSize: size,
            fontStyle: 'bold', color
        }).setScrollFactor(0).setDepth(depth);
    }

    arcadeMeter(x, y, width, height, color, segments) {
        this.add.rectangle(x - 2, y - 2, width + 4, height + 4, 0x53657a)
            .setOrigin(0).setScrollFactor(0).setDepth(10001);
        this.add.rectangle(x, y, width, height, 0x091422)
            .setOrigin(0).setScrollFactor(0).setDepth(10002);
        const fill = this.add.rectangle(x, y, width, height, color)
            .setOrigin(0).setScrollFactor(0).setDepth(10003);
        const dividers = this.add.graphics().setScrollFactor(0).setDepth(10004);
        dividers.fillStyle(0x091422, 0.66);
        for (let i = 1; i < segments; i++) {
            dividers.fillRect(Math.round(x + i * width / segments) - 1, y, 3, height);
        }
        dividers.fillStyle(0xffffff, 0.22).fillRect(x, y, width, 2);
        return fill;
    }

    hudPortrait(key, crop, x, y, size, accent) {
        const portraitKey = `${key}-portrait`;
        if (!this.textures.exists(portraitKey)) {
            const [left, top, width, height] = crop;
            const portrait = this.textures.createCanvas(portraitKey, width, height);
            portrait.getContext().drawImage(this.textures.get(key).getSourceImage(),
                left, top, width, height, 0, 0, width, height);
            portrait.refresh();
        }
        this.add.rectangle(x, y, size + 6, size + 6, 0x0b1424)
            .setStrokeStyle(2, accent).setScrollFactor(0).setDepth(10001);
        this.add.image(x, y, portraitKey)
            .setDisplaySize(size, size).setScrollFactor(0).setDepth(10002);
    }

    createHUD() {
        const center = this.cameras.main.width / 2;
        this.arcadePanel(center - 118, 18, 236, 67, 0xe9ad50);
        this.arcadeText(center, 23, 'SCORE', '16px', '#ffcb76').setOrigin(0.5, 0);
        this.scoreText = this.arcadeText(center, 41, String(this.score).padStart(6, '0'), '32px')
            .setFontFamily('Menlo, Courier New, monospace').setOrigin(0.5, 0);

        this.arcadePanel(18, 18, 350, 143, 0x54d2d9);
        this.hudPortrait('isaac-idle-matched-02', [408, 455, 216, 216], 66, 66, 68, 0x54d2d9);
        this.arcadeText(112, 24, 'ISAAC', '26px');
        this.healthText = this.arcadeText(350, 46, '100', '20px', '#a3f2b9').setOrigin(1, 0);
        this.healthBar = this.arcadeMeter(112, 51, 190, 18, 0x54df8b, 10);
        this.arcadeText(112, 77, touchMode.matches ? 'SPECIAL' : 'SPECIAL    RB / I', '14px', '#bceaff');
        this.specialBar = this.arcadeMeter(112, 98, 190, 13, 0x5bb8ec, 7).setScale(0, 1);
        this.specialStatus = this.arcadeText(350, 96, '0%', '15px', '#bceaff').setOrigin(1, 0);
        this.gamepadText = this.arcadeText(32, 131,
            touchMode.matches ? 'DRAG TO THE EDGE TO RUN' : this.controls.pad ? 'CONTROLLER CONNECTED' : 'PRESS ANY CONTROLLER BUTTON',
            '14px', '#96a9c1');

        const hintBackground = this.arcadePanel(0, 0, 334, 35, 0xffcb76);
        const hintLabel = this.arcadeText(167, 17, 'DEFEAT THE RIVALS TO CONTINUE', '17px', '#fff3dc')
            .setOrigin(0.5);
        this.encounterHint = this.add.container(center - 167, 661, [hintBackground, hintLabel])
            .setScrollFactor(0, 0, true).setDepth(10005).setVisible(false);

        const pausePanel = this.arcadePanel(0, 0, 420, 148, 0x54d2d9);
        const pauseLabel = this.arcadeText(210, 20, 'PAUSED', '50px').setOrigin(0.5, 0);
        const pauseHelp = this.arcadeText(210, 98, touchMode.matches ? 'TAP RESUME' : 'PRESS START / P TO RESUME', '19px', '#bceaff')
            .setOrigin(0.5, 0);
        this.pauseText = this.add.container(center - 210, 284, [pausePanel, pauseLabel, pauseHelp])
            .setScrollFactor(0, 0, true).setDepth(20000).setVisible(false);
    }

    createBossHUD() {
        const x = this.cameras.main.width - 350 - 18;
        this.arcadePanel(x, 18, 350, 104, 0xf18a57);
        this.hudPortrait(`${this.boss.type}-idle`,
            this.boss.type === 'foreman' ? [160, 47, 165, 165] : this.boss.type === 'ringmaster' ? [175, 86, 150, 150] : this.boss.isSlammer ? [175, 52, 145, 145] : this.boss.isCaptain ? [175, 60, 140, 140] : [180, 92, 138, 138], x + 300, 67, 68, 0xf18a57);
        this.arcadeText(x + 16, 27, this.boss.displayName, '26px');
        this.bossHealthText = this.arcadeText(x + 252, 53, String(this.boss.health), '19px', '#ffb28c')
            .setOrigin(1, 0);
        this.bossHealthBar = this.arcadeMeter(x + 16, 58, 192, 19, 0xf18a57, 11);
    }

    updateHUD() {
        if (!this.player) {
            return;
        }

        this.encounterHint.setVisible(Boolean(this.nextEncounter < 5 && this.encounterBounds &&
            this.player.container.x >= this.encounterBounds.right - 125));

        const ratio =
            Phaser.Math.Clamp(
                this.player.health /
                this.player.maxHealth,
                0,
                1
            );

        this.healthBar.setScale(ratio, 1);

        this.healthText.setText(
            String(
                this.player.health
            )
        );
        this.scoreText.setText(String(this.score).padStart(6, '0'));

        const charge = this.player.specialMeter;
        this.specialBar.setScale(charge / 100, 1)
            .setFillStyle(charge === 100 ? 0xffc85e : 0x5bb8ec);
        this.specialStatus.setText(charge === 100 ? 'READY' : `${charge}%`);

        if (this.boss) {
            const bossRatio = Phaser.Math.Clamp(this.boss.health / this.boss.maxHealth, 0, 1);
            this.bossHealthBar.setScale(bossRatio, 1);
            this.bossHealthText.setText(String(this.boss.health));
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
        const spinning = this.player.isSpinning;
        const finisher = !alreadyHit && this.player.comboStep === 3;
        const standingKick = this.player.isGroundKicking;
        const damage = spinning ? 50 : finisher ? 30 : standingKick ? 25 : 20;
        const knockback = spinning ? 320 : finisher ? 250 : standingKick ? 205 : 180;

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
                    const previousHealth = enemy.health;
                    enemy.takeDamage(damage, this.player.container.x, now, knockback);
                    if (enemy.health >= previousHealth) return;
                    alreadyHit?.add(enemy);
                    if (!spinning) this.player.specialMeter = Math.min(100, this.player.specialMeter + 15);
                    landed = true;
                    this.showPunchImpact(
                        Phaser.Math.Clamp(enemy.container.x, attackRect.left, attackRect.right),
                        enemy.container.y - 20,
                        finisher || spinning
                    );
                    this.cameras.main.shake(
                        finisher || spinning ? 120 : 70,
                        finisher || spinning ? 0.008 : 0.0045
                    );
                }
            }
        );
        const brokeCan = this.breakTrashCans(attackRect);
        if (landed || brokeCan) {
            playHitSound(alreadyHit || standingKick || spinning ? 'hit-kick' : 'hit-punch');
        }
        return landed;
    }

    awardEnemyDefeat(enemy) {
        const points = { rusher: 1000, captain: 1800, sprinter: 150, guard: 200, rival: 225, brawler: 300, highscorer: 2800, worker: 300, hardhat: 400, foreman: 3800, jester: 350, strongman: 450, ringmaster: 5000 }[enemy.type] ?? 100;
        this.enemyScore += points;
        this.score += points;
        const { x, y } = enemy.container;
        const text = this.add.text(x, y - 112, `+${points}`, {
            fontFamily: 'Avenir Next Condensed, Arial Black, Arial', fontSize: enemy.isBoss ? '32px' : '25px',
            fontStyle: 'bold italic',
            color: '#ffdf83', stroke: '#302338', strokeThickness: 4
        }).setOrigin(0.5).setDepth(1000);
        this.tweens.add({
            targets: text, y: text.y - 28, alpha: 0,
            duration: 800, onComplete: () => text.destroy()
        });
    }

    startVictory() {
        this.victoryRemaining = 2300;
        this.encounterHint.setVisible(false);
        this.trafficWarning.setVisible(false);
        this.player.celebrate();
        this.physics.world.pause();
        this.victoryText = this.arcadeText(this.cameras.main.width / 2, 205,
            'VICTORY!', '62px', '#ffcb76', 10004).setOrigin(0.5)
            .setStroke('#263049', 6);
    }

    finishStage() {
        this.victoryText.destroy();
        const healthBonus = this.player.health * 10;
        this.score += healthBonus;
        this.trafficWarning.setVisible(false);
        this.updateHUD();
        const width = this.cameras.main.width;
        const bonusStage = this.stage >= 3;
        const finalStage = this.stage === this.stageNames.length;
        this.arcadePanel(width / 2 - 240, 138, 480, bonusStage ? 342 : this.stage === 2 ? 307 : 272, 0xffcb76, 10003);
        this.arcadeText(width / 2, 148, ['BLOCK CLEARED', 'CAMPUS CLEARED', 'ARCADE CLEARED', 'SITE CLEARED', 'CARNIVAL CLEARED'][this.stage - 1], '36px', '#ffcb76', 10004)
            .setOrigin(0.5, 0);
        const rows = [
            ['ENEMIES', this.enemyScore],
            ['COMBOS', this.comboScore],
            ['HEALTH BONUS', healthBonus]
        ];
        if (bonusStage) rows.push(['BONUS PICKUPS', this.bonusScore]);
        if (this.stage > 1) rows.push(['PREVIOUS SCORE', this.stageStartScore]);
        rows.push(['TOTAL SCORE', this.score]);
        rows.forEach(([label, points], index) => {
            const y = 205 + index * 35;
            const color = index === rows.length - 1 ? '#ffcb76' : '#ffffff';
            this.arcadeText(width / 2 - 200, y, label, '24px', color, 10004);
            this.arcadeText(width / 2 + 200, y, String(points), '24px', color, 10004)
                .setOrigin(1, 0);
        });
        this.arcadeText(width / 2, bonusStage ? 447 : this.stage === 2 ? 412 : 377,
            touchMode.matches ? (finalStage ? 'TAP NEW GAME' : 'TAP NEXT') : finalStage ? 'PRESS START / R FOR A NEW GAME' : `PRESS START / R FOR STAGE ${this.stage + 1}`, '18px', '#bfd4e7', 10004)
            .setOrigin(0.5, 0);
    }

    showCombo(hits) {
        const points = hits === 3 ? 75 : 25;
        this.comboScore += points;
        this.score += points;
        const { x, y } = this.player.container;
        const text = this.add.text(x, y - 130, `${hits} HIT COMBO +${points}`, {
            fontFamily: 'Avenir Next Condensed, Arial Black, Arial', fontSize: hits === 3 ? '29px' : '23px', fontStyle: 'bold italic',
            color: '#ffdf83', stroke: '#312336', strokeThickness: 5
        }).setOrigin(0.5).setDepth(1000);
        this.tweens.add({
            targets: text, y: text.y - 25, alpha: 0,
            duration: 650, onComplete: () => text.destroy()
        });
    }

    showBlock() {
        const { x, y } = this.player.container;
        const text = this.add.text(x, y - 130, 'BLOCK', {
            fontFamily: 'Avenir Next Condensed, Arial Black, Arial', fontSize: '24px', fontStyle: 'bold italic',
            color: '#bceaff', stroke: '#203548', strokeThickness: 4
        }).setOrigin(0.5).setDepth(1000);
        this.tweens.add({
            targets: text, y: text.y - 20, alpha: 0,
            duration: 450, onComplete: () => text.destroy()
        });
    }

    showSpinEffect() {
        const { x, y } = this.player.container;
        const ring = this.add.ellipse(x, y - 16, 160, 38)
            .setStrokeStyle(7, 0xffd47c, 0.95).setDepth(Math.round(y) + 1);
        this.tweens.add({
            targets: ring, scaleX: 1.9, scaleY: 2.1, alpha: 0,
            duration: 300, onComplete: () => ring.destroy()
        });
    }

    throwJugglingBall(enemy, player) {
        const x = enemy.container.x + enemy.facing * 38;
        const y = enemy.container.y;
        const dx = player.container.x - x;
        const dy = player.container.y - y;
        const distance = Math.hypot(dx, dy) || 1;
        const sprite = this.add.circle(x, y - 38, 12, 0xffcd49)
            .setStrokeStyle(3, 0xe74a8c).setDepth(y + 1);
        this.jugglingBalls.push({ sprite, x, y, vx: dx / distance * 385, vy: dy / distance * 385, elapsed: 0 });
    }

    updateJugglingBalls(delta) {
        const player = this.player;
        for (let i = this.jugglingBalls.length - 1; i >= 0; i--) {
            const ball = this.jugglingBalls[i];
            ball.elapsed += delta;
            ball.x += ball.vx * delta / 1000;
            ball.y += ball.vy * delta / 1000;
            ball.sprite.setPosition(ball.x, ball.y - 38 - Math.sin(Math.min(1, ball.elapsed / 700) * Math.PI) * 18)
                .setDepth(Math.round(ball.y) + 1);
            const nearPlayer = Math.abs(ball.x - player.container.x) <= 28 &&
                Math.abs(ball.y - player.container.y) <= 25;
            if (nearPlayer && player.jumpHeight < 35) {
                player.takeDamage(13, ball.x);
                ball.sprite.destroy();
                this.jugglingBalls.splice(i, 1);
            } else if (ball.elapsed >= 780 || ball.x < 0 || ball.x > this.worldWidth) {
                ball.sprite.destroy();
                this.jugglingBalls.splice(i, 1);
            }
        }
    }

    showSlamImpact(x, y, radius = 126) {
        const ring = this.add.ellipse(x, y, radius * 0.79, radius * 0.62, 0xff884c, 0.15)
            .setStrokeStyle(6, 0xffad66, 0.9).setDepth(Math.round(y));
        this.tweens.add({
            targets: ring, scaleX: 2.6, scaleY: 2.6, alpha: 0,
            duration: 320, onComplete: () => ring.destroy()
        });
    }

    showPunchImpact(x, y, finisher = false) {
        const flash = this.add.star(x, y, 6, finisher ? 7 : 4, finisher ? 25 : 14, 0xffdc83);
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

        if (this.titleElements) {
            const { y } = this.controls.getMovement();
            const direction = Math.abs(y) > 0.5 ? Math.sign(y) : 0;
            if (direction && direction !== this.titleMenuDirection) {
                this.selectTitleStage(Phaser.Math.Clamp(this.titleStage + direction, 1, this.titleStageOptions.length));
            }
            this.titleMenuDirection = direction;
            if (this.controls.startJustPressed()) this.startSelectedStage(this.titleStage);
            this.controls.attackJustPressed();
            this.controls.kickJustPressed();
            this.controls.specialJustPressed();
            return;
        }
        if (this.introRemaining > 0) {
            this.controls.jumpJustPressed();
            this.controls.attackJustPressed();
            this.controls.kickJustPressed();
            this.controls.specialJustPressed();
            this.controls.pauseJustPressed();
            this.introRemaining = Math.max(0, this.introRemaining - delta);
            if (this.introRemaining === 0) {
                this.introElements.forEach(element => element.destroy());
                this.physics.world.resume();
            }
            return;
        }

        const cleared = this.nextEncounter === 5;
        touchPanel.hidden = false;
        const menu = touchPanel.querySelector('[data-action="pause"]');
        const label = cleared ? (this.stage === this.stageNames.length ? 'New game' : 'Next')
            : this.isGameOver ? 'Retry' : this.isPaused ? 'Resume' : 'Pause';
        if (menu.textContent !== label) menu.textContent = label;
        const hideActions = cleared || this.isGameOver || this.isPaused;
        stick.hidden = hideActions;
        document.getElementById('actions').hidden = hideActions;
        if (hideActions) {
            this.controls.jumpJustPressed();
            this.controls.attackJustPressed();
            this.controls.kickJustPressed();
            this.controls.specialJustPressed();
        }
        const menuPressed = this.controls.pauseJustPressed(this.isGameOver || cleared);
        if (cleared) {
            if (this.victoryRemaining > 0) {
                this.victoryRemaining = Math.max(0, this.victoryRemaining - delta);
                if (this.victoryRemaining === 0) this.finishStage();
            } else if (menuPressed) {
                if (this.stage < this.stageNames.length) {
                    this.scene.restart({
                        skipTitle: true, stage: this.stage + 1, score: this.score,
                        health: Math.min(100, this.player.health + 30),
                        special: this.player.specialMeter
                    });
                } else {
                    this.scene.restart({ stage: 1 });
                }
            }
            return;
        }
        if (this.isGameOver) {
            if (menuPressed) this.scene.restart({
                skipTitle: true, stage: this.stage, score: this.stageStartScore,
                health: this.stageStartHealth, special: this.stageStartSpecial
            });
            return;
        }
        if (menuPressed) this.togglePause();

        if (this.isPaused) {
            return;
        }

        if (this.stage <= 2) this.updateSkyMotion(delta);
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
        if (this.nextEncounter === 5) {
            this.updateHUD();
            return;
        }
        if (this.traffic.texture && this.nextEncounter > 0 && this.nextEncounter < 5) this.updateStreetTraffic(time, delta);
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

        if (this.jugglingBalls.length) this.updateJugglingBalls(delta);
        this.updateHealthPickups(time);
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

        const center = this.cameras.main.width / 2;
        this.arcadePanel(center - 250, 210, 500, 184, 0xf18a57, 30000);
        this.arcadeText(center, 226, 'GAME OVER', '50px', '#ffb28c', 30001).setOrigin(0.5, 0);
        this.arcadeText(center, 301, `FINAL SCORE    ${String(this.score).padStart(6, '0')}`,
            '25px', '#ffcb76', 30001).setOrigin(0.5, 0);
        this.arcadeText(center, 352, touchMode.matches ? 'TAP RETRY' : 'PRESS START / R TO RETRY', '20px', '#bfd4e7', 30001)
            .setOrigin(0.5, 0);
    }
}
