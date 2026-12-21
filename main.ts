// Plants vs Zombies - faithful clone for MakeCode Arcade (160x120)
// Arcade 16-color palette:
//  0 black/transparent  1 white   2 red    3 pink    4 orange  5 yellow
//  6 teal(CYAN - never use for lawn) 7 green  8 blue  9 cyan  a purple b mauve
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
.0555555550..
005555555500.
5555555555550
5555eeee55550
5555e0e055550
555eeeeee5550
55553eee35550
5455e00055450
4455555555440
005455754500.
.0445475440..
..00777000...
...0707770...
....007070...
.....0700....
......0......
`
}

function imgSunflowerAlt(): Image {
    return img`
.0555555550..
005555555500.
5555555555550
5555eeee55550
5555e0e055550
555ee1e1e5550
55553eee35550
5455e00055450
4455555555440
005455754500.
.0445475440..
..00777000...
...0707770...
....007070...
.....0700....
......0......
`
}

function imgPeashooter(): Image {
    return img`
...000.......
..07770......
.01177700000.
0771177777700
0771077777000
0777777777000
.077777777700
..0777000000.
...070.......
...070.......
...070.......
..0070.......
.077700......
.0007770.....
..007000.....
....0.0......
`
}

function imgSnowpea(): Image {
    return img`
...000.......
..09990......
.01199900000.
0991199999980
0991099999800
0999999999800
.099999999980
..0999000000.
...070.......
...070.......
...070.......
..0070.......
.077700......
.0007770.....
..007000.....
....0.0......
`
}

function imgWallnut(): Image {
    return img`
...00eee00....
..0eeeeeee0...
.0eedeeeeee0..
0edddddeeeee0.
0edddddeeeee0.
0eedddeeeeee0.
0eee0eeee0ee0.
0eee0eeee0ee0.
0eeeeeeeeeee0.
0eeee0ee0eee0.
0eeeee00eeee0.
.0eeeeeeeee0..
..0eeeeeee0...
...00eee00....
.....000......
`
}

function imgWallnutCracked(): Image {
    return img`
...00eee00....
..0eeee0ee0...
.0eedee0eee0..
0edddd0e0eee0.
0eddd0d0e0ee0.
0eeddd0e0eee0.
0eee0ee0e0ee0.
0eee0eeee0ee0.
0eeeeeeeeeee0.
0eeee0ee0eee0.
0eeeee00eeee0.
.0eeeeeeeee0..
..0eeeeeee0...
...00eee00....
.....000......
`
}

function imgCherryA(): Image {
    return img`
......070....
.....07770...
.....0770....
....00770....
...0770770...
...0770070...
.0027000700..
022772227720.
021122211220.
2200222002220
022202222020.
022022220220.
.0020000200..
...0....0....
.............
`
}

function imgCherryB(): Image {
    return img`
......070....
.....07770...
.....0770....
....00770....
...0770770...
...0770070...
.0027000700..
022772227720.
021122211220.
2200222002220
022202222020.
022022220220.
.0020000200..
...0....0....
.............
`
}

function imgSun(): Image {
    return img`
....4....
.4.55..4.
..5555...
.551155..
4555555.4
..5555...
...55....
.4.....4.
....4....
`
}

function imgSunAlt(): Image {
    return img`
....4....
.4.55..4.
..5555...
.551155..
4555555.4
..5555...
...55....
.4.....4.
....4....
`
}

function imgPea(): Image {
    return img`
777.
717.
777.
....
`
}

function imgSnowPea(): Image {
    return img`
999.
919.
999.
....
`
}

function imgZombieA(): Image {
    return img`
..000000....
.00000000...
00eddddd0...
.0e0dd0d0...
.0dd00dd0...
.0dddddd0...
0bbb2bb0....
ddba2bbb0...
debb2bab0...
00bbabbb0...
..0bb0bb0...
..0880880...
..0880880...
..0880880...
..0ee0ee0...
...00.00....
`
}

function imgZombieB(): Image {
    return img`
