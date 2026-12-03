class Player {
    constructor(scene, x, y) {
        this.scene = scene;

        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.hurtTimeRemaining = 0;

        this.walkSpeed = 210;
        this.runSpeed = 330;
        this.facing = 1;

        this.attackCooldown = 350;
        this.lastAttackTime = -9999;
        this.isAttacking = false;
        this.jumpElapsed = null;
        this.jumpHeight = 0;
        this.jumpDuration = 620;
        this.kickTimeRemaining = 0;
        this.hasJumpKicked = false;
        this.kickTargets = new Set();

        this.baseSpriteWidth = 160;
        this.baseSpriteHeight = 182;
        this.movementDisplayScale = 1.875;

        this.container = scene.add.container(x, y);
        this.container.setSize(52, 90);

        // Idle, walk, and punch sprites share a rendered foot baseline at y = 23.
        this.shadow = scene.add.ellipse(
            0,
            23,
            68,
            15,
            0x000000,
            0.28
        );

        this.sprite = scene.add.sprite(
            0,
            6,
            'isaac-idle-matched-01'
        );

        this.sprite.setOrigin(0.5, 0.88);

        this.sprite.setDisplaySize(
            this.baseSpriteWidth * this.movementDisplayScale,
            this.baseSpriteHeight * this.movementDisplayScale
        );

        this.sprite.on('animationupdate', (animation, frame) => {
            if (animation.key === 'isaac-punch' && frame.textureKey === 'isaac-punch-02') {
                this.scene.tryPlayerAttack();
            }
        });
        this.sprite.on('animationcomplete-isaac-punch', () => {
            this.isAttacking = false;
        });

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

    update(controls, time, delta) {
        if (this.health <= 0) {
            this.body.setVelocity(0);
            return;
        }

        this.updateJump(delta);
        if (this.hurtTimeRemaining > 0) {
            this.hurtTimeRemaining = Math.max(0, this.hurtTimeRemaining - delta);
            this.container.setDepth(Math.round(this.container.y));
            if (this.hurtTimeRemaining > 0) return;
            if (this.jumpElapsed !== null) this.sprite.setTexture('isaac-jump');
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

        if (!this.isAttacking && Math.abs(movement.x) > 0.05) {
            this.facing = Math.sign(movement.x);
        }

        if (controls.jumpJustPressed() && this.jumpElapsed === null && !this.isAttacking) {
            this.jumpElapsed = 0;
            this.hasJumpKicked = false;
            this.sprite.anims.stop();
            this.sprite.setTexture('isaac-jump');
        }

        if (controls.attackJustPressed()) {
            if (this.jumpElapsed === null) {
                this.attack(time);
            } else {
                this.jumpKick();
            }
        }

        this.sprite.setFlipX(
            this.facing < 0
        );

        if (this.kickTimeRemaining > 0) {
            this.scene.tryPlayerAttack(this.kickTargets);
        }

        if (!this.isAttacking && this.jumpElapsed === null) {
            this.updateMovementAnimation(
                isMoving,
                isRunning
            );
        }

        this.container.setDepth(
            Math.round(this.container.y)
        );
    }

    updateJump(delta) {
        if (this.jumpElapsed === null) return;

        this.jumpElapsed += delta;
        if (this.jumpElapsed >= this.jumpDuration) {
            this.resetJump();
            return;
        }

        const progress = this.jumpElapsed / this.jumpDuration;
        this.jumpHeight = 72 * 4 * progress * (1 - progress);
        this.sprite.y = 6 - this.jumpHeight;
        this.shadow.setScale(1 - this.jumpHeight / 240);
        this.shadow.setAlpha(0.28 - this.jumpHeight / 480);

        if (this.kickTimeRemaining > 0) {
            this.kickTimeRemaining = Math.max(0, this.kickTimeRemaining - delta);
            if (this.kickTimeRemaining === 0) {
                this.isAttacking = false;
                this.sprite.setTexture('isaac-jump');
            }
        }
    }

    resetJump() {
        this.jumpElapsed = null;
        this.jumpHeight = 0;
        this.kickTimeRemaining = 0;
        this.kickTargets.clear();
        this.isAttacking = false;
        this.sprite.y = 6;
        this.shadow.setScale(1);
        this.shadow.setAlpha(0.28);
    }

    jumpKick() {
        if (this.hasJumpKicked) return;

        this.hasJumpKicked = true;
        this.isAttacking = true;
        this.kickTimeRemaining = 175;
        this.sprite.setTexture('isaac-jump-kick');
    }

    updateMovementAnimation(
        isMoving,
        isRunning
    ) {
        const animation = isMoving ? 'isaac-walk' : 'isaac-idle-breathe';

        if (
            !this.sprite.anims.isPlaying ||
            this.sprite.anims.currentAnim?.key !== animation
        ) {
            this.sprite.play(animation);
        }

        this.sprite.anims.timeScale = isMoving && isRunning ? 1.5 : 1;

        this.sprite.setDisplaySize(
            this.baseSpriteWidth * this.movementDisplayScale,
            this.baseSpriteHeight * this.movementDisplayScale
        );

        this.sprite.y = 6;
        this.sprite.setAngle(0);
    }

    attack(time) {
        if (
            this.isAttacking ||
            time - this.lastAttackTime <
            this.attackCooldown
        ) {
            return;
        }

        this.lastAttackTime = time;
        this.isAttacking = true;

        this.sprite.anims.timeScale = 1;
        this.sprite.play('isaac-punch');
    }

    takeDamage(amount, fromX) {
        if (this.health <= 0) {
            return;
        }

        this.health = Math.max(
            0,
            this.health - amount
        );
        playHitSound('hit-isaac', 0.78);

        const knockDirection =
            this.container.x >= fromX
                ? 1
                : -1;

        this.hurtTimeRemaining = 240;
        this.isAttacking = false;
        this.kickTimeRemaining = 0;
        this.kickTargets.clear();
        this.body.setVelocity(160 * knockDirection, 0);
        if (this.sprite.anims.isPlaying) this.sprite.anims.stop();
        this.sprite.setTexture('isaac-hurt');

        if (this.health <= 0) {
            this.resetJump();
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
        // Match the horizontal reach of each pose on the ground plane.
        const reach = this.kickTimeRemaining > 0 ? 90 : 103;
        const nearEdge = 22;
        const x =
            this.container.x + (this.facing > 0 ? nearEdge : -reach);

        const y =
            this.container.y -
            34;

        return new Phaser.Geom.Rectangle(
            x,
            y,
            reach - nearEdge,
            70
        );
    }
}
