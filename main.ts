// Plants vs Zombies - MakeCode Arcade
// Defend your lawn! Plant sunflowers for sun, peashooters to attack,
// and wall-nuts to block. Survive the zombie waves!

enum Seed { Sunflower, Peashooter, Wallnut }
const SEED_COUNT = 3
const SEED_COST = [50, 100, 50]
const SEED_NAME = ["SUNFLOWER", "PEASHOOTER", "WALLNUT"]
const SEED_SHORT = ["SUN", "PEA", "NUT"]

// Grid geometry (screen is 160x120)
const COLS = 5
const ROWS = 5
const GRID_X = 8          // left edge of grid
const GRID_Y = 30         // top edge of grid (below HUD)
const CELL_W = 22
const CELL_H = 14

// Custom kinds
let kindPlant = SpriteKind.create()
let kindZombie = SpriteKind.create()
let kindPea = SpriteKind.create()
let kindSun = SpriteKind.create()

// Game state
let sun = 50
let score = 0
let lives = 3
let wave = 1
let selectedSeed = Seed.Sunflower
let cursorCol = 2
let cursorRow = 2
let gameOverFlag = false
let wonGame = false
let waveTimer = 0
let spawnTimer = 0
let sunTrickleTimer = 0
let zombiesRemainingInWave = 0
let betweenWaves = false
let bannerTimer = 0
// button edge-detection state (MakeCode has no wasPressed on ControllerButton)
let prevUp = false
let prevDown = false
let prevLeft = false
let prevRight = false
let prevA = false
let prevB = false

const TOTAL_WAVES = 5
const ZOMBIES_PER_WAVE = [4, 6, 8, 10, 12]
const WAVE_DURATION = 22000   // ms of spawning per wave
const WIN_SCORE = 1500

// ---- Sprite images (0 = transparent; palette chars must be valid MakeCode colors) ----
function imgSunflower(): Image {
    return img`
0 0 5 5 5 0 0
0 5 6 7 6 5 0
5 6 8 8 8 6 5
5 7 8 9 8 7 5
5 6 8 8 8 6 5
0 5 6 7 6 5 0
0 0 3 3 3 0 0
0 3 2 3 2 3 0
0 0 3 3 3 0 0
`
}
function imgPeashooter(): Image {
    return img`
0 0 2 2 2 0 0
0 2 2 2 2 2 0
2 2 9 2 2 2 2
2 2 2 2 2 2 a
0 2 2 2 2 2 a
0 0 3 3 3 0 a
0 0 3 3 3 0 0
0 3 2 2 2 3 0
`
}
function imgWallnut(): Image {
    return img`
0 0 c c c 0 0
0 c d d d c 0
c d e d e d c
c d d d d d c
c d d f d d c
0 c d d d c 0
0 0 c c c 0 0
`
}
function imgZombie(): Image {
    return img`
0 g g g 0
g d d d g
g 8 d 8 g
g d d d g
0 g g g 0
0 g b g 0
g g b g g
0 g 0 0 g
0 2 0 2 0
`
}
function imgPea(): Image {
    return img`
0 f f 0
f f f f
f f f f
0 f f 0
`
}
function imgSun(): Image {
    return img`
0 5 5 0
5 7 7 5
5 7 7 5
0 5 5 0
`
}

// ---- Lawn background (drawn once, behind everything) ----
function drawLawn() {
    let lawn = image.create(scene.screenWidth(), scene.screenHeight())
    lawn.fill(3)
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            let x = GRID_X + c * CELL_W
            let y = GRID_Y + r * CELL_H
            let col = ((r + c) % 2 == 0) ? 3 : 2
            lawn.fillRect(x, y, CELL_W, CELL_H, col)
        }
    }
    lawn.fillRect(0, GRID_Y, GRID_X - 1, ROWS * CELL_H, 4)
    scene.setBackgroundImage(lawn)
}

