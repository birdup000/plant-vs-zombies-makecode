// Plants vs Zombies - faithful clone for MakeCode Arcade (160x120)
// Arcade 16-color palette:
//  0 black    1 white     2 maroon    3 red       4 orange   5 yellow
//  6 teal(ice only - NEVER lawn)  7 green  8 dark blue  9 purple
//  a brown    b light gray  c medium gray  d pink  e peach/tan  f dark green
// NOTE: in `img` literals '.' = transparent; digits/letters pick colors.

enum SeedPacket { Sunflower, Peashooter, Wallnut, Snowpea, Cherry, Shovel }

const PACKET_COUNT = 6
const PACKET_COST = [50, 100, 50, 175, 150, 0]
const PACKET_COOLDOWN = [160, 160, 500, 160, 700, 40]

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
const SUNFLOWER_INTERVAL = 260
const SKY_SUN_MIN = 220
const SKY_SUN_MAX = 380
const SUN_LIFE = 900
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
const WAVE_COUNT = [4, 6, 8, 10, 13, 16, 20, 26]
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
let shakeTimer = 0
let sunFlash = 0

let fxList: any[] = []

// ---------- sprite art ( '.' = transparent ) ----------
// Palette: 0 black 1 white 2 maroon 3 red 4 orange 5 yellow 6 teal(ice)
//  7 green 8 dark blue 9 purple a brown b light gray c medium gray
//  d pink e peach/tan f dark green

function imgSunflower(): Image {
    return img`
..5...5...5..
...5555555...
..555555555..
.555aaaaa555.
555aa0a0aa555
555aa0a0aa555
555aaaaaaa555
555aa222aa555
.555aaaaa555.
..555555555..
...5.5.5.5...
......7......
.7....7....7.
.77..777..77.
..77..7..77..
......7......
`
}

function imgSunflowerAlt(): Image {
    return img`
.5...5...5...
..555555555..
.55555555555.
5555aaaaa5555
555aa0a0aa555
555aa0a0aa555
555aaaaaaa555
555aa222aa555
5555aaaaa5555
.55555555555.
..5.5.5.5.5..
......7......
.7....7....7.
.77..777..77.
..77..7..77..
......7......
`
}

function imgPeashooter(): Image {
    return img`
...00000.....
..0777770....
.071777770...
.07777777000.
.07777770220.
.07777777000.
.077777770...
..0777770....
...00700.....
....070......
....070......
...0770......
..077770.....
.07777770....
.00777700....
...00000.....
`
}

function imgSnowpea(): Image {
    return img`
...00000.....
..0616660....
.061666660...
.06666666000.
.06666660880.
.06666666000.
.066666660...
..0666660....
...00700.....
....070......
....070......
...0770......
..077770.....
.07777770....
.00777700....
...00000.....
`
}

function imgWallnut(): Image {
    return img`
....00000....
..00aaaaa00..
.0aaeeeeaaa0.
0aaeeeeaaaaa0
0aaeeeeaaaaa0
0aaaa0a0aaaa0
0aaaa0a0aaaa0
0aaaa000aaaa0
0aaaaaaaaaa0.
0aaaaaaaaaa0.
.0aaaaaaaaa0.
..00aaaaa00..
...00aaa00...
....00000....
.....000.....
`
}

function imgWallnutCracked(): Image {
    return img`
....00000....
..00aa0aa00..
.0aaeee0aaa0.
0aaeeee0aaaa0
0aaeeee0aaaa0
0aaaa0a0aaaa0
0aaaa0a0aaaa0
0aaa00000aaa0
0aaaaaaaa0aa0
0aaaaaaaaaa0.
.0aaaaaaaaa0.
..00aaaaa00..
...00aaa00...
....00000....
.....000.....
`
}

function imgCherryA(): Image {
    return img`
......0......
.....070.....
....07770....
...070.070...
..070...070..
..000...000..
.033330033330
0313300033130
0333300033330
0333300033330
0233300033320
.02330003320.
..000...000..
.............
.............
`
}

function imgCherryB(): Image {
    return img`
......0......
.....070.....
....07770....
...070.070...
..070...070..
..000...000..
.044440044440
0454400044540
0444400044440
0444400044440
0244400044420
.02440004420.
..000...000..
.............
.............
`
}

function imgSun(): Image {
    return img`
4...5...4
.5.555.5.
..55555..
451555154
.5551555.
451555154
..55555..
.5.555.5.
4...5...4
`
}

