// Plants vs Zombies - faithful clone for MakeCode Arcade (160x120)
// Arcade 16-color palette:
//  0 black/transparent  1 white   2 red    3 pink    4 orange  5 yellow
//  6 teal(darkgreen)    7 green   8 blue   9 cyan    a purple  b mauve
//  c darkpurple         d beige   e brown  f black
// NOTE: in `img` literals '.' = transparent; digits/letters pick colors.

enum SeedPacket { Sunflower, Peashooter, Wallnut, Snowpea, Cherry, Shovel }

const PACKET_COUNT = 6
const PACKET_COST = [50, 100, 50, 175, 150, 0]
const PACKET_COOLDOWN = [250, 250, 750, 250, 1000, 50]

const COLS = 9
const ROWS = 5
const CELL = 16
const GRID_X = 10
const GRID_Y = 28
const TOP_BAR_H = 28
const SUN_PANEL_W = 28
const PACKET_W = 21
const PACKET_X0 = SUN_PANEL_W + 2

const START_SUN = 50
const SUN_VALUE = 25
const SUNFLOWER_INTERVAL = 360
const SKY_SUN_MIN = 420
const SKY_SUN_MAX = 650
const PEA_INTERVAL = 75
const PEA_SPEED = 60
const PEA_DMG = 20
const SNOWPEA_INTERVAL = 85
const FREEZE_FRAMES = 220
const EAT_BITE_INTERVAL = 30
const EAT_BITE_DMG = 25
const CHERRY_FUSE = 55
const CHERRY_DMG = 900
const MOWER_SPEED = 150

const TOTAL_WAVES = 8
const WAVE_COUNT = [5, 7, 9, 11, 13, 15, 17, 24]
const BANNER_FRAMES = 240

enum GState { Title, Banner, Playing, GameOver, Won }

let kindPlant = SpriteKind.create()
let kindZombie = SpriteKind.create()
let kindPea = SpriteKind.create()
let kindSun = SpriteKind.create()
let kindMower = SpriteKind.create()

let state = GState.Title
let sun = START_SUN
let wave = 1
let selectedPacket = SeedPacket.Sunflower
let cooldowns: number[] = [0, 0, 0, 0, 0, 0]
let cursorCol = 4
let cursorRow = 2
let zombiesLeftInWave = 0
let spawnTimer = 0
let skySunTimer = 0
let killedTotal = 0
let totalPlanned = 0
let bannerTimer = 0
let bannerText = ""
let prevUp = false
let prevDown = false
let prevLeft = false
let prevRight = false
let prevA = false
let prevB = false
let bgDirty = true
let frameTick = 0

let fxList: any[] = []