// ---- Full redraw each frame: lawn + HUD + seed bar ----
function drawScene() {
    let bar = image.create(scene.screenWidth(), scene.screenHeight())
    bar.fill(3)
    // checkerboard lanes
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            let x = GRID_X + c * CELL_W
            let y = GRID_Y + r * CELL_H
            let col = ((r + c) % 2 == 0) ? 3 : 2
            bar.fillRect(x, y, CELL_W, CELL_H, col)
        }
    }
    // house / left defense line
    bar.fillRect(0, GRID_Y, GRID_X - 1, ROWS * CELL_H, 4)
    // top HUD panel (sun / wave / score / lives)
    bar.fillRect(0, 0, bar.width, GRID_Y - 2, 1)
    bar.print("S" + sun, 2, 2, 5, image.font5)
    bar.print("W" + wave, 44, 2, 9, image.font5)
    bar.print("P" + score, 2, 13, 7, image.font5)
    let heartX = 100
    for (let i = 0; i < lives; i++) {
        bar.setPixel(heartX + i * 4, 3, 2)
        bar.setPixel(heartX + i * 4 + 1, 3, 2)
        bar.setPixel(heartX + i * 4 - 1, 4, 2)
        bar.setPixel(heartX + i * 4, 4, 2)
        bar.setPixel(heartX + i * 4 + 1, 4, 2)
        bar.setPixel(heartX + i * 4, 5, 2)
    }
    // seed bar panel
    let barY = GRID_Y + ROWS * CELL_H + 2
    bar.fillRect(0, barY, bar.width, bar.height - barY, 1)
    for (let i = 0; i < SEED_COUNT; i++) {
        let sx = 4 + i * 52
        let slotCol = (i == selectedSeed) ? 9 : 4
        bar.fillRect(sx, barY + 2, 48, 14, slotCol)
        bar.print(SEED_SHORT[i], sx + 2, barY + 3, (i == selectedSeed) ? 1 : 7, image.font5)
        bar.print("" + SEED_COST[i], sx + 2, barY + 9, (sun >= SEED_COST[i]) ? 5 : 2, image.font5)
    }
    scene.setBackgroundImage(bar)
}

// ---- Spawning ----
function spawnZombie() {
    let row = Math.randomRange(0, ROWS - 1)
    let z = sprites.create(imgZombie(), kindZombie)
    z.setPosition(scene.screenWidth() + 6, GRID_Y + row * CELL_H + (CELL_H >> 1))
    z.vx = -(8 + wave * 2)
    z.data["hp"] = 2 + Math.floor(wave / 2)
    z.data["eatTimer"] = 0
    zombiesRemainingInWave--
}

function spawnPea(fromX: number, fromY: number) {
    let p = sprites.create(imgPea(), kindPea)
    p.setPosition(fromX, fromY)
    p.vx = 60
}

// ---- Planting ----
function plantAt(col: number, row: number) {
    let cost = SEED_COST[selectedSeed]
    if (sun < cost) return
    // cell must be empty
    for (let sp of sprites.allOfKind(kindPlant)) {
        if (sp.data["col"] == col && sp.data["row"] == row) return
    }
    sun -= cost
    let img: Image
    let hp: number
    if (selectedSeed == Seed.Sunflower) { img = imgSunflower(); hp = 3 }
    else if (selectedSeed == Seed.Peashooter) { img = imgPeashooter(); hp = 3 }
    else { img = imgWallnut(); hp = 8 }
    let p = sprites.create(img, kindPlant)
    p.setPosition(GRID_X + col * CELL_W + (CELL_W >> 1), GRID_Y + row * CELL_H + (CELL_H >> 1))
    p.data["col"] = col
    p.data["row"] = row
    p.data["hp"] = hp
    p.data["type"] = selectedSeed
    p.data["timer"] = 0
}

// ---- Main game loop ----
function destroyAllOfKind(k: number) {
    for (let s of sprites.allOfKind(k)) s.destroy()
}
function onGameStart() {
    sun = 50
    score = 0
    lives = 3
    wave = 1
    selectedSeed = Seed.Sunflower
    cursorCol = 2
    cursorRow = 2
    gameOverFlag = false
    wonGame = false
    waveTimer = 0
    spawnTimer = 0
    sunTrickleTimer = 0
    zombiesRemainingInWave = ZOMBIES_PER_WAVE[0]
    betweenWaves = false
    bannerTimer = 0
    destroyAllOfKind(kindPlant)
    destroyAllOfKind(kindZombie)
    destroyAllOfKind(kindPea)
    destroyAllOfKind(kindSun)
    drawLawn()
}

