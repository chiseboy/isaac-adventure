class Player {
    constructor(scene, x, y) {
        this.scene = scene;

        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.hurtTimeRemaining = 0;

        this.walkSpeed = 210;
        this.runSpeed = 330;
        this.facing = 1;

        this.isAttacking = false;
        this.isGroundKicking = false;
        this.isBlocking = false;
        this.specialMeter = 0;
        this.isSpinning = false;
        this.specialTargets = new Set();
        this.comboStep = 0;
        this.comboHits = 0;
        this.comboQueued = 0;
        this.comboWindowRemaining = 0;
        this.attackImpactReached = false;
        this.jumpElapsed = null;
        this.jumpHeight = 0;
        this.jumpDuration = 620;
        this.kickTimeRemaining = 0;
        this.hasJumpKicked = false;
        this.kickTargets = new Set();

        this.baseSpriteWidth = 160;
        this.baseSpriteHeight = 182;
        this.movementDisplayScale = 1.875;

        this.container = scene.add.container(x, y).setDepth(Math.round(y));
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
            if (animation.key === 'isaac-victory') {
                const airborne = frame.textureKey === 'isaac-victory-jump';
                this.shadow.setScale(airborne ? 0.75 : 1);
                this.shadow.setAlpha(airborne ? 0.18 : 0.28);
                return;
            }
            if (animation.key === 'isaac-spin-kick' && this.isSpinning &&
                ['isaac-spin-right', 'isaac-spin-back', 'isaac-spin-left'].includes(frame.textureKey)) {
                if (!this.attackImpactReached) {
                    this.attackImpactReached = true;
                    this.scene.showSpinEffect();
                }
                this.scene.tryPlayerAttack(this.specialTargets);
                return;
            }
            if (animation.key === 'isaac-standing-kick' && frame.textureKey === 'isaac-kick-strike' &&
                this.isGroundKicking && !this.attackImpactReached) {
                this.attackImpactReached = true;
                this.scene.tryPlayerAttack();
                return;
            }
            const impact = {
                'isaac-punch': 'isaac-punch-02',
                'isaac-cross': 'isaac-punch-cross',
                'isaac-finisher': 'isaac-punch-finisher'
            }[animation.key];
            if (impact && frame.textureKey === impact && !this.attackImpactReached) {
                this.attackImpactReached = true;
                if (this.scene.tryPlayerAttack()) {
                    this.comboHits++;
                    if (this.comboHits >= 2) this.scene.showCombo(this.comboHits);
                } else {
                    this.comboHits = 0;
                }
            }
        });
        this.sprite.on('animationcomplete', animation => {
            if (animation.key === 'isaac-spin-kick') {
                this.isAttacking = false;
                this.isSpinning = false;
                this.specialTargets.clear();
                return;
            }
            if (animation.key === 'isaac-standing-kick') {
                this.isAttacking = false;
                this.isGroundKicking = false;
                return;
            }
            if (!['isaac-punch', 'isaac-cross', 'isaac-finisher'].includes(animation.key)) return;
            this.isAttacking = false;
            if (this.comboStep === 3) this.resetCombo();
            else this.comboWindowRemaining = 450;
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
        if (!this.isAttacking && this.comboWindowRemaining > 0) {
            this.comboWindowRemaining = Math.max(0, this.comboWindowRemaining - delta);
            if (!this.comboWindowRemaining) this.resetCombo();
        }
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

        if (this.isAttacking && this.comboStep > 1 && !this.attackImpactReached &&
            this.jumpElapsed === null && !isMoving) {
            this.body.setVelocityX(200 * this.facing);
        }

        if (!this.isAttacking && Math.abs(movement.x) > 0.05) {
            this.facing = Math.sign(movement.x);
        }

        const jumpPressed = controls.jumpJustPressed();
        const punchPressed = controls.attackJustPressed();
        const kickPressed = controls.kickJustPressed();
        if (controls.specialJustPressed() && !this.isAttacking &&
            this.jumpElapsed === null && this.specialMeter === 100) {
            this.spinKick();
        }
        if (this.isSpinning) {
            this.body.setVelocity(0);
            this.sprite.setFlipX(this.facing < 0);
            this.container.setDepth(Math.round(this.container.y));
            return;
        }
        const blocking = controls.isBlocking() && this.jumpElapsed === null && !this.isAttacking;
        if (blocking) {
            if (!this.isBlocking) {
                this.resetCombo();
                this.sprite.anims.stop();
                this.sprite.setTexture('isaac-block');
            }
            this.isBlocking = true;
            this.body.setVelocity(0);
            this.sprite.setFlipX(this.facing < 0);
            this.container.setDepth(Math.round(this.container.y));
            return;
        }
        this.isBlocking = false;

        if (jumpPressed && this.jumpElapsed === null && !this.isAttacking) {
            this.resetCombo();
            this.jumpElapsed = 0;
            this.hasJumpKicked = false;
            this.sprite.anims.stop();
            this.sprite.setTexture('isaac-jump');
        }

        if (kickPressed && !this.isAttacking) {
            if (this.jumpElapsed === null) this.standingKick();
            else this.jumpKick();
        } else if (punchPressed || (this.comboQueued && !this.isAttacking)) {
            if (this.jumpElapsed === null) {
                this.attack();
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

    standingKick() {
        this.resetCombo();
        this.isGroundKicking = true;
        this.isAttacking = true;
        this.sprite.anims.timeScale = 1;
        this.sprite.play('isaac-standing-kick');
    }

    spinKick() {
        this.resetCombo();
        this.specialMeter = 0;
        this.specialTargets.clear();
        this.isSpinning = true;
        this.isBlocking = false;
        this.isAttacking = true;
        this.sprite.anims.timeScale = 1;
        this.sprite.play('isaac-spin-kick');
    }

    celebrate() {
        this.resetCombo();
        this.resetJump();
        this.hurtTimeRemaining = 0;
        this.isGroundKicking = false;
        this.isSpinning = false;
        this.isBlocking = false;
        this.specialTargets.clear();
        this.body.setVelocity(0);
        this.sprite.setFlipX(false);
        this.sprite.setAngle(0);
        this.sprite.anims.timeScale = 1;
        this.sprite.play('isaac-victory');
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

    attack() {
        if (this.isGroundKicking) return;
        if (this.isAttacking) {
            this.comboQueued = Math.min(3 - this.comboStep, this.comboQueued + 1);
            return;
        }

        this.comboStep++;
        this.comboQueued = Math.max(0, this.comboQueued - 1);
        this.comboWindowRemaining = 0;
        this.attackImpactReached = false;
        this.isAttacking = true;

        this.sprite.anims.timeScale = 1;
        this.sprite.play(['isaac-punch', 'isaac-cross', 'isaac-finisher'][this.comboStep - 1]);
    }

    resetCombo() {
        this.comboStep = 0;
        this.comboHits = 0;
        this.comboQueued = 0;
        this.comboWindowRemaining = 0;
        this.attackImpactReached = false;
    }

    takeDamage(amount, fromX, blockable = true) {
        if (this.health <= 0) {
            return;
        }
        if (this.isSpinning && blockable) return;

        if (blockable && this.isBlocking && (fromX - this.container.x) * this.facing >= 0) {
            amount = Math.max(1, Math.ceil(amount * 0.2));
            if (this.health > amount) {
                this.health -= amount;
                playHitSound('hit-punch', 0.32);
                this.scene.showBlock();
                return;
            }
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
        this.isBlocking = false;
        this.isGroundKicking = false;
        this.isSpinning = false;
        this.specialTargets.clear();
        this.resetCombo();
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
        if (this.isSpinning) {
            return new Phaser.Geom.Rectangle(this.container.x - 145, this.container.y - 50, 290, 100);
        }
        // Match the horizontal reach of each pose on the ground plane.
        const reach = this.isGroundKicking ? 110 :
            this.kickTimeRemaining > 0 ? 90 : [103, 103, 84, 94][this.comboStep];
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
