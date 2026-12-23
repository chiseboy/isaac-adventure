class Enemy {
    constructor(scene, x, y, { type = 'punk', flankSide = 0 } = {}) {
        this.scene = scene;
        this.type = type;
        this.isCaptain = type === 'captain';
        this.isRingmaster = type === 'ringmaster';
        this.isForeman = type === 'foreman';
        this.isCharger = type === 'rusher' || this.isCaptain || this.isRingmaster;
        this.isSlammer = type === 'highscorer' || this.isForeman;
        this.isBoss = this.isCharger || this.isSlammer;
        this.displayName = { highscorer: 'HIGH SCORER', foreman: 'THE FOREMAN', ringmaster: 'RINGMASTER' }[type] ?? type.toUpperCase();
        this.flankSide = flankSide;

        this.maxHealth = { rusher: 220, captain: 340, guard: 160, rival: 145, brawler: 200, highscorer: 460, worker: 190, hardhat: 240, foreman: 580, jester: 165, strongman: 250, ringmaster: 680 }[type] ?? 120;
        this.health = this.maxHealth;
        this.knockdownsLeft = this.isForeman || this.isRingmaster ? 6 : this.isSlammer ? 5 : this.isCaptain ? 4 : this.isCharger ? 3 : ['worker', 'hardhat', 'strongman'].includes(type) ? 2 : 1;
        this.knockdownHealthStep = this.maxHealth / (this.knockdownsLeft + 1);
        this.knockdownElapsed = null;
        this.knockdownDuration = this.isBoss ? 1320 : 950;

        this.speed = { sprinter: 138, guard: 82, captain: 118, rival: 158, brawler: 90, highscorer: 130, worker: 105, hardhat: 76, foreman: 108, jester: 175, strongman: 88, ringmaster: 155 }[type] ?? 100;
        this.attackRange = type === 'jester' ? 162 : this.isForeman ? 145 : this.isSlammer ? 126 : ['worker', 'hardhat', 'strongman'].includes(type) ? 78 : 66;
        this.attackCooldown = { rusher: 1500, captain: 1350, sprinter: 780, guard: 1100, rival: 640, brawler: 1020, highscorer: 1800, worker: 930, hardhat: 1100, foreman: 2100, jester: 560, strongman: 1000, ringmaster: 1400 }[type] ?? 900;
        this.attackDamage = { captain: 16, guard: 14, rival: 12, brawler: 18, highscorer: 21, worker: 15, hardhat: 20, foreman: 24, jester: 13, strongman: 20, ringmaster: 20 }[type] ?? 10;
        this.lastAttackTime = -9999;
        this.attackElapsed = null;
        this.attackWindup = { rusher: 560, captain: 480, sprinter: 250, guard: 420, rival: 210, brawler: 390, highscorer: 650, worker: 320, hardhat: 430, foreman: 780, jester: 290, strongman: 390, ringmaster: 380 }[type] ?? 320;
        this.attackDuration = { rusher: 1280, captain: 1280, sprinter: 435, guard: 650, rival: 400, brawler: 670, highscorer: 1250, worker: 620, hardhat: 710, foreman: 1420, jester: 525, strongman: 660, ringmaster: 1350 }[type] ?? 510;
        this.chargeDuration = this.isRingmaster ? 310 : this.isCaptain ? 380 : 340;
        this.chargeSpeed = this.isRingmaster ? 710 : this.isCaptain ? 580 : 490;
        this.doubleCharge = false;
        this.slamStrikes = 1;
        this.ringmasterPasses = 2;
        this.retreatRemaining = 0;
        this.attackConnected = false;
        this.facing = -1;

        this.isDead = false;
        this.invulnerableUntil = 0;

        this.container = scene.add.container(x, y).setDepth(Math.round(y));
        this.container.setSize(50, 86);

        this.shadow = scene.add.ellipse(0, 38, 56, 17, 0x000000, 0.25);

        this.sprite = scene.add.sprite(0, 38, `${type}-idle`, "__BASE");
        this.sprite.setOrigin(0.5, 468 / 512);
        this.normalSize = { worker: 265, hardhat: 285, foreman: 310, strongman: 280, ringmaster: 280, highscorer: 265 }[type] ?? 240;
        this.sprite.setDisplaySize(this.normalSize, this.normalSize);
        this.sprite.setFlipX(true);

        const labelY = this.normalSize > 240 ? Math.round(30 - this.normalSize * 0.82) : this.isCaptain ? -165 : -142;
        this.label = scene.add.text(0, labelY, this.displayName, {
            fontFamily: 'Avenir Next Condensed, Arial Black, Arial',
            fontSize: '16px',
            fontStyle: 'bold italic',
            color: '#ffcf9b',
            stroke: '#142035',
            strokeThickness: 4
        }).setOrigin(0.5);

        if (this.isSlammer) {
            this.slamWarning = scene.add.ellipse(0, 38, this.attackRange * 2, this.attackRange * 1.6, 0xff466e, 0.22)
                .setStrokeStyle(3, 0xffb075, 0.95).setVisible(false);
            this.container.add(this.slamWarning);
        }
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
        if (this.retreatRemaining > 0) {
            this.retreatRemaining = Math.max(0, this.retreatRemaining - delta);
            this.body.setVelocity(this.retreatRemaining > 0 ? -this.facing * 245 : 0, 0);
            return;
        }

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
            if (this.isSlammer) this.updateSlamAttack(player, delta, distance);
            else if (this.isRingmaster) this.updateRingmasterAttack(player, delta, dx, dy);
            else this.updateAttack(player, delta, dx, dy, distance);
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
        const chargeLane = this.isCharger && Math.abs(dx) <= (this.isRingmaster ? 295 : this.isCaptain ? 260 : 215) &&
            Math.abs(dy) <= 24;
        if (ready && (this.isCharger ? chargeLane : distance <= this.attackRange) &&
            this.scene.canEnemyAttack(this)) {
            this.body.setVelocity(0);
            this.lastAttackTime = time;
            this.attackElapsed = 0;
            this.attackConnected = false;
            this.doubleCharge = this.isCaptain && this.health <= this.maxHealth / 2;
            const secondPhase = this.health <= this.maxHealth / 2;
            this.slamStrikes = this.isForeman ? (secondPhase ? 3 : 2) : (secondPhase ? 2 : 1);
            this.ringmasterPasses = secondPhase ? 3 : 2;
            this.slamWarning?.setVisible(true);
            this.setPose('windup');
        } else if (this.isCharger ? !chargeLane : distance > this.attackRange) {
            this.moveToward(dx, dy);
        } else {
            this.body.setVelocity(0);
            this.setPose('idle');
        }
    }

    moveToward(dx, dy) {
        if (this.scene.stage === 2 && !this.enteringFromOutside) {
            const route = this.scene.steerAroundParkedVehicles(this.container, dx, dy);
            dx = route.x;
            dy = route.y;
        }
        const length = Math.hypot(dx, dy) || 1;
        const speed = this.enteringFromOutside || length > 260 ? 230 : this.speed;
        this.body.setVelocity(dx / length * speed, dy / length * speed * 0.72);
        if (!this.sprite.anims.isPlaying) this.sprite.play(`${this.type}-walk`);
        this.sprite.anims.timeScale = speed > this.speed ? 1.65 : 1;
    }

    updateAttack(player, delta, dx, dy, distance) {
        const previous = this.attackElapsed;
        this.attackElapsed += delta;
        let startedStrike = previous < this.attackWindup && this.attackElapsed >= this.attackWindup;
        const firstEnd = this.attackWindup + this.chargeDuration;
        const secondStart = firstEnd + 340;
        const secondEnd = secondStart + this.chargeDuration;
        const secondWindup = this.doubleCharge && this.attackElapsed >= firstEnd && this.attackElapsed < secondStart;
        const secondCharging = this.doubleCharge && this.attackElapsed >= secondStart && this.attackElapsed < secondEnd;
        const charging = this.isCharger && ((this.attackElapsed >= this.attackWindup &&
            this.attackElapsed < firstEnd) || secondCharging);
        if (this.doubleCharge && previous < firstEnd && this.attackElapsed >= firstEnd) {
            this.facing = Math.sign(dx) || this.facing;
            this.sprite.setFlipX(this.facing < 0);
        }
        if (this.doubleCharge && previous < secondStart && this.attackElapsed >= secondStart) {
            this.attackConnected = false;
            startedStrike = true;
        }

        if (startedStrike) {
            this.setPose('strike');
            if (this.type === 'jester') this.scene.throwJugglingBall(this, player);
        }
        if (this.isCharger && this.attackElapsed >= this.attackWindup) {
            this.body.setVelocity(charging ? this.chargeSpeed * this.facing : 0, 0);
            if (!charging) this.setPose(secondWindup ? 'windup' : 'idle');
        }

        const inRange = this.isCharger ? Math.abs(dx) <= 65 && Math.abs(dy) <= 28 :
            distance <= this.attackRange;
        if (this.type !== 'jester' && (this.isCharger ? charging : startedStrike) && !this.attackConnected &&
            inRange && dx * this.facing >= -12 && player.jumpHeight < 34) {
            this.attackConnected = true;
            player.takeDamage(this.attackDamage, this.container.x);
            this.scene.cameras.main.shake(80, 0.0025);
            this.scene.updateHUD();
        }

        const duration = this.doubleCharge ? secondEnd + 400 : this.attackDuration;
        if (this.attackElapsed >= duration) {
            this.attackElapsed = null;
            this.setPose('idle');
        }
    }

    updateSlamAttack(player, delta, distance) {
        const previous = this.attackElapsed;
        this.attackElapsed += delta;
        const elapsed = this.attackElapsed;
        const interval = 650;

        for (let strike = 0; strike < this.slamStrikes; strike++) {
            const impact = this.attackWindup + strike * interval;
            if (previous < impact && elapsed >= impact) {
                this.setPose('strike');
                this.slamWarning.setVisible(false);
                this.scene.showSlamImpact(this.container.x, this.container.y + 38, this.attackRange);
                this.scene.cameras.main.shake(130, 0.008);
                if (distance <= this.attackRange && player.jumpHeight < 35) {
                    player.takeDamage(this.attackDamage, this.container.x, false);
                    this.scene.updateHUD();
                }
            }
            if (strike + 1 < this.slamStrikes && previous < impact + 250 && elapsed >= impact + 250) {
                this.setPose('windup');
                this.slamWarning.setVisible(true);
            }
        }

        const duration = this.slamStrikes === 1 ? this.attackDuration :
            this.attackWindup + (this.slamStrikes - 1) * interval + 520;
        if (elapsed >= duration) {
            this.slamWarning.setVisible(false);
            this.attackElapsed = null;
            this.setPose('idle');
        }
    }

    updateRingmasterAttack(player, delta, dx, dy) {
        const previous = this.attackElapsed;
        this.attackElapsed += delta;
        const elapsed = this.attackElapsed;
        const interval = this.chargeDuration + 300;
        const finalEnd = this.attackWindup + (this.ringmasterPasses - 1) * interval + this.chargeDuration;
        let charging = false;

        for (let pass = 0; pass < this.ringmasterPasses; pass++) {
            const start = this.attackWindup + pass * interval;
            const end = start + this.chargeDuration;
            if (previous < start && elapsed >= start) {
                this.attackConnected = false;
                this.setPose('strike');
            }
            if (elapsed >= start && elapsed < end) charging = true;
            if (previous < end && elapsed >= end && pass + 1 < this.ringmasterPasses) {
                this.facing = Math.sign(dx) || this.facing;
                this.sprite.setFlipX(this.facing < 0);
                this.setPose('windup');
            }
        }

        this.body.setVelocity(charging ? this.chargeSpeed * this.facing : 0, 0);
        if (charging && !this.attackConnected && Math.abs(dx) <= 76 && Math.abs(dy) <= 36 &&
            dx * this.facing >= -16 && player.jumpHeight < 34) {
            this.attackConnected = true;
            player.takeDamage(this.attackDamage, this.container.x);
            this.scene.cameras.main.shake(100, 0.004);
            this.scene.updateHUD();
        }
        if (elapsed >= finalEnd + 320) {
            this.attackElapsed = null;
            this.retreatRemaining = 240;
            this.setPose('idle');
        }
    }

    setPose(pose) {
        const key = `${this.type}-${pose}`;
        if (this.sprite.anims.isPlaying) this.sprite.anims.stop();
        if (this.sprite.texture.key !== key || this.sprite.frame.name !== '__BASE') {
            this.sprite.setTexture(key, '__BASE');
            const downScale = this.isRingmaster || this.isForeman ? 1.18 : this.isCharger ? 1.27 : this.isSlammer ? 1.12 : 1;
            const size = this.normalSize * (pose === 'down' ? downScale : 1);
            this.sprite.setDisplaySize(size, size);
        }
    }

    takeDamage(amount, fromX, time, knockback = 180) {
        if (this.isDead || this.knockdownElapsed !== null || time < this.invulnerableUntil) {
            return;
        }

        this.invulnerableUntil = time + 180;
        this.health = Math.max(0, this.health - amount);
        const knockedDown = this.knockdownsLeft > 0 &&
            this.health <= this.knockdownsLeft * this.knockdownHealthStep;
        const armored = this.isSlammer && this.attackElapsed !== null && this.health > 0 && !knockedDown;

        this.sprite.setTint(0xff9292);
        this.scene.time.delayedCall(120, () => {
            if (!this.isDead) this.sprite.clearTint();
        });
        if (armored) return;

        this.attackElapsed = null;
        this.retreatRemaining = 0;
        this.slamWarning?.setVisible(false);
        const knockDirection = this.container.x >= fromX ? 1 : -1;

        this.body.setVelocity(knockback * knockDirection, 0);

        this.setPose('hurt');

        if (this.health <= 0) {
            this.die(knockDirection);
        } else if (knockedDown) {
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
        this.keepFallInsideArena();
        this.setFallPose(this.fallDirection, tilt);

        if (elapsed >= this.knockdownDuration) {
            this.knockdownElapsed = null;
            this.label.setVisible(true);
            this.setPose('idle');
        }
    }

    // Keep the body centered over its ground position as it lies down.
    setFallPose(direction, tilt) {
        const angle = 90 * direction * tilt;
        const radians = angle * Math.PI / 180;
        if (this.isBoss && tilt >= 0.5) {
            this.setPose('down');
            this.sprite.setAngle(0);
            this.sprite.setPosition(0, 38);
            this.sprite.setFlipX(direction > 0);
        } else {
            this.setPose('hurt');
            this.sprite.setFlipX(this.facing < 0);
            this.sprite.setAngle(angle);
            this.sprite.setPosition(-80 * Math.sin(radians), 38 - 22 * tilt);
        }
        this.shadow.setScale(1 + (this.isBoss ? 2.4 : 1.7) * tilt, 1 + 0.5 * tilt);
    }

    keepFallInsideArena() {
        const right = this.scene.encounterBounds?.right ?? this.scene.worldWidth;
        const margin = this.isRingmaster || this.isForeman ? 160 : this.isBoss ? 128 : 95;
        this.container.x = Phaser.Math.Clamp(this.container.x, margin,
            Math.min(this.scene.worldWidth - margin, right - (margin - 83)));
    }

    die(direction) {
        if (this.isDead) return;
        this.isDead = true;
        this.scene.awardEnemyDefeat(this);
        this.body.setVelocity(0);
        this.body.enable = false;

        this.label.setText('KO').setY(-55);
        this.sprite.setTint(0x8b7180);
        this.keepFallInsideArena();
        this.setFallPose(direction, 1);

        this.scene.tweens.add({
            targets: this.container,
            alpha: 0,
            duration: 700,
            delay: 250,
            onComplete: () => {
                this.container.destroy();
            }
        });
    }
}