game.onUpdate(function update() {
    if (gameOverFlag) return

    // --- Input: edge detection (press = was not pressed last frame) ---
    let upNow = controller.up.isPressed()
    let downNow = controller.down.isPressed()
    let leftNow = controller.left.isPressed()
    let rightNow = controller.right.isPressed()
    let aNow = controller.A.isPressed()
    let bNow = controller.B.isPressed()

    if (upNow && !prevUp) { if (cursorRow > 0) cursorRow-- }
    if (downNow && !prevDown) { if (cursorRow < ROWS - 1) cursorRow++ }
    if (leftNow && !prevLeft) { if (cursorCol > 0) cursorCol-- }
    if (rightNow && !prevRight) { if (cursorCol < COLS - 1) cursorCol++ }
    if (bNow && !prevB) { selectedSeed = ((selectedSeed + 1) % SEED_COUNT) as Seed }
    if (aNow && !prevA) { plantAt(cursorCol, cursorRow) }

    prevUp = upNow
    prevDown = downNow
    prevLeft = leftNow
    prevRight = rightNow
    prevA = aNow
    prevB = bNow

    // --- Passive sun trickle (~every 2s at 50fps) ---
    sunTrickleTimer += 1
    if (sunTrickleTimer >= 100) {
        sunTrickleTimer = 0
        sun += 5
    }

    // --- Plant behaviors ---
    for (let p of sprites.allOfKind(kindPlant)) {
        p.data["timer"] = (p.data["timer"] as number) + 1
        if (p.data["type"] == Seed.Sunflower && (p.data["timer"] as number) >= 300) {
            p.data["timer"] = 0
            sun += 25
        }
        if (p.data["type"] == Seed.Peashooter && (p.data["timer"] as number) >= 70) {
            p.data["timer"] = 0
            spawnPea(p.x + 8, p.y)
        }
    }

    // --- Zombie spawning / wave flow ---
    if (!betweenWaves) {
        waveTimer += 1
        spawnTimer += 1
        let spawnInterval = Math.max(40, 120 - wave * 15)
        if (spawnTimer >= spawnInterval && zombiesRemainingInWave > 0) {
            spawnTimer = 0
            spawnZombie()
        }
        if (waveTimer >= WAVE_DURATION / 20 && zombiesRemainingInWave <= 0) {
            betweenWaves = true
            bannerTimer = 150 // ~3s between waves
        }
    } else {
        bannerTimer--
        if (bannerTimer <= 0) {
            wave++
            if (wave > TOTAL_WAVES) {
                wonGame = true
                gameOverFlag = true
                game.over(true)
                return
            }
            betweenWaves = false
            waveTimer = 0
            spawnTimer = 0
            zombiesRemainingInWave = ZOMBIES_PER_WAVE[wave - 1]
        }
    }

    // --- Pea hits zombie ---
    for (let pea of sprites.allOfKind(kindPea)) {
        for (let z of sprites.allOfKind(kindZombie)) {
            let dx = pea.x - z.x
            let dy = pea.y - z.y
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
                z.data["hp"] = (z.data["hp"] as number) - 1
                pea.destroy()
                if ((z.data["hp"] as number) <= 0) {
                    z.destroy()
                    score += 50
                    info.changeScoreBy(50)
                }
                break
            }
        }
    }

    // --- Zombie movement, eating plants, reaching house ---
    for (let z of sprites.allOfKind(kindZombie)) {
        // reset walking speed each frame so a zombie resumes after its meal
        z.vx = -(8 + wave * 2)
        let eating = false
        for (let p of sprites.allOfKind(kindPlant)) {
            let sameRow = Math.abs(z.y - p.y) < CELL_H
            let closeX = Math.abs(z.x - p.x) < 10
            if (sameRow && closeX) {
                eating = true
                z.vx = 0 // stand still while chewing
                z.data["eatTimer"] = (z.data["eatTimer"] as number) + 1
                if ((z.data["eatTimer"] as number) >= 40) { // chew ~0.8s per bite
                    z.data["eatTimer"] = 0
                    p.data["hp"] = (p.data["hp"] as number) - 1
                    if ((p.data["hp"] as number) <= 0) {
                        p.destroy()
                    }
                }
                break
            }
        }
        if (!eating && z.x < GRID_X) {
            // zombie reached the house
            z.destroy()
            lives--
            info.changeLifeBy(-1)
            if (lives <= 0) {
                gameOverFlag = true
                game.over(false)
                return
            }
        }
    }

    // --- Win by score ---
    if (score >= WIN_SCORE && !wonGame) {
        wonGame = true
        gameOverFlag = true
        game.over(true)
        return
    }

    drawScene()
})

// Cursor overlay drawn on top of sprites
game.onShade(function () {
    if (gameOverFlag) return
    let x = GRID_X + cursorCol * CELL_W
    let y = GRID_Y + cursorRow * CELL_H
    if ((control.millis() / 300) % 2 < 1) {
        screen.drawRect(x, y, CELL_W, CELL_H, 9)
    }
})

// Initialize
onGameStart()
info.setLife(3)
info.setScore(0)