function imgSunAlt(): Image {
    return img`
.4..5..4.
4.55555.4
.5555555.
..51515..
555151555
..51515..
.5555555.
4.55555.4
.4..5..4.
`
}

function imgPea(): Image {
    return img`
.77.
7177
.77.
....
`
}

function imgSnowPea(): Image {
    return img`
.66.
6166
.66.
....
`
}

function imgZombieA(): Image {
    return img`
............
..000000....
.0eeeeee0...
.0e0ee0e0...
.0eeeeee0...
..0e00e0....
..0ccccc0...
0ee02ccc0...
.00.0ccc0...
...0cccc0...
...0c0cc0...
..0880.0880.
..0880.0880.
..0aa0.0aa0.
..0000.0000.
............
`
}

function imgZombieB(): Image {
    return img`
............
..000000....
.0eeeeee0...
.0e0ee0e0...
.0eeeeee0...
..0e00e0....
..0ccccc0...
...02ccc0...
0ee00ccc0...
...0cccc0...
...0c0cc0...
...08800880.
...08800880.
...0aa00aa0.
...00000000.
............
`
}

function imgConeA(): Image {
    return img`
....0440....
...044440...
...042440...
..04444440..
.0eeeeeee0..
.0e0ee0e0...
.0ee00ee0...
0ee02ccc0...
.00.0ccc0...
...0cccc0...
...0c0cc0...
..0880.0880.
..0880.0880.
..0aa0.0aa0.
..0000.0000.
............
`
}

function imgConeB(): Image {
    return img`
....0440....
...044440...
...042440...
..04444440..
.0eeeeeee0..
.0e0ee0e0...
.0ee00ee0...
...02ccc0...
0ee00ccc0...
...0cccc0...
...0c0cc0...
...08800880.
...08800880.
...0aa00aa0.
...00000000.
............
`
}

function imgBucketA(): Image {
    return img`
..0bbbbbb0..
.0b1bbbbc0..
.0bbbbbbc0..
.0bbbbbbc0..
.0ccccccc0..
.0eeeeeee0..
.0e0ee0e0...
.0ee00ee0...
0ee02ccc0...
.00.0c0c0...
....0cc0....
..0880.0880.
..0880.0880.
..0aa0.0aa0.
..0000.0000.
............
`
}

function imgBucketB(): Image {
    return img`
..0bbbbbb0..
.0b1bbbbc0..
.0bbbbbbc0..
.0bbbbbbc0..
.0ccccccc0..
.0eeeeeee0..
.0e0ee0e0...
.0ee00ee0...
...02ccc0...
0ee00c0c0...
....0cc0....
...08800880.
...08800880.
...0aa00aa0.
...00000000.
............
`
}

function imgFlagA(): Image {
    return img`
33333a......
33133a......
33333a......
.3333a......
.0eeeeeee0..
.0e0ee0e0...
.0ee00ee0...
0ee02ccc0...
.00.0ccc0...
...0cccc0...
...0c0cc0...
..0880.0880.
..0880.0880.
..0aa0.0aa0.
..0000.0000.
............
`
}

function imgFlagB(): Image {
    return img`
33333a......
33133a......
33333a......
.3333a......
.0eeeeeee0..
.0e0ee0e0...
.0ee00ee0...
...02ccc0...
0ee00ccc0...
...0cccc0...
...0c0cc0...
...08800880.
...08800880.
...0aa00aa0.
...00000000.
............
`
}

function imgZombieFrozen(): Image {
    return img`
............
..000000....
.0666660....
.06066060...
.0666660....
..060060....
..0888880...
066028880...
.00.08880...
...088880...
...080880...
..0880.0880.
..0880.0880.
..0990.0990.
..0000.0000.
............
`
}

function imgMower(): Image {
    return img`
......11..
.....1c0..
.03333330.
03133333c0
.00000000.
.0.0..0.0.
`
}

function pkSunflower(): Image {
    return img`
.5.5.5
55a555
.5a0a5
.5aaa5
..77..
.7..7.
`
}

function pkPeashooter(): Image {
    return img`
..000.
.07770
071770
077720
.0770.
..7...
`
}

function pkSnowpea(): Image {
    return img`
..000.
.06660
061660
066680
.0660.
..6...
`
}

function pkWallnut(): Image {
    return img`
.0000.
0aaaa0
0a0a0a
0aaaa0
0a00a0
.0000.
`
}