// ---------- sprite art ( '.' = transparent ) ----------
function imgSunflower(): Image {
    return img`
...5555...
.55555555.
.55444455.
5544444455
5544004455
5544444455
.55444455.
.55555555.
...5555...
....66....
...6666...
....66....
....66....
....66....
`
}
function imgPeashooter(): Image {
    return img`
...666....
..677776..
.6777776..
.6700776..
.67777766.
.6777766..
..6666....
....66....
...666....
....66....
....66....
....66....
....66....
`
}
function imgSnowpea(): Image {
    return img`
...999....
..977779..
.9777779..
.9700779..
.97777799.
.9777799..
..9999....
....66....
...666....
....66....
....66....
....66....
....66....
`
}
function imgWallnut(): Image {
    return img`
..eeee....
.eeeeee...
eedddde...
edd00dde..
edddddde..
edd00dde..
.eeeeee...
..eeee....
`
}
function imgWallnutCracked(): Image {
    return img`
..eee.....
.ee.eee...
ee..dde...
edd00dde..
eddd.de...
edd00dde..
.ee.eee...
..eee.....
`
}
function imgCherry(): Image {
    return img`
....66....
...6..6...
..6....6..
.66....66.
6220660220.
`
}
function imgCherryA(): Image {
    return img`
...6.6....
..6...6...
.22...22..
2222.2222.
2102.2012.
2222.2222.
.22...22..
`
}
function imgCherryB(): Image {
    return img`
...6.6....
..6...6...
.22...22..
2222.2222.
2102.2012.
2222.2222.
.22...22..
`
}
function imgShovelIcon(): Image {
    return img`
......dd..
.....dd...
....dd....
...dd.....
..dd......
.b........
bb........
bbb.......
.b........
`
}
function imgSunIcon(): Image {
    return img`
.4.4.4.
4.555.4
.55555.
4555554
.55555.
4.555.4
.4.4.4.
`
}
function imgPea(): Image {
    return img`
.00.
0770
0770
.00.
`
}
function imgSnowPea(): Image {
    return img`
.00.
0990
0990
.00.
`
}
function imgSun(): Image {
    return img`
.4.4.4.
4.555.4
.55555.
4555554
.55555.
4.555.4
.4.4.4.
`
}
function imgZombieA(): Image {
    return img`
............
............
............
............
..7777......
.7dddd7.....
.7d0dd07....
.7dd00d7....
..7bbbb7....
b7bbbbbb7...
..7bbbb7....
..7bbbb7....
..7b..b7....
..7b..b7....
..7b..b7....
.77....77...
`
}
function imgZombieB(): Image {
    return img`
............
............
............
............
..7777......
.7dddd7.....
.7d0dd07....
.7dd00d7....
..7bbbb7....
b7bbbbbb7...
..7bbbb7....
..7bbbb7....
..7b..b7....
..7b..b7....
..7b..b7....
...77..77...
`
}
function imgConeA(): Image {
    return img`
....4444....
...444444...
..44444444..
.4444444444.
..7777......
.7dddd7.....
.7d0dd07....
.7dd00d7....
..7bbbb7....
b7bbbbbb7...
..7bbbb7....
..7bbbb7....
..7b..b7....
..7b..b7....
..7b..b7....
.77....77...
`
}
function imgConeB(): Image {
    return img`
....4444....
...444444...
..44444444..
.4444444444.
..7777......
.7dddd7.....
.7d0dd07....
.7dd00d7....
..7bbbb7....
b7bbbbbb7...
..7bbbb7....
..7bbbb7....
..7b..b7....
..7b..b7....
..7b..b7....
...77..77...
`
}
function imgBucketA(): Image {
    return img`
.11111111...
.10000001...
.11111111...
.11111111...
..7777......
.7dddd7.....
.7d0dd07....
.7dd00d7....
..7bbbb7....
b7bbbbbb7...
..7bbbb7....
..7bbbb7....
..7b..b7....
..7b..b7....
..7b..b7....
.77....77...
`
}
function imgBucketB(): Image {
    return img`
.11111111...
.10000001...
.11111111...
.11111111...
..7777......
.7dddd7.....
.7d0dd07....
.7dd00d7....
..7bbbb7....
b7bbbbbb7...
..7bbbb7....
..7bbbb7....
..7b..b7....
..7b..b7....
..7b..b7....
...77..77...
`
}
function imgFlagA(): Image {
    return img`
.........22.
..222222..2.
..2222222.2.
..222222..2.
.........2..
.7dddd7..2..
.7d0dd07....
.7dd00d7....
..7bbbb7....
b7bbbbbb7...
..7bbbb7....
..7bbbb7....
..7b..b7....
..7b..b7....
..7b..b7....
.77....77...
`
}
function imgFlagB(): Image {
    return img`
.........22.
..222222..2.
..2222222.2.
..222222..2.
.........2..
.7dddd7..2..
.7d0dd07....
.7dd00d7....
..7bbbb7....
b7bbbbbb7...
..7bbbb7....
..7bbbb7....
..7b..b7....
..7b..b7....
..7b..b7....
...77..77...
`
}
function imgZombieFrozen(): Image {
    return img`
............
............
............
............
..9999......
.9dddd9.....
.9d0dd09....
.9dd00d9....
..9bbbb9....
b9bbbbbb9...
..9bbbb9....
..9bbbb9....
..9b..b9....
..9b..b9....
..9b..b9....
.99....99...
`
}
function imgMower(): Image {
    return img`
22......
2222.11.
2222.1.1
.22..11.
eeee....
`
}

// small packet icons
function pkSunflower(): Image { return img`
.555.
54445
54445
.555.
..6..
` }
function pkPeashooter(): Image { return img`
.666.
67776
60776
67776
.666.
` }
function pkSnowpea(): Image { return img`
.999.
97779
90779
97779
.999.
` }
function pkWallnut(): Image { return img`
.eee.
edde.
e00e.
edde.
.eee.
` }
function pkCherry(): Image { return img`
6...6
2.2.2
22222
.2.2.
` }
function pkShovel(): Image { return img`
...dd
..dd.
.dd..
bb...
bb...
` }
function pkFlag(): Image { return img`
.222
.222
.222
..b.
..b.
` }

