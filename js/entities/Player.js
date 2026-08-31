class Player {
    constructor(scene, x, y) {
        this.scene = scene;

        this.maxHealth = 100;
        this.health = this.maxHealth;

        this.walkSpeed = 210;
        this.runSpeed = 330;
        this.facing = 1;

        this.attackCooldown = 350;
        this.lastAttackTime = -9999;
        this.attackDuration = 120;
        this.isAttacking = false;

        this.baseSpriteWidth = 160;
        this.baseSpriteHeight = 182;

        this.container = scene.add.container(x, y);
        this.container.setSize(52, 90);

        this.shadow = scene.add.ellipse(
            0,
            42,
            92,
            25,
            0x000000,
            0.28
        );

        this.sprite = scene.add.image(
            0,
            6,
            'isaac-idle'
        );

        this.sprite.setOrigin(0.5, 0.88);

        this.sprite.setDisplaySize(
            this.baseSpriteWidth,
            this.baseSpriteHeight
        );

        this.container.add([
            this.shadow,
            this.sprite
        ]);

        scene.physics.add.existing(this.container);

        this.body = this.container.body;

        this.body.setSize(
            42,
            34
        );

        this.body.setOffset(
            5,
            46
        );

        this.body.setCollideWorldBounds(true);
    }

    update(controls, time) {
        if (this.health <= 0) {
            this.body.setVelocity(0);
            return;
        }

        const movement = controls.getMovement();

        const isMoving =
            Math.abs(movement.x) > 0.05 ||
            Math.abs(movement.y) > 0.05;

        const isRunning = controls.isRunning();

        const speed = isRunning
            ? this.runSpeed
            : this.walkSpeed;

        this.body.setVelocity(
            movement.x * speed,
            movement.y * speed * 0.72
        );

        if (movement.x < -0.05) {
            this.facing = -1;
        }

        if (movement.x > 0.05) {
            this.facing = 1;
        }

        if (controls.attackJustPressed()) {
            this.attack(time);
        }

        this.sprite.setFlipX(
            this.facing < 0
        );

        if (!this.isAttacking) {
            this.updateMovementAnimation(
                time,
                isMoving,
                isRunning
            );
        }

        this.container.setDepth(
            Math.round(this.container.y)
        );
    }

    updateMovementAnimation(
        time,
        isMoving,
        isRunning
    ) {
        if (!isMoving) {
            this.sprite.setAngle(0);

            this.sprite.y = 6;

            this.sprite.setDisplaySize(
                this.baseSpriteWidth,
                this.baseSpriteHeight
            );

            this.shadow.setScale(
                1,
                1
            );

            return;
        }

        const speedMultiplier = isRunning
            ? 1.65
            : 1;

        const phase =
            time *
            0.012 *
            speedMultiplier;

        const bobAmount = isRunning
            ? 5
            : 3;

        const swayAmount = isRunning
            ? 3.5
            : 2;

        this.sprite.y =
            6 +
            (
                Math.sin(phase * 2) *
                bobAmount
            );

        this.sprite.setAngle(
            Math.sin(phase) *
            swayAmount
        );

        const squash =
            1 +
            (
                Math.sin(phase * 2) *
                0.018
            );

        this.sprite.setDisplaySize(
            this.baseSpriteWidth *
            (2 - squash),

            this.baseSpriteHeight *
            squash
        );

        const shadowScale =
            1 -
            (
                Math.sin(phase * 2) *
                0.06
            );

        this.shadow.setScale(
            shadowScale,
            1
        );
    }

    attack(time) {
        if (
            time - this.lastAttackTime <
            this.attackCooldown
        ) {
            return;
        }

        this.lastAttackTime = time;

        this.isAttacking = true;

        this.sprite.setAngle(
            -4 * this.facing
        );

        this.sprite.setDisplaySize(
            this.baseSpriteWidth * 1.045,
            this.baseSpriteHeight * 0.985
        );

        this.scene.time.delayedCall(
            this.attackDuration,
            () => {
                this.isAttacking = false;

                this.sprite.setAngle(0);

                this.sprite.setDisplaySize(
                    this.baseSpriteWidth,
                    this.baseSpriteHeight
                );
            }
        );

        this.scene.tryPlayerAttack();
    }

    takeDamage(amount, fromX) {
        if (this.health <= 0) {
            return;
        }

        this.health = Math.max(
            0,
            this.health - amount
        );

        const knockDirection =
            this.container.x >= fromX
                ? 1
                : -1;

        this.body.setVelocityX(
            240 * knockDirection
        );

        this.sprite.setTint(
            0xff7777
        );

        this.scene.time.delayedCall(
            130,
            () => {
                if (this.health > 0) {
                    this.sprite.clearTint();
                }
            }
        );

        if (this.health <= 0) {
            this.body.setVelocity(0);

            this.sprite.setTint(
                0x666666
            );

            this.sprite.setAngle(
                90 * this.facing
            );
        }
    }

    getAttackRect() {
        const x =
            this.container.x +
            (this.facing * 52) -
            30;

        const y =
            this.container.y -
            34;

        return new Phaser.Geom.Rectangle(
            x,
            y,
            60,
            70
        );
    }
}