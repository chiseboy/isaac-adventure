class Enemy {
    constructor(scene, x, y, { type = 'punk', flankSide = 0 } = {}) {
        this.scene = scene;
        this.type = type;
        this.isCharger = type === 'rusher';
        this.flankSide = flankSide;

        this.maxHealth = this.isCharger ? 220 : 120;
        this.health = this.maxHealth;
        this.knockdownsLeft = this.isCharger ? 3 : 1;
        this.knockdownHealthStep = this.maxHealth / (this.knockdownsLeft + 1);
        this.knockdownElapsed = null;
        this.knockdownDuration = this.isCharger ? 1320 : 950;

        this.speed = 100;
        this.attackRange = 66;
        this.attackCooldown = this.isCharger ? 1500 : 900;
        this.lastAttackTime = -9999;
        this.attackElapsed = null;
        this.attackWindup = this.isCharger ? 560 : 320;
        this.attackDuration = this.isCharger ? 1280 : 510;
        this.chargeDuration = 340;
        this.attackConnected = false;
        this.facing = -1;

        this.isDead = false;
        this.invulnerableUntil = 0;

        this.container = scene.add.container(x, y);
        this.container.setSize(50, 86);

        this.shadow = scene.add.ellipse(0, 38, 56, 17, 0x000000, 0.25);

        this.sprite = scene.add.sprite(0, 38, `${type}-idle`);
        this.sprite.setOrigin(0.5, 468 / 512);
        this.sprite.setDisplaySize(240, 240);
        this.sprite.setFlipX(true);

        this.label = scene.add.text(0, -142, type.toUpperCase(), {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd9d9',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.container.add([
            this.shadow,
            this.sprite,
            this.label
        ]);

        scene.physics.add.existing(this.container);

        this.body = this.container.body;
        this.body.setSize(40, 32);
        this.body.setOffset(5, 45);
        // Entrances at either street end may start beyond the physics boundary.
        this.enteringFromOutside = x < 40 ? 1 : x > scene.worldWidth - 40 ? -1 : 0;
        this.body.setCollideWorldBounds(!this.enteringFromOutside);
    }

    update(player, time, delta) {
        if (this.isDead || !player || player.health <= 0) {
            this.body.setVelocity(0);
            return;
        }

        this.container.setDepth(Math.round(this.container.y));
        if (this.knockdownElapsed !== null) {
            this.updateKnockdown(delta);
            return;
        }
        if (time < this.invulnerableUntil) return;

        if (this.enteringFromOutside) {
            const x = this.container.x;
            if (x < 40 || x > this.scene.worldWidth - 40) {
                this.facing = this.enteringFromOutside;
                this.sprite.setFlipX(this.facing < 0);
                this.moveToward(this.facing, 0);
                return;
            }
            this.enteringFromOutside = 0;
            this.body.setCollideWorldBounds(true);
        }

        const dx = player.container.x - this.container.x;
        const dy = player.container.y - this.container.y;
        const distance = Math.hypot(dx, dy * 1.25);

        if (this.attackElapsed !== null) {
            this.updateAttack(player, delta, dx, dy, distance);
            return;
        }

        if (Math.abs(dx) > 4) {
            this.facing = Math.sign(dx);
            this.sprite.setFlipX(this.facing < 0);
        }

        const flankX = player.container.x + this.flankSide * 56;
        if (this.flankSide && flankX > 35 && flankX < this.scene.worldWidth - 35 &&
            dx * this.flankSide > -12) {
            const laneY = Phaser.Math.Clamp(
                player.container.y + (player.container.y < 530 ? 65 : -65),
                this.scene.walkTop + 20, this.scene.walkBottom - 20
            );
            this.moveToward(flankX - this.container.x, laneY - this.container.y);
            return;
        }

        const ready = player.jumpHeight < 34 && time - this.lastAttackTime >= this.attackCooldown;
        const chargeLane = this.isCharger && Math.abs(dx) <= 215 && Math.abs(dy) <= 24;
        if (ready && (this.isCharger ? chargeLane : distance <= this.attackRange) &&
            this.scene.canEnemyAttack(this)) {
            this.body.setVelocity(0);
            this.lastAttackTime = time;
            this.attackElapsed = 0;
            this.attackConnected = false;
            this.setPose('windup');
        } else if (this.isCharger ? !chargeLane : distance > this.attackRange) {
            this.moveToward(dx, dy);
        } else {
            this.body.setVelocity(0);
            this.setPose('idle');
        }
    }

    moveToward(dx, dy) {
        const length = Math.hypot(dx, dy) || 1;
        const speed = this.enteringFromOutside || length > 260 ? 230 : this.speed;
        this.body.setVelocity(dx / length * speed, dy / length * speed * 0.72);
        if (!this.sprite.anims.isPlaying) this.sprite.play(`${this.type}-walk`);
        this.sprite.anims.timeScale = speed > this.speed ? 1.65 : 1;
    }

    updateAttack(player, delta, dx, dy, distance) {
        const previous = this.attackElapsed;
        this.attackElapsed += delta;
        const startedStrike = previous < this.attackWindup && this.attackElapsed >= this.attackWindup;
        const charging = this.isCharger && this.attackElapsed >= this.attackWindup &&
            this.attackElapsed < this.attackWindup + this.chargeDuration;

        if (startedStrike) this.setPose('strike');
        if (this.isCharger && this.attackElapsed >= this.attackWindup) {
            this.body.setVelocity(charging ? 490 * this.facing : 0, 0);
            if (!charging) this.setPose('idle');
        }

        const inRange = this.isCharger ? Math.abs(dx) <= 65 && Math.abs(dy) <= 28 :
            distance <= this.attackRange;
        if ((this.isCharger ? charging : startedStrike) && !this.attackConnected &&
            inRange && dx * this.facing >= -12 && player.jumpHeight < 34) {
            this.attackConnected = true;
            player.takeDamage(10, this.container.x);
            this.scene.cameras.main.shake(80, 0.0025);
            this.scene.updateHUD();
        }

        if (this.attackElapsed >= this.attackDuration) {
            this.attackElapsed = null;
            this.setPose('idle');
        }
    }

    setPose(pose) {
        const key = `${this.type}-${pose}`;
        if (this.sprite.anims.isPlaying) this.sprite.anims.stop();
        if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    }

    takeDamage(amount, fromX, time, knockback = 180) {
        if (this.isDead || this.knockdownElapsed !== null || time < this.invulnerableUntil) {
            return;
        }

        this.invulnerableUntil = time + 180;
        this.health = Math.max(0, this.health - amount);
        this.attackElapsed = null;

        const knockDirection = this.container.x >= fromX ? 1 : -1;

        this.body.setVelocity(knockback * knockDirection, 0);

        this.setPose('hurt');
        this.sprite.setTint(0xff9292);

        this.scene.time.delayedCall(120, () => {
            if (!this.isDead) {
                this.sprite.clearTint();
            }
        });

        if (this.health <= 0) {
            this.die();
        } else if (this.knockdownsLeft > 0 &&
            this.health <= this.knockdownsLeft * this.knockdownHealthStep) {
            this.knockdownsLeft--;
            this.knockdownElapsed = 0;
            this.fallDirection = knockDirection;
            this.label.setVisible(false);
        }
    }

    updateKnockdown(delta) {
        this.knockdownElapsed += delta;
        const elapsed = this.knockdownElapsed;
        const tilt = Math.max(0, Math.min(elapsed / 145, (this.knockdownDuration - elapsed) / 245, 1));

        if (elapsed >= 145) this.body.setVelocity(0);
        this.sprite.setAngle(85 * this.fallDirection * tilt);
        this.shadow.x = 58 * this.fallDirection * tilt;
        this.shadow.setScale(1 + 0.85 * tilt, 1);

        if (elapsed >= this.knockdownDuration) {
            this.knockdownElapsed = null;
            this.label.setVisible(true);
            this.setPose('idle');
        }
    }

    die() {
        if (this.isDead) return;
        this.isDead = true;
        this.scene.awardEnemyDefeat(this);
        this.body.setVelocity(0);
        this.body.enable = false;

        this.label.setText('KO');
        this.sprite.setTint(0x8b7180);
        this.sprite.setAngle(-75 * this.facing);

        this.scene.tweens.add({
            targets: this.container,
            alpha: 0,
            y: this.container.y + 20,
            duration: 700,
            delay: 250,
            onComplete: () => {
                this.container.destroy();
            }
        });
    }
}