function packetIcon(i: SeedPacket): Image {
    if (i == SeedPacket.Sunflower) return pkSunflower()
    if (i == SeedPacket.Peashooter) return pkPeashooter()
    if (i == SeedPacket.Wallnut) return pkWallnut()
    if (i == SeedPacket.Snowpea) return pkSnowpea()
    if (i == SeedPacket.Cherry) return pkCherry()
    return pkShovel()
}

function zombieImage(type: number, frame: number): Image {
    if (type == 1) return frame == 0 ? imgConeA() : imgConeB()
    if (type == 2) return frame == 0 ? imgBucketA() : imgBucketB()
    if (type == 3) return frame == 0 ? imgFlagA() : imgFlagB()
    return frame == 0 ? imgZombieA() : imgZombieB()
}

function plantImage(type: SeedPacket): Image {
    if (type == SeedPacket.Sunflower) return imgSunflower()
    if (type == SeedPacket.Peashooter) return imgPeashooter()
    if (type == SeedPacket.Wallnut) return imgWallnut()
    if (type == SeedPacket.Snowpea) return imgSnowpea()
    return imgCherryA()
}

// ---------- background ----------
function drawBackground() {
    let bg = image.create(scene.screenWidth(), scene.screenHeight())
    // lawn checkerboard (greens + teal)
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            let col = ((r + c) % 2 == 0) ? 7 : 6
            bg.fillRect(GRID_X + c * CELL, GRID_Y + r * CELL, CELL, CELL, col)
        }
    }
    // house / porch strip on the left
    bg.fillRect(0, GRID_Y, GRID_X, ROWS * CELL, 1)
    bg.fillRect(0, GRID_Y, GRID_X, 7, 2)          // roof
    bg.fillRect(2, GRID_Y + 12, 6, 6, 8)          // door
    bg.fillRect(2, GRID_Y + 44, 6, 20, 14)        // fence
    // top seed bar (brown wood)
    bg.fillRect(0, 0, bg.width, TOP_BAR_H, 14)
    // sun counter panel (white)
    bg.fillRect(1, 1, SUN_PANEL_W - 2, TOP_BAR_H - 2, 1)
    bg.drawTransparentImage(imgSunIcon(), 2, 1)
    bg.print("" + sun, 3, 15, 0, image.font5)
    // seed packets
    for (let i = 0; i < PACKET_COUNT; i++) {
        let px = PACKET_X0 + i * PACKET_W
        bg.fillRect(px, 2, PACKET_W - 2, TOP_BAR_H - 4, 1)
        bg.drawTransparentImage(packetIcon(i as SeedPacket), px + 5, 3)
        bg.print("" + PACKET_COST[i], px + 2, 19, 0, image.font5)
        if (i == selectedPacket) bg.drawRect(px - 1, 1, PACKET_W, TOP_BAR_H - 2, 5)
        // cooldown / can't-afford shading
        if (cooldowns[i] > 0 || (i != SeedPacket.Shovel && sun < PACKET_COST[i])) {
            let h = TOP_BAR_H - 4
            if (cooldowns[i] > 0) h = Math.round((TOP_BAR_H - 4) * cooldowns[i] / PACKET_COOLDOWN[i])
            if (h > 0) bg.fillRect(px, 2 + (TOP_BAR_H - 4) - h, PACKET_W - 2, h, 0)
        }
    }
    // bottom progress bar
    let barY = GRID_Y + ROWS * CELL + 3
    bg.fillRect(0, GRID_Y + ROWS * CELL, bg.width, bg.height - (GRID_Y + ROWS * CELL), 0)
    let barW = 128
    bg.fillRect(4, barY, barW, 6, 8)
    let prog = totalPlanned > 0 ? killedTotal / totalPlanned : 0
    if (prog > 1) prog = 1
    bg.fillRect(4, barY, Math.round(barW * prog), 6, 7)
    bg.drawTransparentImage(pkFlag(), 4 + Math.round(barW * 0.82), barY - 5)
    scene.setBackgroundImage(bg)
    bgDirty = false
}

// ---------- helpers ----------
function cursorX(): number { return GRID_X + cursorCol * CELL + (CELL >> 1) }
function cursorY(): number { return GRID_Y + cursorRow * CELL + (CELL >> 1) }