function pkCherry(): Image {
    return img`
..7...
.7.7..
33.33.
31.313
33.33.
.3.3..
`
}

function pkShovel(): Image {
    return img`
....1b
...1b.
..1b..
.1b...
1b....
a.....
`
}

function pkFlag(): Image {
    return img`
3333a.
3133a.
3333a.
.333a.
....a.
....a.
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
    // TRUE PvZ checkerboard lawn: solid green tiles alternating with
    // green shaded by a black dither (reads as mown shadow, never water).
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
                // tile depth: dark-green edge on right/bottom of light tiles
                if (light) {
                    for (let i = 0; i < CELL; i += 2) {
                        bpx(bg, x + CELL - 1, y + i, 15)
                        bpx(bg, x + i, y + CELL - 1, 15)
                    }
                }
                // grass tufts (deterministic pseudo-random, varied)
                let seed = (r * 7 + c * 13) % 7
                if (seed == 0) { bpx(bg, x + 3, y + 4, 15); bpx(bg, x + 4, y + 3, 15); bpx(bg, x + 10, y + 9, 15); bpx(bg, x + 11, y + 8, 15) }
                if (seed == 1) { bpx(bg, x + 6, y + 11, 15); bpx(bg, x + 7, y + 10, 15); bpx(bg, x + 12, y + 3, 15); bpx(bg, x + 2, y + 7, 15) }
                if (seed == 2) { bpx(bg, x + 2, y + 9, 15); bpx(bg, x + 9, y + 5, 15); bpx(bg, x + 10, y + 12, 15); bpx(bg, x + 13, y + 6, 15) }
                if (seed == 3) { bpx(bg, x + 5, y + 7, 15); bpx(bg, x + 11, y + 12, 15); bpx(bg, x + 3, y + 13, 15) }
                if (seed == 4) { bpx(bg, x + 8, y + 2, 15); bpx(bg, x + 4, y + 8, 15); bpx(bg, x + 12, y + 7, 15); bpx(bg, x + 6, y + 13, 15) }
                if (seed == 5) { bpx(bg, x + 11, y + 4, 15); bpx(bg, x + 3, y + 11, 15); bpx(bg, x + 8, y + 8, 15) }
                if (seed == 6) { bpx(bg, x + 4, y + 10, 15); bpx(bg, x + 5, y + 9, 15); bpx(bg, x + 11, y + 5, 15); bpx(bg, x + 12, y + 4, 15) }
                // little flower beds on some tiles (white daisy / pink tulip)
                if (seed == 2 && (r + c) % 3 == 0) {
                    bpx(bg, x + 6, y + 5, 5)
                    bpx(bg, x + 5, y + 5, 1); bpx(bg, x + 7, y + 5, 1)
                    bpx(bg, x + 6, y + 4, 1); bpx(bg, x + 6, y + 6, 1)
                    bpx(bg, x + 6, y + 7, 15)
                }
                if (seed == 5 && (r + c) % 4 == 1) {
                    bpx(bg, x + 11, y + 10, 5)
                    bpx(bg, x + 10, y + 10, 13); bpx(bg, x + 12, y + 10, 13)
                    bpx(bg, x + 11, y + 9, 13); bpx(bg, x + 11, y + 11, 13)
                    bpx(bg, x + 11, y + 12, 15)
                }
            }
        }
    }
    // leafy hedge border: dark outline + dark-green inner with leaf dots
    bg.drawRect(GRID_X - 2, GRID_Y - 2, COLS * CELL + 4, ROWS * CELL + 4, 0)
    bg.drawRect(GRID_X - 1, GRID_Y - 1, COLS * CELL + 2, ROWS * CELL + 2, 15)
    for (let x = GRID_X - 2; x < GRID_X + COLS * CELL + 2; x += 3) {
        bpx(bg, x, GRID_Y - 2, 7); bpx(bg, x + 1, GRID_Y + ROWS * CELL + 1, 7)
    }
    for (let y = GRID_Y - 2; y < GRID_Y + ROWS * CELL + 2; y += 3) {
        bpx(bg, GRID_X - 2, y, 7); bpx(bg, GRID_X + COLS * CELL + 1, y + 1, 7)
    }
    // right-side dirt strip + tombstones (zombie spawn graveyard)
    bg.fillRect(GRID_X + COLS * CELL + 2, GRID_Y - 2, 6, ROWS * CELL + 4, 10)
    bpx(bg, GRID_X + COLS * CELL + 3, GRID_Y + 6, 0)
    bpx(bg, GRID_X + COLS * CELL + 5, GRID_Y + 26, 0)
    bpx(bg, GRID_X + COLS * CELL + 4, GRID_Y + 50, 0)
    bpx(bg, GRID_X + COLS * CELL + 3, GRID_Y + 66, 0)
    // grass blades poking through the dirt
    bpx(bg, GRID_X + COLS * CELL + 3, GRID_Y + 10, 7)
    bpx(bg, GRID_X + COLS * CELL + 5, GRID_Y + 30, 7)
    bpx(bg, GRID_X + COLS * CELL + 4, GRID_Y + 55, 7)
    // tombstones: gray slab, rounded top, crack, base shadow
    bg.fillRect(GRID_X + COLS * CELL + 3, GRID_Y + 18, 3, 4, 12)
    bpx(bg, GRID_X + COLS * CELL + 3, GRID_Y + 17, 12)
    bpx(bg, GRID_X + COLS * CELL + 4, GRID_Y + 17, 11)
    bpx(bg, GRID_X + COLS * CELL + 5, GRID_Y + 17, 12)
    bpx(bg, GRID_X + COLS * CELL + 4, GRID_Y + 19, 0)
    bpx(bg, GRID_X + COLS * CELL + 3, GRID_Y + 22, 0)
    bg.fillRect(GRID_X + COLS * CELL + 3, GRID_Y + 44, 3, 4, 12)
    bpx(bg, GRID_X + COLS * CELL + 3, GRID_Y + 43, 12)
    bpx(bg, GRID_X + COLS * CELL + 4, GRID_Y + 43, 11)
    bpx(bg, GRID_X + COLS * CELL + 5, GRID_Y + 43, 12)
    bpx(bg, GRID_X + COLS * CELL + 5, GRID_Y + 45, 0)
    bpx(bg, GRID_X + COLS * CELL + 4, GRID_Y + 48, 0)
}


function drawHouseStrip(bg: Image) {
    // brick wall with mortar + shaded bricks
    bg.fillRect(0, GRID_Y, GRID_X, ROWS * CELL + 2, 2)
    for (let y = GRID_Y; y < GRID_Y + ROWS * CELL + 2; y += 4) {
        bg.drawLine(0, y, GRID_X - 1, y, 0)
        let off = ((y / 4) % 2 == 0) ? 0 : 4
        for (let x = off; x < GRID_X; x += 8) bg.drawLine(x, y, x, y + 3, 0)
        // subtle brick highlight
        bpx(bg, 1, y + 1, 3)
        bpx(bg, 8, y + 2, 3)
    }
    // roof eave overhang at top of strip
    bg.fillRect(0, GRID_Y, GRID_X, 3, 0)
    bg.drawLine(0, GRID_Y + 3, GRID_X - 1, GRID_Y + 3, 4)
    // window: warm lit glass, white frame, mullions, brown shutters
    bg.fillRect(1, GRID_Y + 8, 8, 8, 0)
    bg.fillRect(2, GRID_Y + 9, 6, 6, 5)
    bg.drawRect(2, GRID_Y + 9, 6, 6, 1)
    bg.drawLine(5, GRID_Y + 9, 5, GRID_Y + 14, 1)
    bg.drawLine(2, GRID_Y + 12, 7, GRID_Y + 12, 1)
    bpx(bg, 3, GRID_Y + 10, 4)
    for (let yy = GRID_Y + 9; yy < GRID_Y + 15; yy++) {
        bpx(bg, 0, yy, 10)
        bpx(bg, 9, yy, 10)
    }
    // door with panels + knob + step
    bg.fillRect(2, GRID_Y + 30, 6, 14, 10)
    bg.drawRect(2, GRID_Y + 30, 6, 14, 0)
    bg.drawRect(3, GRID_Y + 32, 4, 4, 2)
    bg.drawRect(3, GRID_Y + 38, 4, 4, 2)
    bpx(bg, 6, GRID_Y + 37, 5)
    bg.fillRect(1, GRID_Y + 44, 8, 2, 12)
    // small garden path at bottom of strip
    bg.fillRect(1, GRID_Y + ROWS * CELL - 6, 8, 6, 14)
    bpx(bg, 3, GRID_Y + ROWS * CELL - 4, 0)
    bpx(bg, 6, GRID_Y + ROWS * CELL - 2, 0)
    bpx(bg, 2, GRID_Y + ROWS * CELL - 1, 0)
}


function drawSeedBar(bg: Image) {
    // brown wooden seed bar with plank seams (PvZ style)
    bg.fillRect(0, 0, bg.width, TOP_BAR_H, 10)
    bg.drawLine(0, 0, bg.width - 1, 0, 0)
    for (let x = 20; x < bg.width; x += 26) bg.drawLine(x, 2, x, TOP_BAR_H - 1, 0)
    // wood grain flecks
    bpx(bg, 8, 12, 2); bpx(bg, 45, 8, 2); bpx(bg, 90, 22, 2); bpx(bg, 130, 10, 2)
    bpx(bg, 60, 24, 2); bpx(bg, 110, 6, 2)
    bg.drawLine(0, TOP_BAR_H - 1, bg.width - 1, TOP_BAR_H - 1, 0)
    // sun bank: white card, gold rim, sun icon + count
    bg.fillRect(2, 2, SUN_PANEL_W - 4, TOP_BAR_H - 4, 1)
    bg.fillRect(1, 3, SUN_PANEL_W - 2, TOP_BAR_H - 6, 1)
    bg.drawRect(1, 2, SUN_PANEL_W - 2, TOP_BAR_H - 4, 0)
    bg.drawRect(0, 1, SUN_PANEL_W - 1, TOP_BAR_H - 2, 5)
    bg.drawTransparentImage(imgSun(), 3, 2)
    bg.print("" + sun, 4, 16, 0, image.font5)
    // seed packets: parchment cards, portrait on top, tan cost strip
    for (let i = 0; i < PACKET_COUNT; i++) {
        let px = PACKET_X0 + i * PACKET_W
        let lift = (i == selectedPacket) ? 1 : 0
        let py = 2 - lift
        bg.fillRect(px + 1, py + 1, PACKET_W - 4, TOP_BAR_H - 4, 1)
        bg.fillRect(px, py + 2, PACKET_W - 2, TOP_BAR_H - 6, 1)
        bg.fillRect(px + 1, py + TOP_BAR_H - 11, PACKET_W - 4, 6, 14)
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
    // wooden framed track with outer shadow
    bg.drawRect(2, barY - 2, 128, 10, 0)
    bg.drawRect(3, barY - 1, 126, 8, 10)
    bg.fillRect(4, barY, 124, 6, 0)
    let prog = totalPlanned > 0 ? killedTotal / totalPlanned : 0
    if (prog > 1) prog = 1
    let fw = Math.round(124 * prog)
    if (fw > 0) {
        bg.fillRect(4, barY, fw, 6, 7)
        bg.drawLine(4, barY, 4 + fw - 1, barY, 5)
        bg.drawLine(4, barY + 5, 4 + fw - 1, barY + 5, 15)
    }
    // zombie-head marker at the end
    let mx = 4 + Math.round(124 * 0.96)
    bg.fillRect(mx, barY - 5, 7, 7, 14)
    bg.drawRect(mx, barY - 5, 7, 7, 0)
    bpx(bg, mx + 1, barY - 3, 0); bpx(bg, mx + 4, barY - 3, 0)
    bpx(bg, mx + 2, barY - 1, 0); bpx(bg, mx + 3, barY - 1, 0); bpx(bg, mx + 4, barY - 1, 0)
    // flag milestones at 25/50/75%
    for (let m = 1; m <= 3; m++) {
        let fx2 = 4 + Math.round(124 * m / 4)
        bg.drawLine(fx2, barY - 1, fx2, barY + 6, 1)
        bpx(bg, fx2 + 1, barY - 1, 3); bpx(bg, fx2 + 2, barY - 1, 3)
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
    s.data["life"] = SUN_LIFE
    s.data["ty"] = GRID_Y + Math.randomRange(10, ROWS * CELL - 10)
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
    z.data["flash"] = 0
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
    spawnTimer = 40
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
    skySunTimer = Math.randomRange(40, 120)
    shakeTimer = 0
    sunFlash = 0
    scene.cameraLocation(0, 0)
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
    bg.fill(0)
    drawLawn(bg)
    drawHouseStrip(bg)
    // wooden seed-bar strip across the top with suns
    bg.fillRect(0, 0, bg.width, TOP_BAR_H, 10)
    bg.drawLine(0, 1, bg.width - 1, 1, 4)
    bg.drawLine(0, TOP_BAR_H - 1, bg.width - 1, TOP_BAR_H - 1, 0)
    for (let x = 20; x < bg.width; x += 26) bg.drawLine(x, 2, x, TOP_BAR_H - 2, 0)
    bpx(bg, 8, 12, 2); bpx(bg, 45, 8, 2); bpx(bg, 90, 22, 2); bpx(bg, 130, 10, 2)
    bg.drawTransparentImage(imgSun(), 3, 3)
    bg.drawTransparentImage(imgSun(), 148, 15)
    // wooden title plaque: brown board, black rim, gold + maroon trim, rivets
    bg.fillRect(24, 34, 112, 40, 10)
    bg.drawRect(24, 34, 112, 40, 0)
    bg.drawRect(26, 36, 108, 36, 4)
    bg.drawRect(27, 37, 106, 34, 2)
    bpx(bg, 28, 38, 5); bpx(bg, 131, 38, 5); bpx(bg, 28, 68, 5); bpx(bg, 131, 68, 5)
    // logo with drop shadows: green plants, gold VS, gray zombies
    bg.print("PLANTS", 45, 42, 0, image.font5)
    bg.print("PLANTS", 44, 41, 7, image.font5)
    bg.print("VS", 73, 51, 0, image.font5)
    bg.print("VS", 72, 50, 5, image.font5)
    bg.print("ZOMBIES", 37, 62, 0, image.font5)
    bg.print("ZOMBIES", 36, 61, 11, image.font5)
    // cast lineup on the lawn
    bg.drawTransparentImage(imgSunflower(), 26, 78)
    bg.drawTransparentImage(imgPeashooter(), 52, 78)
    bg.drawTransparentImage(imgWallnut(), 78, 79)
    bg.drawTransparentImage(imgCherryA(), 104, 79)
    bg.drawTransparentImage(imgZombieA(), 132, 78)
    // controls hint + prompt
    bg.print("B: CARD  A: PLANT", 34, 100, 0, image.font5)
    bg.print("B: CARD  A: PLANT", 33, 99, 1, image.font5)
    bg.print("PRESS A TO PLAY", 50, 112, 1, image.font5)
    scene.setBackgroundImage(bg)
}

function showEnd(won: boolean) {
    state = won ? GState.Won : GState.GameOver
    destroyAllOfKind(kindZombie)
    destroyAllOfKind(kindPea)
    destroyAllOfKind(kindMower)
    let bg = image.create(scene.screenWidth(), scene.screenHeight())
    bg.fill(0)
    // layered frame: gold rim, wood band, black core, corner rivets
    bg.drawRect(1, 1, bg.width - 2, bg.height - 2, 5)
    bg.drawRect(2, 2, bg.width - 4, bg.height - 4, 10)
    bg.drawRect(4, 4, bg.width - 8, bg.height - 8, 0)
    bpx(bg, 6, 6, 5); bpx(bg, 153, 6, 5); bpx(bg, 6, 113, 5); bpx(bg, 153, 113, 5)
    if (won) {
        bg.drawTransparentImage(imgSun(), 8, 8)
        bg.drawTransparentImage(imgSun(), 143, 8)
        bg.print("YOU WIN!", 46, 34, 0, image.font5)
        bg.print("YOU WIN!", 45, 33, 5, image.font5)
        bg.print("LAWN SAVED", 42, 46, 0, image.font5)
        bg.print("LAWN SAVED", 41, 45, 7, image.font5)
        bg.drawTransparentImage(imgSunflower(), 28, 62)
        bg.drawTransparentImage(imgPeashooter(), 56, 62)
        bg.drawTransparentImage(imgWallnut(), 84, 63)
        bg.drawTransparentImage(imgCherryA(), 112, 63)
    } else {
        bg.print("ZOMBIES ATE", 32, 34, 0, image.font5)
        bg.print("ZOMBIES ATE", 31, 33, 3, image.font5)
        bg.print("YOUR BRAINS", 34, 46, 0, image.font5)
        bg.print("YOUR BRAINS", 33, 45, 3, image.font5)
        bg.drawTransparentImage(imgZombieA(), 40, 62)
        bg.drawTransparentImage(imgConeA(), 70, 62)
        bg.drawTransparentImage(imgBucketA(), 100, 62)
    }
    bg.print("PRESS A", 62, 96, 1, image.font5)
    scene.setBackgroundImage(bg)
}

function tryPlantOrCollect() {
    for (let s of sprites.allOfKind(kindSun)) {
        if (Math.abs(s.x - cursorX()) < 12 && Math.abs(s.y - cursorY()) < 12) {
            sun += SUN_VALUE
            addFx(s.x, s.y, 10, 3)
            addFx(s.x, s.y, 18, 6)
            sunFlash = 18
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
    addFx(p.x, p.y, 12, 5)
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
    shakeTimer = 14
    p.destroy()
}

// ---------- main loop ----------
game.onUpdate(function update() {
    frameTick++
    if (shakeTimer > 0) {
        shakeTimer--
        if (shakeTimer > 0) scene.cameraLocation(Math.randomRange(-2, 2), Math.randomRange(-1, 1))
        else scene.cameraLocation(0, 0)
    }
    if (sunFlash > 0) sunFlash--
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
            bannerTimer = 90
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
                    let interval = Math.max(80, 330 - wave * 28)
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
                        z.data["flash"] = 4
                        if (z.x < 158) z.x += 2
                        if ((pea.data["snow"] as number) == 1) z.data["frozen"] = FREEZE_FRAMES
                        addFx(pea.x, pea.y, 8, ((pea.data["snow"] as number) == 1) ? 2 : 1)
                        pea.destroy()
                        break
                    }
                }
            }

            // zombies
            for (let z of sprites.allOfKind(kindZombie)) {
                if ((z.data["flash"] as number) > 0) z.data["flash"]--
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
                    let blocked = false
                    for (let z2 of sprites.allOfKind(kindZombie)) {
                        if (z2 != z && (z2.data["row"] as number) == (z.data["row"] as number)
                            && z2.x < z.x && z.x - z2.x < 7) { blocked = true; break }
                    }
                    if (blocked) z.vx = 0
                    else z.vx = -(z.data["speed"] as number)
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
                    if (s.y >= (s.data["ty"] as number)) {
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
        // always-visible corner brackets: black shadow + pulsing white/gold
        {
            let x = GRID_X + cursorCol * CELL
            let y = GRID_Y + cursorRow * CELL
            let cc = ((Math.floor(frameTick / 12)) % 2 == 0) ? 1 : 5
            for (let pass = 0; pass < 2; pass++) {
                let col = (pass == 0) ? 0 : cc
                let ox = pass
                screen.drawLine(x + ox, y + ox, x + 3 + ox, y + ox, col)
                screen.drawLine(x + ox, y + ox, x + ox, y + 3 + ox, col)
                screen.drawLine(x + CELL - 4 + ox, y + ox, x + CELL - 1 + ox, y + ox, col)
                screen.drawLine(x + CELL - 1 + ox, y + ox, x + CELL - 1 + ox, y + 3 + ox, col)
                screen.drawLine(x + ox, y + CELL - 1 + ox, x + 3 + ox, y + CELL - 1 + ox, col)
                screen.drawLine(x + ox, y + CELL - 4 + ox, x + ox, y + CELL - 1 + ox, col)
                screen.drawLine(x + CELL - 4 + ox, y + CELL - 1 + ox, x + CELL - 1 + ox, y + CELL - 1 + ox, col)
                screen.drawLine(x + CELL - 1 + ox, y + CELL - 4 + ox, x + CELL - 1 + ox, y + CELL - 1 + ox, col)
            }
        }
        for (let i = fxList.length - 1; i >= 0; i--) {
            let fx = fxList[i]
            fx.life = fx.life - 1
            let prog = 1 - (fx.life / fx.max)
            let k = fx.kind as number
            if (k == 0) {
                // cherry bomb: white-hot core, fire rings, smoke, sparks
                let rad = Math.round(3 + prog * 14)
                screen.drawCircle(fx.x, fx.y, rad, 4)
                if (prog > 0.15) screen.drawCircle(fx.x, fx.y, Math.max(1, rad - 3), 5)
                if (prog > 0.3) screen.drawCircle(fx.x, fx.y, Math.max(1, rad - 6), 2)
                if (prog < 0.4) screen.drawCircle(fx.x, fx.y, Math.max(1, rad - 9), 1)
                if (prog > 0.15 && prog < 0.8) {
                    screen.fillRect(fx.x - 10, fx.y - 6, 2, 2, 12)
                    screen.fillRect(fx.x + 9, fx.y + 5, 2, 2, 12)
                    screen.fillRect(fx.x + 8, fx.y - 8, 2, 2, 5)
                    screen.fillRect(fx.x - 9, fx.y + 7, 2, 2, 4)
                }
            } else if (k == 1) {
                // pea splash: green burst + white droplets
                let rad = Math.round(1 + prog * 6)
                screen.drawCircle(fx.x, fx.y, rad, 7)
                if (prog > 0.3) {
                    screen.fillRect(fx.x - 3 - Math.round(prog * 4), fx.y - 2, 1, 1, 1)
                    screen.fillRect(fx.x + 3 + Math.round(prog * 4), fx.y + 1, 1, 1, 1)
                    screen.fillRect(fx.x, fx.y - 3 - Math.round(prog * 3), 1, 1, 7)
                }
            } else if (k == 2) {
                // ice burst: teal shards + white snow sparkles
                let rad = Math.round(1 + prog * 6)
                screen.drawCircle(fx.x, fx.y, rad, 6)
                if (prog > 0.3) {
                    screen.fillRect(fx.x - 4, fx.y - 4, 1, 2, 1)
                    screen.fillRect(fx.x + 4, fx.y + 2, 1, 2, 1)
                    screen.fillRect(fx.x - 1, fx.y + 4, 2, 1, 1)
                    screen.fillRect(fx.x + 1, fx.y - 5, 1, 1, 6)
                }
            } else if (k == 3) {
                // sun sparkle: rising golden rays + white glints
                if (prog < 0.85) {
                    let dy = Math.round(prog * 8)
                    screen.fillRect(fx.x - 5, fx.y - dy, 2, 2, 5)
                    screen.fillRect(fx.x + 4, fx.y - dy - 2, 2, 2, 5)
                    screen.fillRect(fx.x - 1, fx.y - dy - 4, 2, 2, 4)
                    bpxScreen(fx.x + 1, fx.y - dy + 1, 1)
                    bpxScreen(fx.x - 3, fx.y - dy + 2, 1)
                }
            } else if (k == 5) {
                // plant placed: quick expanding pop ring
                let rad = Math.round(2 + prog * 9)
                screen.drawCircle(fx.x, fx.y, rad, 1)
                if (prog < 0.6) screen.drawCircle(fx.x, fx.y, Math.max(1, rad - 3), 7)
            } else if (k == 6) {
                // sun collected: rising +25 popup
                let dy = Math.round(prog * 10)
                screen.print("+25", fx.x - 5, fx.y - dy, 0, image.font5)
                screen.print("+25", fx.x - 6, fx.y - dy - 1, 5, image.font5)
            } else {
                // zombie poof: gray smoke puffs + bone-white flash
                let rad = Math.round(2 + prog * 7)
                screen.drawCircle(fx.x - 2, fx.y - 1, rad, 12)
                screen.drawCircle(fx.x + 3, fx.y + 1, Math.max(1, rad - 2), 11)
                if (prog > 0.4) screen.drawCircle(fx.x, fx.y - 3, Math.max(1, rad - 4), 1)
            }
            if (fx.life <= 0) fxList.splice(i, 1)
        }
        // hit feedback: white/red flash rings on recently-hit zombies
        for (let z of sprites.allOfKind(kindZombie)) {
            if ((z.data["flash"] as number) > 0) {
                screen.drawCircle(z.x, z.y, 8, 1)
                screen.drawCircle(z.x, z.y, 6, 3)
            }
        }
        // sun counter flash while collecting
        if (sunFlash > 0) {
            screen.drawRect(0, 0, SUN_PANEL_W - 1, TOP_BAR_H - 1, 5)
        }
        if (state == GState.Banner) {
            let bw = bannerText.length * 4 + 20
            let bx = 80 - bw / 2
            screen.fillRect(bx + 2, 50, bw, 20, 0)
            screen.fillRect(bx, 48, bw, 20, 10)
            screen.drawRect(bx, 48, bw, 20, 0)
            screen.drawRect(bx + 1, 49, bw - 2, 18, 5)
            screen.fillRect(bx + 1, 49, 2, 2, 5)
            screen.fillRect(bx + bw - 3, 49, 2, 2, 5)
            screen.fillRect(bx + 1, 64, 2, 2, 5)
            screen.fillRect(bx + bw - 3, 64, 2, 2, 5)
            let tcol = (bannerText.indexOf("HUGE") >= 0) ? 3 : 5
            screen.print(bannerText, 82 - bannerText.length * 2, 56, 0, image.font5)
            screen.print(bannerText, 81 - bannerText.length * 2, 55, tcol, image.font5)
        }
    }
})

showTitle()
info.setScore(0)