..000000....
.00000000...
00eddddd0...
.0e0dd0d0...
.0dd00dd0...
.0dddddd0...
0bbb2bb0....
ddba2bbb0...
debb2bab0...
00bbabbb0...
..0bb0bb0...
...08800....
...088880...
...088880...
...0eeee0...
....0000....
`
}

function imgConeA(): Image {
    return img`
..005500....
.00444400...
00e444440...
.044444400..
.0044444440.
044444444440
0bbb2bb0000.
ddba2bbb0...
debb2bab0...
00bbabbb0...
..0bb0bb0...
..0880880...
..0880880...
..0880880...
..0ee0ee0...
...00.00....
`
}

function imgConeB(): Image {
    return img`
..005500....
.00444400...
00e444440...
.044444400..
.0044444440.
044444444440
0bbb2bb0000.
ddba2bbb0...
debb2bab0...
00bbabbb0...
..0bb0bb0...
...08800....
...088880...
...088880...
...0eeee0...
....0000....
`
}

function imgBucketA(): Image {
    return img`
.01111110...
01111111d0..
00dddddd0...
.0e0dd0d0...
.0dd00dd0...
.0dddddd0...
0bbb2bb0....
ddba2bbb0...
debb2bab0...
00bbabbb0...
..0bb0bb0...
..0880880...
..0880880...
..0880880...
..0ee0ee0...
...00.00....
`
}

function imgBucketB(): Image {
    return img`
.01111110...
01111111d0..
00dddddd0...
.0e0dd0d0...
.0dd00dd0...
.0dddddd0...
0bbb2bb0....
ddba2bbb0...
debb2bab0...
00bbabbb0...
..0bb0bb0...
...08800....
...088880...
...088880...
...0eeee0...
....0000....
`
}

function imgFlagA(): Image {
    return img`
..0000122e0.
.00000222e0.
00edddd22e0.
.0e0dd0d0e0.
.0dd00dd0e0.
.0dddddd0e0.
0bbb2bb0.0..
ddba2bbb0...
debb2bab0...
00bbabbb0...
..0bb0bb0...
..0880880...
..0880880...
..0880880...
..0ee0ee0...
...00.00....
`
}

function imgFlagB(): Image {
    return img`
..0000122e0.
.00000222e0.
00edddd22e0.
.0e0dd0d0e0.
.0dd00dd0e0.
.0dddddd0e0.
0bbb2bb0.0..
ddba2bbb0...
debb2bab0...
00bbabbb0...
..0bb0bb0...
...08800....
...088880...
...088880...
...0eeee0...
....0000....
`
}

function imgZombieFrozen(): Image {
    return img`
..000000....
.09999990...
098999990...
.08099090...
.09911990...
.09999990...
09999990....
999899990...
989999890...
009989990...
..0990990...
..0880880...
..0880880...
..0880880...
..0ee0ee0...
...00.00....
`
}

function imgMower(): Image {
    return img`
........d.
.......dd.
.112222...
1222222...
.000000...
.0...0....
`
}

function pkSunflower(): Image {
    return img`
..5...
.eee5.
.e00.5
5eee..
.5..5.
..7...
`
}

function pkPeashooter(): Image {
    return img`
..7...
.777..
770077
.777..
..7...
..7...
`
}

function pkSnowpea(): Image {
    return img`
..9...
.199..
990099
.999..
..9...
..7...
`
}

function pkWallnut(): Image {
    return img`
..e...
.eee..
eedee.
ee00e.
.eee..
..e...
`
}

function pkCherry(): Image {
    return img`
...7..
..77..
22222.
202202
22222.
......
`
}

function pkShovel(): Image {
    return img`
....de
...de.
..de..
.de...
18....
88....
`
}

function pkFlag(): Image {
    return img`