function plantAtCell(col: number, row: number): Sprite {
    for (let p of sprites.allOfKind(kindPlant)) {
        if (p.data["col"] == col && p.data["row"] == row) return p
    }
    return null
}

function destroyAllOfKind(k: number) {
    for (let s of sprites.allOfKind(k)) s.destroy()
}

function addFx(x: number, y: number, life: number) {
    fxList.push({ x: x, y: y, life: life, max: life })
}

function spawnSun(x: number, y: number, landed: boolean) {
    let s = sprites.create(imgSun(), kindSun)
    s.setPosition(x, y)
    s.data["landed"] = landed
    s.data["life"] = 520
    if (!landed) s.vy = 26
}

function spawnZombie(type: number, row: number) {
    let z = sprites.create(zombieImage(type, 0), kindZombie)
    z.setPosition(scene.screenWidth() + 5, GRID_Y + row * CELL + (CELL >> 1))
    z.data["type"] = type
    z.data["row"] = row
    z.data["frame"] = 0
    z.data["anim"] = 0
    z.data["eat"] = 0
    z.data["frozen"] = 0
    if (type == 0) { z.data["hp"] = 100; z.data["speed"] = 4 }
    else if (type == 1) { z.data["hp"] = 200; z.data["speed"] = 4 }
    else if (type == 2) { z.data["hp"] = 340; z.data["speed"] = 3.6 }
    else { z.data["hp"] = 80; z.data["speed"] = 5.5 }
    zombiesLeftInWave--
    totalPlanned++
    bgDirty = true
}

function pickZombieType(w: number): number {
    let r = Math.randomRange(0, 99)
    if (w <= 2) return 0
    if (w <= 4) return (r < 75) ? 0 : 1
    if (w <= 6) return (r < 60) ? 0 : ((r < 85) ? 1 : 2)
    return (r < 50) ? 0 : ((r < 80) ? 1 : 2)
}

function startWave(n: number) {
    wave = n
    zombiesLeftInWave = WAVE_COUNT[n - 1]
    spawnTimer = 60
    bgDirty = true
}

function createMowers() {
    for (let r = 0; r < ROWS; r++) {
        let m = sprites.create(imgMower(), kindMower)
        m.setPosition(4, GRID_Y + r * CELL + (CELL >> 1))
        m.data["row"] = r
        m.data["used"] = false
        m.vx = 0
    }
}

function resetGame() {
    sun = START_SUN
    wave = 1
    selectedPacket = SeedPacket.Sunflower
    cooldowns = [0, 0, 0, 0, 0, 0]
    cursorCol = 4
    cursorRow = 2
    killedTotal = 0
    totalPlanned = 0
    zombiesLeftInWave = 0
    skySunTimer = Math.randomRange(200, 350)
    fxList = []
    destroyAllOfKind(kindPlant)
    destroyAllOfKind(kindZombie)
    destroyAllOfKind(kindPea)
    destroyAllOfKind(kindSun)
    destroyAllOfKind(kindMower)
    createMowers()
    info.setScore(0)
}

function showTitle() {
    state = GState.Title
    destroyAllOfKind(kindPlant)
    destroyAllOfKind(kindZombie)
    destroyAllOfKind(kindPea)
    destroyAllOfKind(kindSun)
    destroyAllOfKind(kindMower)
    let bg = image.create(scene.screenWidth(), scene.screenHeight())
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            let col = ((r + c) % 2 == 0) ? 7 : 6
            bg.fillRect(GRID_X + c * CELL, GRID_Y + r * CELL, CELL, CELL, col)
        }
    }
    bg.fillRect(0, 0, bg.width, TOP_BAR_H, 14)
    bg.fillRect(0, GRID_Y, GRID_X, ROWS * CELL, 1)
    bg.print("PLANTS", 42, 40, 7, image.font5)
    bg.print("V/S", 66, 50, 1, image.font5)
    bg.print("ZOMBIES", 34, 60, 2, image.font5)
    scene.setBackgroundImage(bg)
    let f = sprites.create(imgSunflower(), kindPlant)
    f.setPosition(38, 90)
    let p = sprites.create(imgPeashooter(), kindPlant)
    p.setPosition(74, 90)
    let z = sprites.create(imgZombieA(), kindZombie)
    z.setPosition(120, 90)
}

function showEnd(won: boolean) {
    state = won ? GState.Won : GState.GameOver
    destroyAllOfKind(kindZombie)
    destroyAllOfKind(kindPea)
    destroyAllOfKind(kindMower)
    let bg = image.create(scene.screenWidth(), scene.screenHeight())
    bg.fill(0)
    if (won) {
        bg.print("YOU WIN!", 44, 38, 7, image.font5)
        bg.print("LAWN SAVED", 40, 52, 1, image.font5)
        bg.drawTransparentImage(imgSunflower(), 30, 68)
        bg.drawTransparentImage(imgPeashooter(), 60, 68)
        bg.drawTransparentImage(imgWallnut(), 92, 70)
    } else {
        bg.print("ZOMBIES ATE", 30, 40, 2, image.font5)
        bg.print("YOUR BRAINS", 34, 52, 2, image.font5)
        bg.drawTransparentImage(imgZombieA(), 72, 68)
    }
    scene.setBackgroundImage(bg)
}

function tryPlantOrCollect() {
    for (let s of sprites.allOfKind(kindSun)) {
        if (Math.abs(s.x - cursorX()) < 12 && Math.abs(s.y - cursorY()) < 12) {
            sun += SUN_VALUE
            s.destroy()
            bgDirty = true
            return
        }
    }
    let col = cursorCol
    let row = cursorRow
    if (selectedPacket == SeedPacket.Shovel) {
        let p = plantAtCell(col, row)
        if (p) {
            p.destroy()
            cooldowns[SeedPacket.Shovel] = PACKET_COOLDOWN[SeedPacket.Shovel]
            bgDirty = true
        }
        return
    }
    if (cooldowns[selectedPacket] > 0) return
    if (sun < PACKET_COST[selectedPacket]) return
    if (plantAtCell(col, row)) return
    sun -= PACKET_COST[selectedPacket]
    cooldowns[selectedPacket] = PACKET_COOLDOWN[selectedPacket]
    let p = sprites.create(plantImage(selectedPacket), kindPlant)
    p.setPosition(GRID_X + col * CELL + (CELL >> 1), GRID_Y + row * CELL + (CELL >> 1))
    p.data["col"] = col
    p.data["row"] = row
    p.data["type"] = selectedPacket
    p.data["timer"] = 0
    if (selectedPacket == SeedPacket.Wallnut) { p.data["hp"] = 400; p.data["maxhp"] = 400 }
    else if (selectedPacket == SeedPacket.Cherry) { p.data["hp"] = 60; p.data["maxhp"] = 60 }
    else { p.data["hp"] = 100; p.data["maxhp"] = 100 }
    bgDirty = true
}

function explodeCherry(p: Sprite) {
    let col = p.data["col"] as number
    let row = p.data["row"] as number
    for (let z of sprites.allOfKind(kindZombie)) {
        let zc = Math.floor((z.x - GRID_X) / CELL)
        let zr = Math.floor((z.y - GRID_Y) / CELL)
        if (Math.abs(zc - col) <= 1 && Math.abs(zr - row) <= 1) {
            z.data["hp"] = 0
        }
    }
    addFx(p.x, p.y, 18)
    p.destroy()
}