.122e.
.222e.
.222e.
....e.
....e.
....e.
`
}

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
    drawLawn(bg)
    drawHouseStrip(bg)
    drawSeedBar(bg)
    drawProgressBar(bg)
    scene.setBackgroundImage(bg)
    bgDirty = false
}


function drawLawn(bg: Image) {
    // TRUE-GREEN two-tone lawn. The Arcade palette has no dark green and
    // index 6 is TEAL (cyan), so dark tiles = light green + deterministic
    // black dither (reads as shaded grass, never water).
    for (let r = -1; r <= ROWS; r++) {
        for (let c = -1; c <= COLS; c++) {
            let x = GRID_X + c * CELL
            let y = GRID_Y + r * CELL
            let inside = (r >= 0 && r < ROWS && c >= 0 && c < COLS)
            let light = ((r + c) % 2 == 0)
            bg.fillRect(x, y, CELL, CELL, 7)
            if (!light) {
                for (let dy = 0; dy < CELL; dy++) {
                    for (let dx = dy % 2; dx < CELL; dx += 2) {
                        bpx(bg, x + dx, y + dy, 0)
                    }
                }
            }
            if (inside) {
                // tile depth: sparse dark edge on right/bottom of light tiles
                if (light) {
                    for (let i = 0; i < CELL; i += 2) {
                        bpx(bg, x + CELL - 1, y + i, 0)
                        bpx(bg, x + i, y + CELL - 1, 0)
                    }
                }
                // grass tufts (deterministic pseudo-random, varied)
                let seed = (r * 7 + c * 13) % 7
                if (seed == 0) { bpx(bg, x + 3, y + 4, 0); bpx(bg, x + 4, y + 3, 0); bpx(bg, x + 10, y + 9, 0); bpx(bg, x + 11, y + 8, 0) }
                if (seed == 1) { bpx(bg, x + 6, y + 11, 0); bpx(bg, x + 7, y + 10, 0); bpx(bg, x + 12, y + 3, 0); bpx(bg, x + 2, y + 7, 0) }
                if (seed == 2) { bpx(bg, x + 2, y + 9, 0); bpx(bg, x + 9, y + 5, 0); bpx(bg, x + 10, y + 12, 0); bpx(bg, x + 13, y + 6, 0) }
                if (seed == 3) { bpx(bg, x + 5, y + 7, 0); bpx(bg, x + 11, y + 12, 0); bpx(bg, x + 3, y + 13, 0) }
                if (seed == 4) { bpx(bg, x + 8, y + 2, 0); bpx(bg, x + 4, y + 8, 0); bpx(bg, x + 12, y + 7, 0); bpx(bg, x + 6, y + 13, 0) }
                if (seed == 5) { bpx(bg, x + 11, y + 4, 0); bpx(bg, x + 3, y + 11, 0); bpx(bg, x + 8, y + 8, 0) }
                // tiny wildflowers on some tiles
                if (seed == 2 && (r + c) % 3 == 0) { bpx(bg, x + 6, y + 5, 1); bpx(bg, x + 5, y + 6, 5); bpx(bg, x + 7, y + 6, 5); bpx(bg, x + 6, y + 7, 5) }
                if (seed == 5 && (r + c) % 4 == 1) { bpx(bg, x + 11, y + 10, 1); bpx(bg, x + 10, y + 11, 3); bpx(bg, x + 12, y + 11, 3); bpx(bg, x + 11, y + 12, 3) }
            }
        }
    }
    // leafy hedge border: dark outline + green inner with leaf dots
    bg.drawRect(GRID_X - 2, GRID_Y - 2, COLS * CELL + 4, ROWS * CELL + 4, 0)
    bg.drawRect(GRID_X - 1, GRID_Y - 1, COLS * CELL + 2, ROWS * CELL + 2, 7)
    for (let x = GRID_X - 2; x < GRID_X + COLS * CELL + 2; x += 3) {
        bpx(bg, x, GRID_Y - 2, 7); bpx(bg, x + 1, GRID_Y + ROWS * CELL + 1, 7)
    }
    for (let y = GRID_Y - 2; y < GRID_Y + ROWS * CELL + 2; y += 3) {
        bpx(bg, GRID_X - 2, y, 7); bpx(bg, GRID_X + COLS * CELL + 1, y + 1, 7)
    }
    // right-side dirt strip + tombstones (zombie spawn graveyard)
    bg.fillRect(GRID_X + COLS * CELL + 2, GRID_Y - 2, 6, ROWS * CELL + 4, 0)
    bpx(bg, GRID_X + COLS * CELL + 3, GRID_Y + 10, 7)
    bpx(bg, GRID_X + COLS * CELL + 5, GRID_Y + 30, 7)
    bpx(bg, GRID_X + COLS * CELL + 4, GRID_Y + 55, 7)
    bg.fillRect(GRID_X + COLS * CELL + 3, GRID_Y + 18, 3, 4, 13)
    bg.drawLine(GRID_X + COLS * CELL + 3, GRID_Y + 18, GRID_X + COLS * CELL + 5, GRID_Y + 18, 1)
    bg.fillRect(GRID_X + COLS * CELL + 3, GRID_Y + 44, 3, 4, 13)
    bg.drawLine(GRID_X + COLS * CELL + 3, GRID_Y + 44, GRID_X + COLS * CELL + 5, GRID_Y + 44, 1)
}


function drawHouseStrip(bg: Image) {
    // brick wall with mortar + shaded bricks
    bg.fillRect(0, GRID_Y, GRID_X, ROWS * CELL + 2, 2)
    for (let y = GRID_Y; y < GRID_Y + ROWS * CELL + 2; y += 4) {
        bg.drawLine(0, y, GRID_X - 1, y, 0)
        let off = ((y / 4) % 2 == 0) ? 0 : 4
        for (let x = off; x < GRID_X; x += 8) bg.drawLine(x, y, x, y + 3, 0)
        // subtle brick shading
        bpx(bg, 1, y + 1, 12)
        bpx(bg, 8, y + 2, 12)
    }
    // roof eave overhang at top of strip
    bg.fillRect(0, GRID_Y, GRID_X, 3, 0)
    bg.drawLine(0, GRID_Y + 3, GRID_X - 1, GRID_Y + 3, 4)
    // window: warm lit glass, white frame, mullions, shutters
    bg.fillRect(1, GRID_Y + 8, 8, 8, 8)
    bg.fillRect(2, GRID_Y + 9, 6, 6, 5)
    bg.drawRect(2, GRID_Y + 9, 6, 6, 1)
    bg.drawLine(5, GRID_Y + 9, 5, GRID_Y + 14, 1)
    bg.drawLine(2, GRID_Y + 12, 7, GRID_Y + 12, 1)
    bpx(bg, 3, GRID_Y + 10, 4)
    // door with panels + knob + step
    bg.fillRect(2, GRID_Y + 30, 6, 14, 14)
    bg.drawRect(2, GRID_Y + 30, 6, 14, 0)
    bg.drawRect(3, GRID_Y + 32, 4, 4, 13)
    bg.drawRect(3, GRID_Y + 38, 4, 4, 13)
    bpx(bg, 6, GRID_Y + 37, 5)
    bg.fillRect(1, GRID_Y + 44, 8, 2, 13)
    // small garden path at bottom of strip
    bg.fillRect(1, GRID_Y + ROWS * CELL - 6, 8, 6, 4)
    bpx(bg, 3, GRID_Y + ROWS * CELL - 4, 14)
    bpx(bg, 6, GRID_Y + ROWS * CELL - 2, 14)
}


function drawSeedBar(bg: Image) {
    // brown seed bar with plank seams (PvZ style)
    bg.fillRect(0, 0, bg.width, TOP_BAR_H, 14)
    bg.drawLine(0, 0, bg.width - 1, 0, 4)
    for (let x = 20; x < bg.width; x += 26) bg.drawLine(x, 2, x, TOP_BAR_H - 1, 0)
    // wood grain flecks
    bpx(bg, 8, 12, 4); bpx(bg, 45, 8, 4); bpx(bg, 90, 22, 4); bpx(bg, 130, 10, 4)
    bg.drawLine(0, TOP_BAR_H - 1, bg.width - 1, TOP_BAR_H - 1, 0)
    // sun bank: white card, gold rim, sun icon + count
    bg.fillRect(2, 2, SUN_PANEL_W - 4, TOP_BAR_H - 4, 1)
    bg.fillRect(1, 3, SUN_PANEL_W - 2, TOP_BAR_H - 6, 1)
    bg.drawRect(1, 2, SUN_PANEL_W - 2, TOP_BAR_H - 4, 4)
    bg.drawRect(0, 1, SUN_PANEL_W - 1, TOP_BAR_H - 2, 5)
    bg.drawTransparentImage(imgSun(), 3, 2)
    bg.print("" + sun, 4, 16, 0, image.font5)
    // seed packets: tan PvZ-style cards, portrait on top, cost on tan strip
    for (let i = 0; i < PACKET_COUNT; i++) {
        let px = PACKET_X0 + i * PACKET_W
        let lift = (i == selectedPacket) ? 1 : 0
        let py = 2 - lift
        bg.fillRect(px + 1, py + 1, PACKET_W - 4, TOP_BAR_H - 4, 1)
        bg.fillRect(px, py + 2, PACKET_W - 2, TOP_BAR_H - 6, 1)
        bg.fillRect(px + 1, py + TOP_BAR_H - 11, PACKET_W - 4, 6, 13)
        bg.drawRect(px, py, PACKET_W - 2, TOP_BAR_H - 4, 0)
        bg.drawTransparentImage(packetIcon(i as SeedPacket), px + 6, py + 4)
        bg.print("" + PACKET_COST[i], px + 2, py + 17, 0, image.font5)
        if (i == selectedPacket) {
            bg.drawRect(px - 1, py - 1, PACKET_W, TOP_BAR_H - 2, 5)
            bg.drawRect(px, py, PACKET_W - 2, TOP_BAR_H - 4, 1)
        }
        if (cooldowns[i] > 0 || (i != SeedPacket.Shovel && sun < PACKET_COST[i])) {
            let h = TOP_BAR_H - 4
            if (cooldowns[i] > 0) h = Math.round((TOP_BAR_H - 4) * cooldowns[i] / PACKET_COOLDOWN[i])
            if (h > 0) {
                // darken via dither (not solid black) so the portrait stays
                // visible, like PvZ greyed-out seed cards
                let oy = py + 1 + (TOP_BAR_H - 4) - h
                for (let dy = 0; dy < h; dy++) {
                    for (let dx = dy % 2; dx < PACKET_W - 4; dx += 2) {
                        bpx(bg, px + 1 + dx, oy + dy, 0)
                    }
                }
            }
        }
    }
}


function drawProgressBar(bg: Image) {
    let barY = GRID_Y + ROWS * CELL + 5
    bg.fillRect(0, GRID_Y + ROWS * CELL + 2, bg.width, bg.height - (GRID_Y + ROWS * CELL + 2), 0)
    // framed track with inner shadow
    bg.drawRect(3, barY - 1, 126, 8, 14)
    bg.fillRect(4, barY, 124, 6, 0)
    let prog = totalPlanned > 0 ? killedTotal / totalPlanned : 0
    if (prog > 1) prog = 1
    let fw = Math.round(124 * prog)
    if (fw > 0) {
        bg.fillRect(4, barY, fw, 6, 7)
        bg.drawLine(4, barY, 4 + fw - 1, barY, 5)
        bg.drawLine(4, barY + 5, 4 + fw - 1, barY + 5, 0)
    }
    // zombie-head marker at the end
    let mx = 4 + Math.round(124 * 0.96)
    bg.fillRect(mx, barY - 5, 7, 7, 13)
    bg.drawRect(mx, barY - 5, 7, 7, 0)
    bpx(bg, mx + 1, barY - 3, 1); bpx(bg, mx + 4, barY - 3, 1)
    bpx(bg, mx + 1, barY - 3, 0); bpx(bg, mx + 4, barY - 3, 0)
    bpx(bg, mx + 2, barY - 1, 0); bpx(bg, mx + 3, barY - 1, 0); bpx(bg, mx + 4, barY - 1, 0)
    // flag milestones at 25/50/75%
    for (let f = 1; f <= 3; f++) {
        let fx2 = 4 + Math.round(124 * f / 4)
        bg.drawLine(fx2, barY - 1, fx2, barY + 6, 4)
    }
    bg.drawTransparentImage(pkFlag(), 4 + Math.round(124 * 0.99), barY - 7)
    // wave counter
    bg.print("W" + wave + "/" + TOTAL_WAVES, 134, barY, 1, image.font5)
}

function bpx(bg: Image, x: number, y: number, c: number) { bg.fillRect(x, y, 1, 1, c) }
function bpxScreen(x: number, y: number, c: number) { screen.fillRect(x, y, 1, 1, c) }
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

function addFx(x: number, y: number, life: number, kind: number) {
    fxList.push({ x: x, y: y, life: life, max: life, kind: kind })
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
    for (let r = -1; r <= ROWS; r++) {
        for (let c = -1; c <= COLS; c++) {
            let x = GRID_X + c * CELL
            let y = GRID_Y + r * CELL
            bg.fillRect(x, y, CELL, CELL, 7)
            if ((r + c) % 2 != 0) {
                for (let dy = 0; dy < CELL; dy++) {
                    for (let dx = dy % 2; dx < CELL; dx += 2) bpx(bg, x + dx, y + dy, 0)
                }
            }
            let seed = (r * 7 + c * 13) % 5
            if (seed == 0) { bpx(bg, x + 3, y + 4, 0); bpx(bg, x + 10, y + 9, 0) }
            if (seed == 2) { bpx(bg, x + 2, y + 9, 0); bpx(bg, x + 9, y + 12, 0) }
        }
    }
    bg.drawRect(GRID_X - 2, GRID_Y - 2, COLS * CELL + 4, ROWS * CELL + 4, 0)
    bg.fillRect(0, 0, bg.width, TOP_BAR_H, 14)
    bg.drawLine(0, 1, bg.width - 1, 1, 14)
    bg.fillRect(0, GRID_Y - 2, GRID_X, ROWS * CELL + 4, 2)
    bg.print("PLANTS", 44, 42, 0, image.font5)
    bg.print("PLANTS", 43, 41, 7, image.font5)
    bg.print("V/S", 68, 52, 0, image.font5)
    bg.print("V/S", 67, 51, 1, image.font5)
    bg.print("ZOMBIES", 36, 62, 0, image.font5)
    bg.print("ZOMBIES", 35, 61, 2, image.font5)
    bg.drawTransparentImage(imgSunflower(), 30, 78)
    bg.drawTransparentImage(imgPeashooter(), 62, 78)
    bg.drawTransparentImage(imgWallnut(), 92, 82)
    bg.drawTransparentImage(imgZombieA(), 118, 78)
    scene.setBackgroundImage(bg)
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
            addFx(s.x, s.y, 10, 3)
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
    addFx(p.x, p.y, 24, 0)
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
                    if (frameTick % 30 == 0) {
                        p.setImage(((frameTick / 30) % 2 == 0) ? imgSunflower() : imgSunflowerAlt())
                    }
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
                    else if ((p.data["timer"] as number) % 8 < 4) p.setImage(imgCherryB())
                    else p.setImage(imgCherryA())
                }
            }

            // peas fly
            for (let pea of sprites.allOfKind(kindPea)) {
                if (pea.x > 168) { pea.destroy(); continue }
                for (let z of sprites.allOfKind(kindZombie)) {
                    if (Math.abs(pea.x - z.x) < 7 && Math.abs(pea.y - z.y) < 8) {
                        z.data["hp"] = (z.data["hp"] as number) - (pea.data["dmg"] as number)
                        if ((pea.data["snow"] as number) == 1) z.data["frozen"] = FREEZE_FRAMES
                        addFx(pea.x, pea.y, 8, ((pea.data["snow"] as number) == 1) ? 2 : 1)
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
                        addFx(z.x, z.y, 12, 4)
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
                    addFx(z.x, z.y, 12, 4)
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
                            addFx(z.x, z.y, 10, 4)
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
                if (frameTick % 14 == 0) {
                    s.setImage(((frameTick / 14) % 2 == 0) ? imgSun() : imgSunAlt())
                }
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
            let k = fx.kind as number
            if (k == 0) {
                // cherry bomb: expanding fire rings + sparks
                let rad = Math.round(3 + prog * 14)
                screen.drawCircle(fx.x, fx.y, rad, 4)
                if (prog > 0.25) screen.drawCircle(fx.x, fx.y, Math.max(1, rad - 4), 2)
                if (prog > 0.5) screen.drawCircle(fx.x, fx.y, Math.max(1, rad - 8), 5)
                if (prog > 0.15 && prog < 0.8) {
                    screen.fillRect(fx.x - 10, fx.y - 6, 2, 2, 5)
                    screen.fillRect(fx.x + 9, fx.y + 5, 2, 2, 5)
                    screen.fillRect(fx.x + 8, fx.y - 8, 2, 2, 4)
                    screen.fillRect(fx.x - 9, fx.y + 7, 2, 2, 4)
                }
            } else if (k == 1) {
                // pea splash: green droplets
                let rad = Math.round(1 + prog * 6)
                screen.drawCircle(fx.x, fx.y, rad, 7)
                if (prog > 0.3) {
                    screen.fillRect(fx.x - 3 - Math.round(prog * 4), fx.y - 2, 1, 1, 5)
                    screen.fillRect(fx.x + 3 + Math.round(prog * 4), fx.y + 1, 1, 1, 5)
                    screen.fillRect(fx.x, fx.y - 3 - Math.round(prog * 3), 1, 1, 7)
                }
            } else if (k == 2) {
                // ice burst: cyan shards
                let rad = Math.round(1 + prog * 6)
                screen.drawCircle(fx.x, fx.y, rad, 9)
                if (prog > 0.3) {
                    screen.fillRect(fx.x - 4, fx.y - 4, 1, 2, 1)
                    screen.fillRect(fx.x + 4, fx.y + 2, 1, 2, 1)
                    screen.fillRect(fx.x - 1, fx.y + 4, 2, 1, 1)
                }
            } else if (k == 3) {
                // sun sparkle: rising golden rays
                if (prog < 0.85) {
                    let dy = Math.round(prog * 8)
                    screen.fillRect(fx.x - 5, fx.y - dy, 2, 2, 5)
                    screen.fillRect(fx.x + 4, fx.y - dy - 2, 2, 2, 5)
                    screen.fillRect(fx.x - 1, fx.y - dy - 4, 2, 2, 4)
                    bpxScreen(fx.x + 1, fx.y - dy + 1, 1)
                    bpxScreen(fx.x - 3, fx.y - dy + 2, 1)
                }
            } else {
                // zombie poof: grey smoke puffs
                let rad = Math.round(2 + prog * 7)
                screen.drawCircle(fx.x - 2, fx.y - 1, rad, 13)
                screen.drawCircle(fx.x + 3, fx.y + 1, Math.max(1, rad - 2), 13)
                if (prog > 0.4) screen.drawCircle(fx.x, fx.y - 3, Math.max(1, rad - 4), 7)
            }
            if (fx.life <= 0) fxList.splice(i, 1)
        }
        if (state == GState.Banner) {
            let bw = bannerText.length * 4 + 20
            let bx = 80 - bw / 2
            screen.fillRect(bx + 2, 50, bw, 20, 0)
            screen.fillRect(bx, 48, bw, 20, 10)
            screen.drawRect(bx, 48, bw, 20, 5)
            screen.drawRect(bx + 1, 49, bw - 2, 18, 4)
            screen.fillRect(bx + 1, 49, 2, 2, 5)
            screen.fillRect(bx + bw - 3, 49, 2, 2, 5)
            screen.fillRect(bx + 1, 64, 2, 2, 5)
            screen.fillRect(bx + bw - 3, 64, 2, 2, 5)
            let tcol = (bannerText.indexOf("HUGE") >= 0) ? 2 : 5
            screen.print(bannerText, 82 - bannerText.length * 2, 56, 0, image.font5)
            screen.print(bannerText, 81 - bannerText.length * 2, 55, tcol, image.font5)
        }
    }
})

showTitle()
info.setScore(0)