// ---------- main loop ----------
game.onUpdate(function update() {
    frameTick++
    let upNow = controller.up.isPressed()
    let downNow = controller.down.isPressed()
    let leftNow = controller.left.isPressed()
    let rightNow = controller.right.isPressed()
    let aNow = controller.A.isPressed()
    let bNow = controller.B.isPressed()
    let aPressed = aNow && !prevA
    let bPressed = bNow && !prevB

    if (state == GState.Title) {
        if (aPressed) {
            resetGame()
            state = GState.Banner
            bannerText = "WAVE 1"
            bannerTimer = 180
            drawBackground()
        }
    } else if (state == GState.GameOver || state == GState.Won) {
        if (aPressed) showTitle()
    } else {
        if (upNow && !prevUp && cursorRow > 0) cursorRow--
        if (downNow && !prevDown && cursorRow < ROWS - 1) cursorRow++
        if (leftNow && !prevLeft && cursorCol > 0) cursorCol--
        if (rightNow && !prevRight && cursorCol < COLS - 1) cursorCol++
        if (bPressed) {
            selectedPacket = ((selectedPacket + 1) % PACKET_COUNT) as SeedPacket
            bgDirty = true
        }
        if (aPressed) tryPlantOrCollect()

        for (let i = 0; i < PACKET_COUNT; i++) {
            if (cooldowns[i] > 0) {
                cooldowns[i]--
                if (cooldowns[i] % 12 == 0) bgDirty = true
            }
        }

        if (state == GState.Banner) {
            bannerTimer--
            if (bannerTimer <= 0) {
                state = GState.Playing
                startWave(wave)
            }
        } else {
            skySunTimer--
            if (skySunTimer <= 0) {
                skySunTimer = Math.randomRange(SKY_SUN_MIN, SKY_SUN_MAX)
                spawnSun(GRID_X + Math.randomRange(0, COLS * CELL - 8), -6, false)
            }

            if (zombiesLeftInWave > 0) {
                spawnTimer--
                if (spawnTimer <= 0) {
                    let interval = Math.max(90, 320 - wave * 25)
                    spawnTimer = interval + Math.randomRange(0, 100)
                    spawnZombie(pickZombieType(wave), Math.randomRange(0, ROWS - 1))
                }
            }

            // plants act
            for (let p of sprites.allOfKind(kindPlant)) {
                p.data["timer"] = (p.data["timer"] as number) + 1
                let t = p.data["type"] as SeedPacket
                if (t == SeedPacket.Sunflower) {
                    if ((p.data["timer"] as number) >= SUNFLOWER_INTERVAL) {
                        p.data["timer"] = 0
                        spawnSun(p.x + 8, p.y - 8, true)
                    }
                } else if (t == SeedPacket.Peashooter || t == SeedPacket.Snowpea) {
                    let interval = (t == SeedPacket.Snowpea) ? SNOWPEA_INTERVAL : PEA_INTERVAL
                    if ((p.data["timer"] as number) >= interval) {
                        let fire = false
                        for (let z of sprites.allOfKind(kindZombie)) {
                            if (Math.abs(z.y - p.y) < CELL && z.x > p.x - 6 && z.x < 168) { fire = true; break }
                        }
                        if (fire) {
                            p.data["timer"] = 0
                            let pea = sprites.create((t == SeedPacket.Snowpea) ? imgSnowPea() : imgPea(), kindPea)
                            pea.setPosition(p.x + 7, p.y - 2)
                            pea.vx = PEA_SPEED
                            pea.data["dmg"] = PEA_DMG
                            pea.data["snow"] = (t == SeedPacket.Snowpea) ? 1 : 0
                        }
                    }
                } else if (t == SeedPacket.Cherry) {
                    if ((p.data["timer"] as number) >= CHERRY_FUSE) explodeCherry(p)
                }
            }

            // peas fly
            for (let pea of sprites.allOfKind(kindPea)) {
                if (pea.x > 168) { pea.destroy(); continue }
                for (let z of sprites.allOfKind(kindZombie)) {
                    if (Math.abs(pea.x - z.x) < 7 && Math.abs(pea.y - z.y) < 8) {
                        z.data["hp"] = (z.data["hp"] as number) - (pea.data["dmg"] as number)
                        if ((pea.data["snow"] as number) == 1) z.data["frozen"] = FREEZE_FRAMES
                        addFx(pea.x, pea.y, 6)
                        pea.destroy()
                        break
                    }
                }
            }

            // zombies
            for (let z of sprites.allOfKind(kindZombie)) {
                if ((z.data["frozen"] as number) > 0) {
                    z.data["frozen"] = (z.data["frozen"] as number) - 1
                    z.vx = 0
                    if ((z.data["frozen"] as number) == FREEZE_FRAMES - 1) {
                        z.setImage(imgZombieFrozen())
                    } else if ((z.data["frozen"] as number) == 0) {
                        z.setImage(zombieImage(z.data["type"] as number, z.data["frame"] as number))
                    }
                    if ((z.data["hp"] as number) <= 0) {
                        addFx(z.x, z.y, 10)
                        z.destroy()
                        killedTotal++
                        info.changeScoreBy(10)
                        bgDirty = true
                    }
                    continue
                }
                let eating = false
                for (let p of sprites.allOfKind(kindPlant)) {
                    if (Math.abs(z.y - p.y) < CELL && Math.abs(z.x - p.x) < 11) {
                        eating = true
                        z.vx = 0
                        z.data["eat"] = (z.data["eat"] as number) + 1
                        if ((z.data["eat"] as number) >= EAT_BITE_INTERVAL) {
                            z.data["eat"] = 0
                            p.data["hp"] = (p.data["hp"] as number) - EAT_BITE_DMG
                            if ((p.data["hp"] as number) <= 0) {
                                p.destroy()
                            } else if ((p.data["type"] as SeedPacket) == SeedPacket.Wallnut
                                && (p.data["hp"] as number) < (p.data["maxhp"] as number) / 2) {
                                p.setImage(imgWallnutCracked())
                            }
                        }
                        break
                    }
                }
                if (!eating) {
                    z.vx = -(z.data["speed"] as number)
                    z.data["eat"] = 0
                    z.data["anim"] = (z.data["anim"] as number) + 1
                    if ((z.data["anim"] as number) >= 16) {
                        z.data["anim"] = 0
                        let f = ((z.data["frame"] as number) + 1) % 2
                        z.data["frame"] = f
                        z.setImage(zombieImage(z.data["type"] as number, f))
                    }
                }
                if (z.x <= 13) {
                    for (let m of sprites.allOfKind(kindMower)) {
                        if ((m.data["used"] as boolean) == false && (m.data["row"] as number) == (z.data["row"] as number)) {
                            m.data["used"] = true
                            m.vx = MOWER_SPEED
                            break
                        }
                    }
                    if (z.x <= 3) {
                        showEnd(false)
                        return
                    }
                }
                if ((z.data["hp"] as number) <= 0) {
                    addFx(z.x, z.y, 10)
                    z.destroy()
                    killedTotal++
                    info.changeScoreBy(10)
                    bgDirty = true
                }
            }

            // mowers
            for (let m of sprites.allOfKind(kindMower)) {
                if ((m.data["used"] as boolean)) {
                    for (let z of sprites.allOfKind(kindZombie)) {
                        if (Math.abs(m.x - z.x) < 10 && Math.abs(m.y - z.y) < CELL) {
                            addFx(z.x, z.y, 8)
                            z.data["hp"] = 0
                            z.destroy()
                            killedTotal++
                            bgDirty = true
                        }
                    }
                    if (m.x > 166) m.destroy()
                }
            }

            // suns
            for (let s of sprites.allOfKind(kindSun)) {
                if ((s.data["landed"] as boolean) == false) {
                    if (s.y >= GRID_Y + 8) {
                        s.data["landed"] = true
                        s.vy = 0
                    }
                } else {
                    s.data["life"] = (s.data["life"] as number) - 1
                    if ((s.data["life"] as number) <= 0) s.destroy()
                }
            }

            // wave / win flow
            if (zombiesLeftInWave <= 0 && sprites.allOfKind(kindZombie).length == 0) {
                if (wave >= TOTAL_WAVES) {
                    showEnd(true)
                    return
                }
                state = GState.Banner
                wave++
                bannerText = (wave == TOTAL_WAVES) ? "HUGE WAVE!" : ("WAVE " + wave)
                bannerTimer = BANNER_FRAMES
                bgDirty = true
            }
        }
    }

    prevUp = upNow
    prevDown = downNow
    prevLeft = leftNow
    prevRight = rightNow
    prevA = aNow
    prevB = bNow

    if (bgDirty && state != GState.Title && state != GState.GameOver && state != GState.Won) {
        drawBackground()
    }
})

// cursor + effects + banner on shade layer
game.onShade(function () {
    if (state == GState.Playing || state == GState.Banner) {
        if ((Math.floor(frameTick / 15)) % 2 == 0) {
            let x = GRID_X + cursorCol * CELL
            let y = GRID_Y + cursorRow * CELL
            screen.drawRect(x, y, CELL, CELL, 1)
            screen.drawRect(x + 1, y + 1, CELL - 2, CELL - 2, 0)
        }
        for (let i = fxList.length - 1; i >= 0; i--) {
            let fx = fxList[i]
            fx.life = fx.life - 1
            let prog = 1 - (fx.life / fx.max)
            let rad = Math.round(2 + prog * 10)
            screen.drawCircle(fx.x, fx.y, rad, 4)
            if (prog > 0.3) screen.drawCircle(fx.x, fx.y, Math.max(1, rad - 3), 2)
            if (prog > 0.6) screen.drawCircle(fx.x, fx.y, Math.max(1, rad - 6), 5)
            if (fx.life <= 0) fxList.splice(i, 1)
        }
        if (state == GState.Banner) {
            screen.fillRect(18, 50, 124, 18, 0)
            screen.drawRect(18, 50, 124, 18, 5)
            screen.print(bannerText, 84 - bannerText.length * 2, 55, 5, image.font5)
        }
    }
})

showTitle()
info.setScore(0)