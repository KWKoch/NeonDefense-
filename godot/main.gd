extends Node2D
## Neon Defense - Godot trial (build 355 playstyle + combat polish). Local trial: no sign-in, no cloud saves.

const W := 600.0
const H := 800.0
const GROUND := 732.0
const TURRET_Y := GROUND - 14.0
const CURV := 14.0
const OZ_Y := 439.0
const BS := 640.0
const LEVELS := 80
const BARREL_SPREAD := 0.0595
const SAVE_PATH := "user://nd_godot_trial.json"

const C := {
	"cyan": Color("#00f0ff"), "magenta": Color("#ff2bd6"), "lime": Color("#b6ff00"), "violet": Color("#9d4dff"),
	"orange": Color("#ff8a00"), "amber": Color("#ffc400"), "yellow": Color("#fff200"), "red": Color("#ff3860"),
	"blue": Color("#3d8bff"), "mint": Color("#6dffb0"), "steel": Color("#dfeaf2"), "ice": Color("#8fdcff"),
	"phantom": Color("#8fa8ff"), "leech": Color("#ff5c8a"), "tender": Color("#00ffc8"), "egg": Color("#ffd35a"),
	"regen": Color("#d58bff"), "hatch": Color("#ffb36b"),
}

# Mob table from build 355 (index.html MOB).
const MOB := {
	"rock":    {"name": "Meteor", "r": 19.0, "hp": 4.0, "vy": 38.0, "dmg": 8.0, "col": "orange", "res": [1.0, 1.0, 1.0], "unlock": 1},
	"small":   {"name": "Fragment", "r": 10.0, "hp": 1.0, "vy": 62.0, "dmg": 4.0, "col": "violet", "res": [1.0, 1.0, 1.0], "unlock": 7},
	"dart":    {"name": "Dart", "r": 13.0, "hp": 1.2, "vy": 92.0, "dmg": 6.0, "col": "magenta", "res": [1.0, 0.5, 1.6], "unlock": 3},
	"invader": {"name": "Invader", "r": 14.0, "hp": 3.0, "vy": 0.0, "dmg": 7.0, "col": "lime", "res": [1.0, 0.7, 1.5], "unlock": 5},
	"chunk":   {"name": "Splitter", "r": 28.0, "hp": 12.0, "vy": 14.0, "dmg": 18.0, "col": "violet", "res": [0.6, 1.5, 0.8], "unlock": 7},
	"swarm":   {"name": "Swarmer", "r": 8.0, "hp": 0.6, "vy": 100.0, "dmg": 3.0, "col": "mint", "res": [1.0, 1.8, 0.7], "unlock": 9},
	"orb":     {"name": "Plasma orb", "r": 8.0, "hp": 1.0, "vy": 130.0, "dmg": 8.0, "col": "yellow", "res": [1.5, 1.0, 0.2], "unlock": 10},
	"shield":  {"name": "Shield drone", "r": 17.0, "hp": 7.0, "vy": 40.0, "dmg": 10.0, "col": "blue", "res": [0.4, 0.8, 1.8], "unlock": 13},
	"brute":   {"name": "Brute", "r": 30.0, "hp": 28.0, "vy": 22.0, "dmg": 25.0, "col": "steel", "res": [0.5, 1.5, 0.7], "unlock": 18},
	"phantom": {"name": "Phantom", "r": 13.0, "hp": 3.0, "vy": 55.0, "dmg": 7.0, "col": "phantom", "res": [1.3, 0.5, 1.0], "unlock": 15},
	"leech":   {"name": "Latcher", "r": 12.0, "hp": 2.0, "vy": 72.0, "dmg": 8.0, "col": "leech", "res": [0.8, 1.2, 1.5], "unlock": 21},
	"tender":  {"name": "Hive tender", "r": 18.0, "hp": 9.0, "vy": 28.0, "dmg": 10.0, "col": "tender", "res": [0.7, 1.3, 1.2], "unlock": 28},
	"egg":     {"name": "Egg sac", "r": 24.0, "hp": 18.0, "vy": 70.0, "dmg": 12.0, "col": "egg", "res": [0.6, 1.5, 1.2], "unlock": 32},
	"regen":   {"name": "Hydra cell", "r": 20.0, "hp": 10.0, "vy": 30.0, "dmg": 12.0, "col": "regen", "res": [0.6, 1.3, 1.4], "unlock": 36},
	"hatch":   {"name": "Swarmling", "r": 7.0, "hp": 0.6, "vy": 115.0, "dmg": 3.0, "col": "hatch", "res": [1.0, 1.5, 1.0], "unlock": 32},
	"boss":    {"name": "Boss", "r": 56.0, "hp": 260.0, "vy": 14.0, "dmg": 9999.0, "col": "red", "res": [0.8, 1.2, 1.1], "unlock": 10},
}
const COST := {"rock": 2, "dart": 3, "chunk": 6, "swarm": 5, "shield": 10, "brute": 12, "phantom": 5, "leech": 5, "tender": 7, "egg": 10, "regen": 7, "invader": 3}
const BOSSES := {10: "Formation Commander", 20: "Rock Hauler", 30: "Hive Mother", 40: "Core Dreadnought", 50: "Prism Warden", 60: "Ring Leviathan", 70: "Overgrown Dreadnought", 80: "Ring Sovereign"}

const DEFS := ["mortar", "laser", "cryo", "rail"]
const WNAME := {"turret": "Turret", "mortar": "Mortar", "laser": "Laser", "cryo": "Cryo gun", "rail": "Railgun"}
const WPRICE := {"mortar": 15, "laser": 50, "cryo": 35, "rail": 35}
const WCOL := {"turret": "cyan", "mortar": "amber", "laser": "magenta", "cryo": "ice", "rail": "steel"}
const WDESC := {
	"mortar": "Blast shells on clusters. Holds 2, reloads slowly.",
	"laser": "Locks onto the toughest mob and burns hotter over time.",
	"cryo": "Freezing cloud on packs. Frozen mobs shatter.",
	"rail": "Charged slug punches through a line. Breaks armor.",
}

# Cards (subset of build 355 CARDS).
const CARDS := [
	{"id": "rate", "w": "turret", "t": 1, "max": 3, "name": "Rapid Fire", "txt": "+8% fire rate"},
	{"id": "dmg", "w": "turret", "t": 1, "max": 3, "name": "Heavy Rounds", "txt": "+25% damage"},
	{"id": "barrel", "w": "turret", "t": 1, "max": 2, "name": "Spread Shot", "txt": "+1 barrel, each round weaker"},
	{"id": "pierce", "w": "turret", "t": 1, "max": 1, "name": "Piercing Rounds", "txt": "Bullets pass through one more mob"},
	{"id": "crit", "w": "turret", "t": 1, "max": 3, "name": "Critical Rounds", "txt": "+10% crit chance"},
	{"id": "frag", "w": "turret", "t": 2, "max": 3, "name": "Explosive Rounds", "txt": "Shots splash for +30% blast damage", "req": "dmg"},
	{"id": "repair", "w": "base", "t": 1, "max": 9, "name": "Repair", "txt": "Restore 25% base health"},
	{"id": "mortpow", "w": "mortar", "t": 1, "max": 5, "name": "Mortar Power", "txt": "+27% shell damage"},
	{"id": "mortwide", "w": "mortar", "t": 1, "max": 3, "name": "Wide Shells", "txt": "+15% blast radius"},
	{"id": "mortfast", "w": "mortar", "t": 1, "max": 4, "name": "Fast Loader", "txt": "-12% reload time"},
	{"id": "mortcluster", "w": "mortar", "t": 2, "max": 1, "name": "Cluster Shells", "txt": "Evolve: shells split into 3 blasts", "evo": true, "req": "mortpow"},
	{"id": "lpow", "w": "laser", "t": 1, "max": 5, "name": "Beam Power", "txt": "+27% laser damage"},
	{"id": "lheat", "w": "laser", "t": 1, "max": 4, "name": "Hotter Beam", "txt": "+50% top heat"},
	{"id": "lsplit", "w": "laser", "t": 2, "max": 1, "name": "Split Beam", "txt": "Evolve: second beam at 60% power", "evo": true, "req": "lpow"},
	{"id": "cypow", "w": "cryo", "t": 1, "max": 5, "name": "Cold Power", "txt": "+27% cryo damage"},
	{"id": "cywide", "w": "cryo", "t": 1, "max": 3, "name": "Wide Burst", "txt": "+12% burst size"},
	{"id": "cyfast", "w": "cryo", "t": 1, "max": 4, "name": "Fast Chill", "txt": "-10% recharge"},
	{"id": "cybrit", "w": "cryo", "t": 2, "max": 1, "name": "Brittle", "txt": "Evolve: frozen mobs take +40% damage", "evo": true, "req": "cypow"},
	{"id": "rpow", "w": "rail", "t": 1, "max": 5, "name": "Slug Power", "txt": "+27% railgun damage"},
	{"id": "rfast", "w": "rail", "t": 1, "max": 4, "name": "Quick Charge", "txt": "-10% charge time"},
	{"id": "rtwin", "w": "rail", "t": 2, "max": 1, "name": "Twin Rail", "txt": "Evolve: a second slug follows", "evo": true, "req": "rpow"},
]
const UPCOST := {"dmg": 10, "rate": 10, "pierce": 30, "armor": 12, "mortdmg": 12, "ldps": 12, "cydps": 12, "rdmg": 12}
const UPNAME := {"dmg": "Hard Hitter", "rate": "Rapid Fire", "pierce": "Pierce", "armor": "Hull", "mortdmg": "Mortar Damage", "ldps": "Laser Damage", "cydps": "Cryo Damage", "rdmg": "Railgun Damage"}
const UPW := {"dmg": "turret", "rate": "turret", "pierce": "turret", "armor": "base", "mortdmg": "mortar", "ldps": "laser", "cydps": "cryo", "rdmg": "rail"}

# ---------- persistent profile (local only) ----------
var P := {"best": 0, "cry": 0, "wown": {}, "load": [], "up": {}, "sfx": true, "runs": 0}

# ---------- run state ----------
var state := "menu"      # menu, levels, arsenal, playing, cards, paused, won, lost
var sel := 1
var n := 1
var enemies := []
var bullets := []
var shells := []
var parts := []
var rings := []
var floats := []
var lines := []
var clouds := []
var slugs := []
var events := []
var wave := 0
var NW := 6
var wave_t := 0.0
var span := 12.0
var spawned_done := false
var hp := 125.0
var max_hp := 125.0
var time := 0.0
var shake := 0.0
var flash := 0.0
var hitstop := 0.0
var banner := ""
var banner_sub := ""
var banner_t := 0.0
var bst := {}
var offer := []
var power_fx := []
var kills := 0
var leaks := 0
var cry_run := 0
var top := 0.0     # extra band above the field on tall screens
var bot := 0.0     # extra band below the ground on tall screens

var tx := 300.0
var tcool := 0.0
var trecoil := 0.0
var input_x := 300.0
var input_active := false
var tidle := 0.0

var mort := 2
var mort_t := 0.0
var las = null
var las2 = null
var las_t := 0.0
var cryo_t := 0.0
var rail = null
var rail_t := 0.0
var boss = null
var tools := {}

var reduced := false
var stars := []
var buildings := []
var fps_hist := []
var show_fps := true
var shot_mode := ""
var shot_frames := 0
var autoplay := false
var font: Font
var snd := {}
var players := []
var snd_last := {}

func _ready() -> void:
	font = ThemeDB.fallback_font
	load_save()
	reduced = OS.has_feature("mobile") and false
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	for i in 90:
		stars.append({"x": rng.randf() * W, "y": rng.randf() * 1400.0 - 400.0, "s": rng.randf_range(0.6, 1.8), "p": rng.randf() * TAU})
	var bx := 0.0
	while bx < W:
		var bw := rng.randf_range(26, 60)
		buildings.append({"x": bx, "w": bw, "h": rng.randf_range(18, 70), "seed": rng.randi()})
		bx += bw + rng.randf_range(2, 8)
	setup_audio()
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--shot="):
			shot_mode = a.substr(7)
		if a == "--autoplay":
			autoplay = true
	if shot_mode != "":
		setup_shot()
	layout()
	get_viewport().size_changed.connect(layout)

func layout() -> void:
	var vs := get_viewport_rect().size
	var s: float = vs.x / W
	var vh: float = vs.y / s
	top = max(0.0, min(420.0, floor((vh - H) * 0.55)))
	bot = max(0.0, vh - H - top)
	scale = Vector2(s, s)
	position = Vector2(0, top * s)

func arc(x: float) -> float:
	var u := (x - W / 2.0) / (W / 2.0)
	return -CURV * (1.0 - u * u)

func ty() -> float:
	return TURRET_Y + arc(tx)

func DL(k: int) -> float:
	if k <= 5: return float(k)
	if k <= 40: return 5.0 + (k - 5) * 9.0 / 7.0
	return 50.0 + (k - 40)

func DX(k: int) -> float:
	return min(50.0, DL(k))

func OX(k: int) -> float:
	if k <= 5: return float(k)
	return 5.0 + (k - 5) * 4.0 / 7.0

const HP_SOFT := {6: 0.75, 7: 0.85, 8: 0.45, 9: 0.5, 10: 0.48, 11: 0.28, 12: 0.3, 13: 0.11, 14: 0.13, 15: 0.14, 16: 0.09, 17: 0.04, 18: 0.038, 19: 0.025, 20: 0.02, 21: 0.016, 22: 0.009, 23: 0.008, 24: 0.009, 25: 0.0055}
func hp_soft(k: int) -> float:
	var x: float = min(25.0, OX(k))
	var a := int(floor(x))
	var b: int = min(25, a + 1)
	var f := x - a
	var va: float = HP_SOFT.get(a, 1.0)
	var vb: float = HP_SOFT.get(b, 1.0)
	return va * pow(vb / va, f)

func hp_scale(k: int) -> float:
	var d := DL(k)
	return hp_soft(k) * pow(1.07, d - 1.0) * (1.0 + 0.09 * pow(max(0.0, d - 12.0), 2))

func is_boss(k: int) -> bool:
	return BOSSES.has(k)

func wave_count(k: int) -> int:
	if k == LEVELS: return 30
	if k == 10: return 12
	var d := int(round(DX(k)))
	var b := 6
	if d <= 1: b = 6
	elif d <= 5: b = [0, 6, 8, 8, 9, 10][d]
	elif d <= 20: b = 12 + int(round((d - 6) * 3.0 / 14.0))
	else: b = 15 + int(round((d - 20) * 5.0 / 30.0))
	return b + (4 if is_boss(k) else 0)

func wave_dens(k: int) -> float:
	if k <= 5: return [0.0, 0.55, 0.8, 0.9, 1.0, 1.15][k]
	return max(1.0, min(1.3, pow(20.0 / wave_count(k), 0.7)))

# ---------- save ----------
func load_save() -> void:
	if FileAccess.file_exists(SAVE_PATH):
		var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			for k in P.keys():
				if d.has(k): P[k] = d[k]
	P["best"] = int(P["best"])
	P["cry"] = int(P["cry"])

func save() -> void:
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	f.store_string(JSON.stringify(P))

func up(id: String) -> int:
	return int(P["up"].get(id, 0))

func owned(w: String) -> bool:
	return bool(P["wown"].get(w, false))

# Second base defense slot: Keith, Dec 28 2026, "Unlock second slot when first opens."
# The first base defense slot opens when the Mortar is unlocked (needed to play level 2),
# so in this Godot trial the second slot opens at that same moment.
func slot_max() -> int:
	return 2 if owned("mortar") else 1

func loadout() -> Array:
	var out := []
	for w in P["load"]:
		if owned(w) and DEFS.has(w) and not out.has(w):
			out.append(w)
	return out.slice(0, slot_max())

# ---------- stats ----------
func st_rate() -> float: return 0.36 * pow(0.96, up("rate") / 4.0)
func st_dmg() -> float: return pow(1.12, up("dmg") / 2.0)
func st_slide() -> float: return 300.0 + 45.0 * up("rate") / 4.0
func st_armor() -> float: return 125.0 + 15.0 * up("armor")
func barrels() -> int: return 1 + int(bst.get("barrel", 0))
func pierce_n() -> int: return up("pierce") + int(bst.get("pierce", 0))
func turret_dmg() -> float: return st_dmg() * pow(1.25, bst.get("dmg", 0))
func mort_dmg() -> float: return 20.0 * pow(1.18, up("mortdmg") / 4.0) * pow(1.27, bst.get("mortpow", 0))
func mort_r() -> float: return (64.0 + 4.0 * up("mortdmg")) * pow(1.15, bst.get("mortwide", 0))
func mort_rech() -> float: return 7.0 * pow(0.9, up("mortdmg") / 4.0) * pow(0.88, bst.get("mortfast", 0))
func las_dps() -> float: return 4.0 * pow(1.18, up("ldps") / 4.0) * pow(1.27, bst.get("lpow", 0))
func cryo_dps() -> float: return 2.1 * pow(1.18, up("cydps") / 4.0) * pow(1.27, bst.get("cypow", 0))
func cryo_r() -> float: return 70.0 * pow(1.12, bst.get("cywide", 0))
func cryo_rech() -> float: return 6.0 * pow(0.9, bst.get("cyfast", 0))
func rail_dmg() -> float: return 18.0 * pow(1.18, up("rdmg") / 4.0) * pow(1.27, bst.get("rpow", 0))
func rail_chg() -> float: return 2.6 * pow(0.9, bst.get("rfast", 0))

func bcount(id: String) -> int:
	return int(bst.get(id, 0))

# ---------- level flow ----------
func start_level(k: int) -> void:
	if k >= 2 and not owned("mortar"):
		banner = "Unlock the Mortar to play level 2"
		banner_sub = "Buy it in the Arsenal"
		banner_t = 2.5
		play("deny")
		return
	n = k
	NW = wave_count(n)
	wave = 0
	enemies = []; bullets = []; shells = []; parts = []; rings = []; floats = []; lines = []; clouds = []; slugs = []; power_fx = []
	bst = {}
	hp = st_armor(); max_hp = hp
	tx = W / 2; input_x = tx; tcool = 0; trecoil = 0; input_active = false; tidle = 0
	tools = {}
	for w in loadout():
		tools[w] = true
	mort = 2; mort_t = 0; las = null; las2 = null; las_t = 0; cryo_t = 0; rail = null; rail_t = 0; boss = null
	kills = 0; leaks = 0; cry_run = 0
	shake = 0; flash = 0; hitstop = 0
	state = "playing"
	P["runs"] = int(P["runs"]) + 1
	start_wave(1)
	banner = ("Boss level " if is_boss(n) else "Level ") + str(n)
	banner_sub = BOSSES.get(n, "")
	banner_t = 2.2

func roster(k: int) -> Array:
	var out := []
	for key in ["rock", "dart", "invader", "chunk", "swarm", "shield", "phantom", "brute", "leech", "tender", "egg", "regen"]:
		if int(MOB[key]["unlock"]) <= k:
			out.append(key)
	if k == 1:
		out = ["invader", "rock"]
	return out

func start_wave(w: int) -> void:
	wave = w
	wave_t = 0.0
	events = []
	spawned_done = false
	var rng := RandomNumberGenerator.new()
	rng.seed = n * 7919 + w * 131 + 7
	var fin := w == NW
	if is_boss(n) and fin:
		events.append({"t": 1.2, "kind": "boss"})
		span = 9999.0
		set_banner("FINAL WAVE", BOSSES[n], 2.0)
		return
	var elite := w % 5 == 0 and not fin
	var dl := DL(n)
	span = 10.0 + 0.5 * dl if dl <= 10 else 15.0 + min(5.0, dl * 0.1)
	set_banner(("ELITE WAVE " if elite else "WAVE ") + str(w) + " / " + str(NW), "", 1.6)
	if n == 1 and w == 1:
		events.append({"t": 1.0, "kind": "row", "count": 5})
		return
	var budget := 1.4 * (5.2 + 0.7 * DX(n)) * (1.0 + 0.03 * (w - 1)) * wave_dens(n) * (1.5 if elite else 1.0)
	var pool := roster(n)
	var t := 0.8
	var guard := 0
	while budget > 0 and guard < 80:
		guard += 1
		var k: String = pool[rng.randi() % pool.size()]
		var c: int = COST.get(k, 3)
		if c > budget + 2 and guard > 3:
			k = "rock"; c = 2
		budget -= c
		if k == "invader":
			events.append({"t": t, "kind": "row", "count": 4 + rng.randi() % 3})
			budget -= 6
			t += rng.randf_range(1.6, 2.6)
		elif k == "swarm":
			var x := rng.randf_range(60, W - 60)
			for i in 5:
				events.append({"t": t + i * 0.12, "kind": "mob", "k": "swarm", "x": x + rng.randf_range(-40, 40)})
			t += rng.randf_range(1.2, 2.0)
		else:
			events.append({"t": t, "kind": "mob", "k": k, "x": rng.randf_range(40, W - 40)})
			t += rng.randf_range(0.5, 1.4) * (1.0 if n > 5 else 1.4)
	if elite:
		events.append({"t": span * 0.5, "kind": "mob", "k": "brute" if n >= 18 else "chunk", "x": rng.randf_range(80, W - 80), "elite": true})

func set_banner(a: String, b: String, t: float) -> void:
	banner = a; banner_sub = b; banner_t = t

func spawn(k: String, x: float, y: float, opt := {}) -> Dictionary:
	var m: Dictionary = MOB[k]
	var e := {
		"type": k, "x": x, "y": y, "r": float(m["r"]), "vy": float(m["vy"]), "vx": 0.0,
		"col": C[m["col"]], "res": m["res"], "dmg": float(m["dmg"]), "dead": false,
		"flash": 0.0, "rec": 0.0, "ph": randf() * TAU, "slow": 0.0, "frozen": 0.0, "burn": 0.0, "burn_t": 0.0,
		"num_t": 0.0, "elite": bool(opt.get("elite", false)), "boss": k == "boss", "t": 0.0, "latched": false,
	}
	var hpf: float = float(m["hp"]) * hp_scale(n) * (1.0 + 0.1 * (wave - 1))
	if e["elite"]:
		hpf *= 1.6
		e["r"] *= 1.15
	if k == "boss":
		hpf = 260.0 * hp_scale(n) * (1.0 + 0.35 * (n / 10.0 - 1.0))
		e["bk"] = n
		e["home"] = 150.0
		e["wind"] = 0.0
		e["atk"] = 4.0
		e["phase"] = 1
		e["r"] = 56.0
		boss = e
	e["hp"] = hpf
	e["maxhp"] = hpf
	if k == "dart":
		e["vx"] = randf_range(-30, 30)
	if k == "invader":
		e["vy"] = 0.0
		e["dir"] = 1.0 if x < W / 2 else -1.0
		e["step"] = 0.0
		e["row_y"] = y
	if k == "phantom":
		e["blink"] = randf_range(1.2, 2.2)
	enemies.append(e)
	return e

func spawn_row(count: int) -> void:
	var gap := 52.0
	var x0 := W / 2 - gap * (count - 1) / 2.0
	for i in count:
		var e := spawn("invader", x0 + i * gap, -30.0 - top)
		e["dir"] = 1.0

func pick_wave(w: int) -> bool:
	var pe := 99 if n <= 5 else 6
	return w >= 2 and (w <= 1 + pe or (w - 1 - pe) % 2 == 0)

func wave_cleared() -> bool:
	if not spawned_done:
		return false
	for e in enemies:
		if not e["dead"]:
			return false
	return true

func next_wave() -> void:
	if wave >= NW:
		win()
		return
	if pick_wave(wave + 1):
		offer = offer_cards()
		if offer.size() > 0:
			state = "cards"
			return
	start_wave(wave + 1)

func eligible(c: Dictionary) -> bool:
	if c["w"] != "turret" and c["w"] != "base" and not tools.has(c["w"]):
		return false
	if bcount(c["id"]) >= int(c["max"]):
		return false
	if c.has("req") and bcount(c["req"]) < 1:
		return false
	if c["id"] == "repair" and hp >= max_hp * 0.95:
		return false
	return true

func offer_cards() -> Array:
	var pool := []
	for c in CARDS:
		if eligible(c):
			var wgt := 3.0 if c["t"] == 1 else 1.2
			if n <= 5 and c["w"] == "turret": wgt *= 2.0
			pool.append({"c": c, "w": wgt})
	var out := []
	while out.size() < 3 and pool.size() > 0:
		var tot := 0.0
		for q in pool: tot += q["w"]
		var r := randf() * tot
		var i := 0
		while i < pool.size() - 1:
			r -= pool[i]["w"]
			if r <= 0: break
			i += 1
		out.append(pool[i]["c"])
		pool.remove_at(i)
	return out

func pick_card(i: int) -> void:
	if state != "cards" or i < 0 or i >= offer.size():
		return
	var c: Dictionary = offer[i]
	bst[c["id"]] = bcount(c["id"]) + 1
	if c["id"] == "repair":
		hp = min(max_hp, hp + max_hp * 0.25)
	var label := "EVOLUTION" if c.get("evo", false) else "UPGRADE"
	power_fx.append({"t": 0.0, "label": label, "name": c["name"], "col": C[WCOL.get(c["w"], "lime")]})
	rings.append({"x": tx, "y": ty() - 10, "r": 8.0, "max": 120.0, "life": 0.6, "t": 0.0, "col": C[WCOL.get(c["w"], "lime")]})
	rings.append({"x": tx, "y": ty() - 10, "r": 4.0, "max": 70.0, "life": 0.4, "t": 0.0, "col": Color.WHITE})
	for j in 18:
		var a := randf() * TAU
		parts.append({"x": tx, "y": ty() - 10, "vx": cos(a) * randf_range(80, 260), "vy": sin(a) * randf_range(80, 260), "life": 0.6, "max": 0.6, "col": C[WCOL.get(c["w"], "lime")], "s": randf_range(2, 4), "line": true})
	play("evo" if c.get("evo", false) else "upgrade")
	offer = []
	state = "playing"
	start_wave(wave + 1)

func win() -> void:
	state = "won"
	var pay := 12 + int(round(4 * DL(n)))
	if hp >= max_hp * 0.999: pay += 5
	cry_run += pay
	P["cry"] = int(P["cry"]) + cry_run
	P["best"] = max(int(P["best"]), n)
	if n == 1 and int(P["cry"]) < WPRICE["mortar"] and not owned("mortar"):
		P["cry"] = WPRICE["mortar"]
	save()
	play("win")

func lose() -> void:
	state = "lost"
	P["cry"] = int(P["cry"]) + int(cry_run / 2.0)
	save()
	play("lose")

# ---------- simulation ----------
func _process(delta: float) -> void:
	var dt: float = min(delta, 0.05)
	fps_hist.append(delta)
	if fps_hist.size() > 120: fps_hist.pop_front()
	if shot_mode != "":
		shot_step()
	if state == "playing":
		if hitstop > 0.0 and not reduced:
			hitstop -= dt
		else:
			sim(dt)
		if autoplay:
			auto_play(dt)
	else:
		for p in parts: step_part(p, dt)
		parts = parts.filter(func(p): return p["life"] > 0)
	banner_t = max(0.0, banner_t - dt)
	queue_redraw()

func sim(dt: float) -> void:
	time += dt
	shake = max(0.0, shake - dt * 3.0)
	flash = max(0.0, flash - dt * 3.0)
	wave_t += dt
	while events.size() > 0 and events[0]["t"] <= wave_t:
		var ev: Dictionary = events.pop_front()
		match ev["kind"]:
			"row": spawn_row(ev["count"])
			"boss": spawn("boss", W / 2, -100.0 - top)
			_: 
				var e := spawn(ev["k"], ev["x"], -30.0 - top, ev)
	if events.is_empty():
		spawned_done = true
	update_turret(dt)
	update_bullets(dt)
	update_mortar(dt)
	update_laser(dt)
	update_cryo(dt)
	update_rail(dt)
	update_enemies(dt)
	for p in parts: step_part(p, dt)
	parts = parts.filter(func(p): return p["life"] > 0)
	for r in rings: r["t"] += dt
	rings = rings.filter(func(r): return r["t"] < r["life"])
	for f in floats:
		f["t"] += dt; f["y"] -= 40.0 * dt
	floats = floats.filter(func(f): return f["t"] < f["life"])
	for l in lines: l["t"] += dt
	lines = lines.filter(func(l): return l["t"] < l["life"])
	for p in power_fx: p["t"] += dt
	power_fx = power_fx.filter(func(p): return p["t"] < 1.8)
	enemies = enemies.filter(func(e): return not e["dead"])
	if hp <= 0:
		lose()
		return
	if wave_cleared():
		next_wave()

func step_part(p: Dictionary, dt: float) -> void:
	p["life"] -= dt
	p["x"] += p["vx"] * dt
	p["y"] += p["vy"] * dt
	p["vy"] += 60.0 * dt

func burst(x: float, y: float, col: Color, cnt: int, spd: float, s := 2.5, line := false) -> void:
	if parts.size() > 500: return
	for i in cnt:
		var a := randf() * TAU
		var v := randf_range(spd * 0.3, spd)
		parts.append({"x": x, "y": y, "vx": cos(a) * v, "vy": sin(a) * v, "life": randf_range(0.3, 0.7), "max": 0.7, "col": col, "s": randf_range(s * 0.6, s * 1.3), "line": line})

func ring(x: float, y: float, r0: float, r1: float, life: float, col: Color) -> void:
	rings.append({"x": x, "y": y, "r": r0, "max": r1, "life": life, "t": 0.0, "col": col})

func float_txt(x: float, y: float, txt: String, col: Color, size := 16) -> void:
	if floats.size() > 40: return
	floats.append({"x": x, "y": y, "txt": txt, "col": col, "t": 0.0, "life": 0.8, "size": size})

func live() -> Array:
	return enemies.filter(func(e): return not e["dead"] and e["y"] > -top - 10)

# damage kinds: 0 kinetic, 1 blast, 2 energy
func guard_of(e: Dictionary):
	if e["type"] == "shield" or e["boss"]:
		return null
	for g in enemies:
		if g["dead"] or g["type"] != "shield": continue
		if g["y"] > e["y"] and abs(g["x"] - e["x"]) < 70.0 and g["y"] - e["y"] < 150.0:
			return g
	return null

func hurt(e: Dictionary, amt: float, kind: int, src := "") -> void:
	if e["dead"] or amt <= 0:
		return
	var g = guard_of(e)
	if g != null and kind != 2:
		hurt(g, amt * 0.8, kind, src)
		return
	var res: float = e["res"][kind]
	if e["type"] == "brute" or e["elite"]:
		if kind == 0 and src != "rail": res *= 0.8
	if src == "rail" and (e["type"] == "brute" or e["elite"] or e["boss"]):
		res = max(res, 1.6)
	var d := amt * res
	if e["frozen"] > 0:
		d *= 1.4 if bcount("cybrit") else 1.15
	var before: float = e["hp"]
	e["hp"] -= d
	e["flash"] = 0.14
	if not reduced:
		e["rec"] = 1.0
	var big: bool = d >= e["maxhp"] * (0.012 if e["boss"] else 0.2)
	if big and e["num_t"] <= 0:
		float_txt(e["x"] + randf_range(-8, 8), e["y"] - e["r"] - 6, str(int(round(d))) if d >= 10 else str(snapped(d, 0.1)), Color.WHITE if not (src == "crit") else C["yellow"], 15)
		e["num_t"] = 0.3
	if e["boss"] and d >= e["maxhp"] * 0.01:
		hitstop = max(hitstop, 0.035)
	if e["hp"] <= 0:
		kill(e)
	else:
		play("hit" if not big else "hitbig")

func kill(e: Dictionary) -> void:
	if e["dead"]: return
	e["dead"] = true
	kills += 1
	cry_run += 1 if e["r"] < 25 else 2
	var big: bool = e["boss"] or e["type"] == "brute" or e["type"] == "chunk" or e["r"] >= 24.0
	burst(e["x"], e["y"], e["col"], 22 if big else 12, 260 if big else 180, 3.0, true)
	burst(e["x"], e["y"], Color.WHITE, 6, 120, 2.0)
	ring(e["x"], e["y"], 4, e["r"] * 2.6, 0.35, e["col"])
	ring(e["x"], e["y"], 2, e["r"] * 1.2, 0.18, Color.WHITE)
	if big:
		hitstop = max(hitstop, 0.07)
		shake = max(shake, 0.5)
		play("killbig")
	else:
		play("kill")
	if e["type"] == "chunk":
		for i in 3:
			var f := spawn("small", e["x"] + (i - 1) * 18.0, e["y"])
			f["vx"] = (i - 1) * 40.0
	if e["type"] == "egg":
		for i in 4:
			spawn("hatch", e["x"] + randf_range(-20, 20), e["y"] + randf_range(-10, 10))
	if e["boss"]:
		flash = 1.0
		shake = 1.0
		for i in 4:
			ring(e["x"], e["y"], 10, 80 + i * 50, 0.6 + i * 0.1, Color.WHITE if i % 2 == 0 else e["col"])
		boss = null

func update_enemies(dt: float) -> void:
	var sp := 1.0 + DX(n) * 0.01
	for e in enemies:
		if e["dead"]: continue
		e["t"] += dt
		e["flash"] = max(0.0, e["flash"] - dt)
		e["rec"] = max(0.0, e["rec"] - dt * 6.0)
		e["num_t"] = max(0.0, e["num_t"] - dt)
		e["frozen"] = max(0.0, e["frozen"] - dt)
		e["slow"] = max(0.0, e["slow"] - dt)
		if e["burn_t"] > 0:
			e["burn_t"] -= dt
			hurt(e, e["burn"] * dt, 2)
			if e["dead"]: continue
		var k: float = 0.0 if e["frozen"] > 0 else (0.5 if e["slow"] > 0 else 1.0)
		var t: String = e["type"]
		if e["boss"]:
			update_boss(e, dt)
			continue
		if e["latched"]:
			hp -= e["dmg"] * 0.15 * dt
			e["hp"] += e["dmg"] * 0.15 * dt
			continue
		match t:
			"invader":
				e["x"] += e["dir"] * 46.0 * dt * k * sp
				e["step"] += dt * k
				if e["x"] < 24 or e["x"] > W - 24:
					e["dir"] = -e["dir"]
					e["x"] = clamp(e["x"], 24, W - 24)
					e["y"] += 26.0
				if e["step"] > 3.2:
					e["step"] = 0
					e["y"] += 22.0
			"dart":
				e["y"] += e["vy"] * dt * k * sp
				e["x"] += sin(e["t"] * 3.0 + e["ph"]) * 70.0 * dt
			"phantom":
				e["y"] += e["vy"] * dt * k * sp
				e["blink"] -= dt
				if e["blink"] <= 0:
					e["blink"] = randf_range(1.4, 2.4)
					burst(e["x"], e["y"], e["col"], 6, 80)
					e["x"] = clamp(e["x"] + randf_range(-110, 110), 30, W - 30)
					burst(e["x"], e["y"], e["col"], 6, 80)
			_:
				e["y"] += e["vy"] * dt * k * sp
				e["x"] += e["vx"] * dt
		if t == "regen":
			e["hp"] = min(e["maxhp"], e["hp"] + e["maxhp"] * 0.07 * dt)
		if t == "tender":
			for o in enemies:
				if o != e and not o["dead"] and o["hp"] < o["maxhp"] and Vector2(o["x"] - e["x"], o["y"] - e["y"]).length() < 110:
					o["hp"] = min(o["maxhp"], o["hp"] + o["maxhp"] * 0.04 * dt)
		e["x"] = clamp(e["x"], 10, W - 10)
		if t == "leech" and e["y"] >= OZ_Y + arc(e["x"]) - 4:
			e["latched"] = true
			e["y"] = OZ_Y + arc(e["x"]) - 4
			continue
		if e["y"] + e["r"] * 0.5 >= GROUND + arc(e["x"]):
			e["dead"] = true
			leaks += 1
			hp -= e["dmg"]
			shake = max(shake, 0.6)
			flash = max(flash, 0.35)
			ring(e["x"], GROUND + arc(e["x"]), 4, 60, 0.4, C["red"])
			float_txt(e["x"], GROUND - 40, "-" + str(int(e["dmg"])), C["red"], 18)
			play("leak")

func update_boss(e: Dictionary, dt: float) -> void:
	var bk: int = e["bk"]
	if e["y"] < e["home"]:
		e["y"] += 40.0 * dt
	else:
		e["x"] = W / 2 + sin(e["t"] * 0.45) * 170.0
		e["y"] = e["home"] + sin(e["t"] * 0.9) * 12.0 + max(0.0, e["t"] - 40.0) * 1.2
	if e["phase"] == 1 and e["hp"] < e["maxhp"] * 0.5:
		e["phase"] = 2
		ring(e["x"], e["y"], 10, 160, 0.6, Color.WHITE)
		ring(e["x"], e["y"], 6, 110, 0.5, e["col"])
		burst(e["x"], e["y"], Color.WHITE, 24, 300, 3, true)
		flash = 0.6
		play("phase")
	e["atk"] -= dt * (1.4 if e["phase"] == 2 else 1.0)
	if e["atk"] <= 0.9 and e["wind"] <= 0:
		e["wind"] = 0.9
	if e["wind"] > 0:
		e["wind"] -= dt
		if e["wind"] <= 0:
			e["atk"] = 4.5
			boss_attack(e)
	if e["y"] > GROUND - 80:
		hp = 0

func boss_attack(e: Dictionary) -> void:
	var bk: int = e["bk"]
	play("bossshot")
	if bk == 20 or bk == 50:
		for i in 3 + e["phase"]:
			var r := spawn("rock", e["x"] + randf_range(-50, 50), e["y"] + 40)
			r["vx"] = randf_range(-30, 30)
	elif bk == 30 or bk == 70:
		for i in 5:
			spawn("hatch" if i % 2 == 0 else "swarm", e["x"] + randf_range(-60, 60), e["y"] + 40)
		if e["phase"] == 2: spawn("egg", e["x"], e["y"] + 50)
	elif bk == 40 or bk == 60 or bk == 80:
		for i in 3:
			spawn("orb", e["x"] + (i - 1) * 30, e["y"] + 50)
		if randf() < 0.5: spawn("shield", e["x"] + randf_range(-80, 80), e["y"] + 60)
	else:
		for i in 2 + e["phase"]:
			spawn("dart", e["x"] + randf_range(-50, 50), e["y"] + 40)
		if randf() < 0.5:
			spawn("orb", e["x"], e["y"] + 50)

# ---------- turret ----------
func pick_target():
	var best = null
	var bk := -1e9
	for e in enemies:
		if e["dead"] or e["y"] < -top + 4 or e["type"] == "orb": continue
		var k: float = e["y"] + (40.0 if e["boss"] else 0.0)
		if k > bk:
			bk = k
			best = e
	return best

func aim_for(e: Dictionary) -> float:
	var vy: float = max(10.0, e["vy"]) if e["type"] != "invader" else 12.0
	var t: float = max(0.0, (ty() - 24 - e["y"]) / BS)
	return clamp(e["x"] + e["vx"] * t, 24, W - 24)

func in_line(e) -> bool:
	if e == null: return false
	var nb := barrels()
	for i in nb:
		var a := (i - (nb - 1) / 2.0) * BARREL_SPREAD
		var d: float = ty() - 24 - e["y"]
		if d < 0: return true
		var bx: float = tx + sin(a) * 24 + tan(a) * d
		if abs(bx - e["x"]) <= e["r"] + 4:
			return true
	return false

func update_turret(dt: float) -> void:
	tcool -= dt
	trecoil = max(0.0, trecoil - dt * 6)
	var rate_mul := pow(1.08, bcount("rate"))
	if input_active or autoplay_manual:
		tx += (clamp(input_x, 24, W - 24) - tx) * min(1.0, dt * 22)
		if tcool <= 0 and enemies.any(func(e): return not e["dead"] and e["y"] > -top):
			fire()
			tcool = max(0.04, st_rate() / rate_mul)
	else:
		var tg = pick_target()
		var aim := W / 2.0
		if tg != null: aim = aim_for(tg)
		var st: float = st_slide() * dt * (1.0 if tg != null else 0.5)
		tx += clamp(aim - tx, -st, st)
		if tcool <= 0:
			if in_line(tg):
				fire(); tcool = max(0.04, st_rate() / rate_mul); tidle = 0
			elif tg != null:
				tidle += dt
				if tidle > 0.06:
					fire(); tcool = max(0.04, st_rate() / rate_mul); tidle = 0
		else:
			tidle = 0
	tx = clamp(tx, 20, W - 20)

var autoplay_manual := false

func fire() -> void:
	var nb := barrels()
	var base := turret_dmg()
	var spr: float = pow(0.85, nb - 1)
	for i in nb:
		var a := (i - (nb - 1) / 2.0) * BARREL_SPREAD
		var crit := randf() < 0.1 * bcount("crit")
		var dmg: float = base * spr * (2.0 if crit else 1.0)
		bullets.append({"x": tx + sin(a) * 24, "y": ty() - 24, "vx": sin(a) * BS, "vy": -cos(a) * BS, "dmg": dmg, "pierce": pierce_n(), "hits": [], "crit": crit})
	trecoil = 1.0
	ring(tx, ty() - 34, 3, 9 + 2.5 * nb, 0.12, C["cyan"])
	play("shot")

func update_bullets(dt: float) -> void:
	for b in bullets:
		b["x"] += b["vx"] * dt
		b["y"] += b["vy"] * dt
		for e in enemies:
			if e["dead"] or b["hits"].has(e): continue
			if abs(e["x"] - b["x"]) < e["r"] + 3 and abs(e["y"] - b["y"]) < e["r"] + 8:
				b["hits"].append(e)
				hurt(e, b["dmg"], 0, "crit" if b["crit"] else "turret")
				if bcount("frag") > 0:
					for o in enemies:
						if o != e and not o["dead"] and Vector2(o["x"] - e["x"], o["y"] - e["y"]).length() < 50:
							hurt(o, b["dmg"] * 0.3 * bcount("frag"), 1)
					ring(e["x"], e["y"], 3, 40, 0.2, C["orange"])
				burst(b["x"], b["y"], C["cyan"], 3, 90, 2)
				if b["pierce"] > 0:
					b["pierce"] -= 1
					b["dmg"] *= 0.5
				else:
					b["dead"] = true
					break
	bullets = bullets.filter(func(b): return not b.get("dead", false) and b["y"] > -top - 20 and b["x"] > -20 and b["x"] < W + 20)

# ---------- mortar ----------
func update_mortar(dt: float) -> void:
	if tools.has("mortar"):
		if mort < 2 + 0:
			mort_t += dt
			if mort_t >= mort_rech():
				mort_t = 0; mort += 1
		if mort > 0:
			var tgt = mortar_aim()
			if tgt.size() > 0:
				mort -= 1
				var fly := 0.9
				shells.append({"sx": 70.0, "sy": GROUND - 10, "tx": tgt[0], "ty": tgt[1] + 30.0 * fly, "t": 0.0, "dur": fly, "x": 70.0, "y": GROUND - 10})
				play("launch")
	for sh in shells:
		sh["t"] += dt
		var k: float = min(1.0, sh["t"] / sh["dur"])
		sh["x"] = sh["sx"] + (sh["tx"] - sh["sx"]) * k
		sh["y"] = sh["sy"] + (sh["ty"] - sh["sy"]) * k - sin(k * PI) * 200.0
		if parts.size() < 420:
			parts.append({"x": sh["x"], "y": sh["y"], "vx": randf_range(-14, 14), "vy": randf_range(-14, 14), "life": 0.5, "max": 0.9, "col": C["amber"], "s": 2.2, "line": false})
		if k >= 1.0 and not sh.get("done", false):
			sh["done"] = true
			mortar_boom(sh["tx"], sh["ty"], mort_r(), mort_dmg())
	shells = shells.filter(func(s): return not s.get("done", false))

func mortar_aim() -> Array:
	var best := []
	var bs := 0.0
	var R := mort_r()
	for e in enemies:
		if e["dead"] or e["y"] < 40 - top or e["y"] > GROUND - 60: continue
		var s := 0.0
		for o in enemies:
			if o["dead"]: continue
			if Vector2(o["x"] - e["x"], o["y"] - e["y"]).length() < R + o["r"]:
				s += min(o["hp"], mort_dmg()) * o["res"][1]
		s += e["y"] * 0.01
		var claimed := false
		for sh in shells:
			if Vector2(sh["tx"] - e["x"], sh["ty"] - e["y"]).length() < R * 0.85: claimed = true
		if claimed: s *= 0.3
		if s > bs:
			bs = s
			best = [e["x"], e["y"]]
	return best

func mortar_boom(x: float, y: float, R: float, dmg: float) -> void:
	ring(x, y, 10, R, 0.5, C["amber"])
	ring(x, y, 6, R * 0.6, 0.32, C["orange"])
	ring(x, y, 4, R * 1.35, 0.7, Color.WHITE)
	burst(x, y, C["orange"], 24, 260, 3)
	burst(x, y, C["amber"], 10, 160, 4)
	shake = min(1.0, shake + 0.8)
	flash = max(flash, 0.25)
	play("boom")
	for e in enemies:
		if e["dead"]: continue
		if Vector2(e["x"] - x, e["y"] - y).length() < R + e["r"]:
			hurt(e, dmg, 1, "mortar")
	if bcount("mortcluster") > 0:
		for i in 3:
			var a := i * TAU / 3 + 0.5
			var cx := x + cos(a) * R * 0.9
			var cy := y + sin(a) * R * 0.9
			ring(cx, cy, 4, R * 0.5, 0.35, C["amber"])
			burst(cx, cy, C["orange"], 8, 160, 2)
			for e in enemies:
				if not e["dead"] and Vector2(e["x"] - cx, e["y"] - cy).length() < R * 0.5 + e["r"]:
					hurt(e, dmg * 0.4, 1, "mortar")

# ---------- laser ----------
func las_target(ex = null):
	var b = null
	var bh := -1.0
	for e in enemies:
		if e["dead"] or e == ex or e["y"] < -top + 4 or e["y"] > GROUND - 4 or e["type"] == "orb": continue
		if e["hp"] > bh:
			bh = e["hp"]; b = e
	return b

func update_laser(dt: float) -> void:
	if not tools.has("laser"):
		las = null; las2 = null
		return
	if las != null and (las["e"]["dead"] or las["e"]["y"] > GROUND):
		las = null; las_t = 0.6
	if las == null:
		las_t -= dt
		if las_t <= 0:
			var e = las_target()
			if e != null: las = {"e": e, "t": 0.0}
	if las != null:
		las["t"] += dt
		var heat: float = 1.0 + min(2.0 + 0.5 * bcount("lheat"), las["t"] * 0.6) * (1.0 + 0.5 * bcount("lheat"))
		hurt(las["e"], las_dps() * heat * dt, 2, "laser")
		if bcount("lsplit") > 0:
			if las2 == null or las2["dead"] or las2 == las["e"]:
				las2 = las_target(las["e"])
			if las2 != null:
				hurt(las2, las_dps() * 0.6 * dt, 2, "laser")
		else:
			las2 = null

# ---------- cryo ----------
func update_cryo(dt: float) -> void:
	for cl in clouds:
		cl["t"] += dt
		for e in enemies:
			if e["dead"] or e["type"] == "orb": continue
			if Vector2(e["x"] - cl["x"], e["y"] - cl["y"]).length() < cl["R"] + e["r"] * 0.5:
				if not cl["hit"].has(e):
					cl["hit"].append(e)
					e["frozen"] = max(e["frozen"], 2.0)
				hurt(e, cryo_dps() * dt * 2.0, 2, "cryo")
	clouds = clouds.filter(func(c): return c["t"] < c["dur"])
	if not tools.has("cryo"): return
	cryo_t -= dt
	if cryo_t <= 0:
		var p = cryo_aim()
		if p.size() > 0:
			cryo_t = cryo_rech()
			var R := cryo_r()
			clouds.append({"x": p[0], "y": p[1], "R": R, "t": 0.0, "dur": 2.2, "hit": []})
			ring(p[0], p[1], 6, R, 0.3, Color.WHITE)
			burst(p[0], p[1], C["ice"], 16, 140, 2.5)
			play("cryo")

func cryo_aim() -> Array:
	var best := []
	var bs := 0
	var R := cryo_r()
	for e in enemies:
		if e["dead"] or e["y"] < 60 - top or e["y"] > GROUND - 120 or e["type"] == "orb": continue
		var s := 0
		for o in enemies:
			if not o["dead"] and Vector2(o["x"] - e["x"], o["y"] - e["y"]).length() < R:
				s += 1
		if e["y"] > GROUND - 260: s += 3
		if s > bs:
			bs = s; best = [e["x"], e["y"]]
	return best

# ---------- railgun ----------
func update_rail(dt: float) -> void:
	for s in slugs:
		s["t"] += dt
	slugs = slugs.filter(func(s): return s["t"] < 0.35)
	if not tools.has("rail"): return
	if rail == null:
		rail_t -= dt
		if rail_t <= 0 and pick_target() != null:
			var a = rail_aim()
			if a != null:
				rail = {"a": a, "t": 0.0, "max": rail_chg()}
		return
	rail["t"] += dt
	if rail["t"] < rail["max"] * 0.7:
		var a2 = rail_aim()
		if a2 != null: rail["a"] = lerp_angle(rail["a"], a2, min(1.0, dt * 4))
	if rail["t"] >= rail["max"]:
		rail_fire(rail["a"], 1.0)
		if bcount("rtwin") > 0:
			rail_fire(rail["a"] + 0.04, 0.6)
		rail = null
		rail_t = 0.8

func rail_from() -> Vector2:
	return Vector2(W - 60, GROUND + arc(W - 60) - 16)

func rail_aim():
	var best = null
	var bs := -1.0
	var o := rail_from()
	for e in enemies:
		if e["dead"] or e["y"] < -top or e["y"] > GROUND - 40: continue
		var s: float = e["y"] + (200.0 if e["type"] == "brute" or e["elite"] or e["boss"] else 0.0)
		if s > bs:
			bs = s; best = e
	if best == null: return null
	return atan2(best["y"] - o.y, best["x"] - o.x)

func rail_fire(a: float, k: float) -> void:
	var o := rail_from()
	var d := Vector2(cos(a), sin(a))
	var end := o + d * 1400.0
	slugs.append({"a": o, "b": end, "t": 0.0})
	shake = max(shake, 0.45)
	play("rail")
	var hits := []
	for e in enemies:
		if e["dead"]: continue
		var p := Vector2(e["x"], e["y"])
		var t: float = clamp((p - o).dot(d), 0, 1400)
		if (o + d * t).distance_to(p) < e["r"] + 6:
			hits.append(e)
	for e in hits:
		hurt(e, rail_dmg() * k, 0, "rail")
	burst(o.x, o.y, C["steel"], 8, 160, 2, true)

# ---------- drawing ----------
func glow_circle(p: Vector2, r: float, col: Color, a := 0.25) -> void:
	draw_circle(p, r * 1.9, Color(col, a * 0.25))
	draw_circle(p, r * 1.4, Color(col, a * 0.45))

func glow_line(a: Vector2, b: Vector2, col: Color, w: float) -> void:
	draw_line(a, b, Color(col, 0.18), w * 3.2)
	draw_line(a, b, Color(col, 0.35), w * 1.9)
	draw_line(a, b, col, w)

func glow_arc(p: Vector2, r: float, a0: float, a1: float, col: Color, w: float) -> void:
	draw_arc(p, r, a0, a1, 40, Color(col, 0.2), w * 3.0)
	draw_arc(p, r, a0, a1, 40, col, w)

func text(s: String, p: Vector2, size: int, col: Color, align := HORIZONTAL_ALIGNMENT_CENTER, width := -1.0) -> void:
	var w := width if width > 0 else W
	var x := p.x
	draw_string(font, Vector2(x + 1.5, p.y + 1.5), s, align, w if align != HORIZONTAL_ALIGNMENT_LEFT else -1, size, Color(0, 0, 0, 0.7))
	draw_string(font, Vector2(x, p.y), s, align, w if align != HORIZONTAL_ALIGNMENT_LEFT else -1, size, col)

func _draw() -> void:
	var off := Vector2.ZERO
	if shake > 0 and not reduced:
		off = Vector2(randf_range(-1, 1), randf_range(-1, 1)) * shake * 9.0
	draw_set_transform(off, 0, Vector2.ONE)
	draw_background()
	if state in ["playing", "cards", "paused", "won", "lost"]:
		draw_field()
	draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
	match state:
		"menu": draw_menu()
		"levels": draw_levels()
		"arsenal": draw_arsenal()
		"playing": draw_hud()
		"cards":
			draw_hud(); draw_cards()
		"paused":
			draw_hud(); draw_pause()
		"won", "lost":
			draw_hud(); draw_result()
	if banner_t > 0 and state != "menu":
		var a: float = min(1.0, banner_t * 2.0)
		text(banner, Vector2(0, 250), 40, Color(C["cyan"], a))
		if banner_sub != "":
			text(banner_sub, Vector2(0, 284), 20, Color(C["amber"], a))
	if flash > 0:
		draw_rect(Rect2(-10, -top - 10, W + 20, H + top + bot + 20), Color(1, 0.3, 0.4, flash * 0.18) if hp < max_hp else Color(1, 1, 1, flash * 0.2))

func draw_background() -> void:
	draw_rect(Rect2(-20, -top - 20, W + 40, H + top + bot + 40), Color("#04030d"))
	for i in 12:
		var yy := -top + i * (H + top + bot) / 12.0
		draw_rect(Rect2(-20, yy, W + 40, (H + top + bot) / 12.0 + 1), Color(0.05 + i * 0.004, 0.02, 0.12 + i * 0.006, 0.35))
	for s in stars:
		var y: float = s["y"]
		if y < -top - 5 or y > GROUND: continue
		var tw: float = 0.5 + 0.5 * sin(time * 1.5 + s["p"])
		draw_circle(Vector2(s["x"], y), s["s"], Color(0.8, 0.9, 1.0, 0.35 + 0.45 * tw))

func ground_pts(dy := 0.0) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in 25:
		var x := i * W / 24.0
		pts.append(Vector2(x, GROUND + arc(x) + dy))
	return pts

func draw_field() -> void:
	# ozone line
	var oz := PackedVector2Array()
	for i in 25:
		var x := i * W / 24.0
		oz.append(Vector2(x, OZ_Y + arc(x)))
	draw_polyline(oz, Color(C["mint"], 0.25), 6.0)
	for i in 24:
		if i % 2 == 0:
			draw_line(oz[i], oz[i + 1], Color(C["mint"], 0.7), 1.5)
	# city
	for b in buildings:
		var gy: float = GROUND + arc(b["x"] + b["w"] / 2) + 4
		draw_rect(Rect2(b["x"], gy, b["w"], b["h"] + 20), Color("#0b0820"))
		draw_rect(Rect2(b["x"], gy, b["w"], b["h"] + 20), Color(C["violet"], 0.35), false, 1.0)
		var sd: int = b["seed"]
		for wy in 4:
			for wx in 3:
				if (sd >> (wy * 3 + wx)) & 1:
					draw_rect(Rect2(b["x"] + 6 + wx * 12, gy + 8 + wy * 12, 5, 6), Color(C["amber"], 0.55))
	draw_rect(Rect2(-20, GROUND + 60, W + 40, bot + 200), Color("#06040f"))
	var gp := ground_pts()
	draw_polyline(gp, Color(C["cyan"], 0.2), 8.0)
	draw_polyline(gp, C["cyan"], 2.0)
	# base health bar along the ground
	var frac: float = clamp(hp / max_hp, 0, 1)
	draw_line(Vector2(20, GROUND + 26), Vector2(W - 20, GROUND + 26), Color(1, 1, 1, 0.12), 6.0)
	draw_line(Vector2(20, GROUND + 26), Vector2(20 + (W - 40) * frac, GROUND + 26), C["lime"] if frac > 0.35 else C["red"], 6.0)
	for cl in clouds:
		var a: float = 1.0 - cl["t"] / cl["dur"]
		draw_circle(Vector2(cl["x"], cl["y"]), cl["R"], Color(C["ice"], 0.12 + 0.1 * a))
		glow_arc(Vector2(cl["x"], cl["y"]), cl["R"], 0, TAU, Color(C["ice"], 0.4 + 0.4 * a), 2.0)
	for e in enemies:
		if not e["dead"]:
			draw_mob(e)
	for s in shells:
		draw_circle(Vector2(s["x"], s["y"]), 5, C["amber"])
		draw_circle(Vector2(s["x"], s["y"]), 9, Color(C["amber"], 0.3))
	for b in bullets:
		var p := Vector2(b["x"], b["y"])
		var v := Vector2(b["vx"], b["vy"]).normalized()
		glow_line(p, p - v * 16, C["yellow"] if b["crit"] else C["cyan"], 3.0)
	for s in slugs:
		var a: float = 1.0 - s["t"] / 0.35
		draw_line(s["a"], s["b"], Color(C["steel"], a * 0.3), 12.0)
		draw_line(s["a"], s["b"], Color(1, 1, 1, a), 3.0)
	if las != null and tools.has("laser") and not las["e"]["dead"]:
		draw_beam(las["e"], 1.0)
		if las2 != null and not las2["dead"]:
			draw_beam(las2, 0.6)
	for p in parts:
		var a: float = clamp(p["life"] / p["max"], 0, 1)
		if p["line"]:
			var v := Vector2(p["vx"], p["vy"])
			var l: float = min(14.0, v.length() * 0.06)
			draw_line(Vector2(p["x"], p["y"]), Vector2(p["x"], p["y"]) - v.normalized() * l, Color(p["col"], a), p["s"] * 0.7)
		else:
			draw_circle(Vector2(p["x"], p["y"]), p["s"] * (0.5 + 0.5 * a), Color(p["col"], a))
	for r in rings:
		var k: float = r["t"] / r["life"]
		var rr: float = r["r"] + (r["max"] - r["r"]) * (1.0 - pow(1.0 - k, 2))
		draw_arc(Vector2(r["x"], r["y"]), rr, 0, TAU, 40, Color(r["col"], 1.0 - k), 3.0 * (1.0 - k) + 0.5)
	draw_turret()
	draw_bases()
	for f in floats:
		var a: float = 1.0 - f["t"] / f["life"]
		text(f["txt"], Vector2(f["x"] - 60, f["y"]), f["size"], Color(f["col"], a), HORIZONTAL_ALIGNMENT_CENTER, 120)
	for p in power_fx:
		var a: float = clamp((1.8 - p["t"]) * 1.5, 0, 1)
		var yy: float = ty() - 80 - p["t"] * 20
		text(p["label"], Vector2(0, yy), 18, Color(p["col"], a))
		text(p["name"], Vector2(0, yy + 24), 22, Color(1, 1, 1, a))

func draw_beam(e: Dictionary, k: float) -> void:
	var o := Vector2(W - 130, GROUND + arc(W - 130) - 22)
	var t := Vector2(e["x"], e["y"])
	var heat: float = 1.0 + min(3.0, (las["t"] if las != null else 0.0) * 0.6)
	draw_line(o, t, Color(C["magenta"], 0.25), 10.0 * k)
	draw_line(o, t, Color(C["magenta"], 0.8), (2.0 + heat) * k)
	draw_line(o, t, Color(1, 1, 1, 0.9), 1.5 * k)
	draw_circle(t, 6 + heat * 2, Color(1, 0.8, 1, 0.5))

func draw_mob(e: Dictionary) -> void:
	var t: String = e["type"]
	var p := Vector2(e["x"], e["y"])
	var r: float = e["r"]
	var col: Color = e["col"]
	var bob := 0.0
	var tilt := 0.0
	if not reduced:
		bob = sin(time * 3.0 + e["ph"]) * 2.0
		tilt = sin(time * 2.2 + e["ph"]) * 0.08
	p.y += bob
	var sx := 1.0
	var sy := 1.0
	if e["rec"] > 0 and not reduced:
		sx = 1.0 + 0.18 * e["rec"]
		sy = 1.0 - 0.18 * e["rec"]
		p.y -= 3.0 * e["rec"]
	if e["boss"]:
		var pulse: float = 1.0 if reduced else 1.0 + 0.04 * sin(time * 4.0)
		sx *= pulse; sy *= pulse
	draw_set_transform(position + (p * scale.x) + shake_off() * scale.x, tilt, Vector2(sx, sy) * scale.x)
	glow_circle(Vector2.ZERO, r, col, 0.35)
	match t:
		"rock", "small":
			var pts := PackedVector2Array()
			for i in 8:
				var a := i * TAU / 8
				var rr := r * (0.82 + 0.18 * sin(i * 2.7 + e["ph"]))
				pts.append(Vector2(cos(a), sin(a)) * rr)
			pts.append(pts[0])
			draw_colored_polygon(pts, Color(col, 0.25))
			draw_polyline(pts, col, 2.2)
			draw_line(Vector2(0, -r * 1.1), Vector2(r * 0.3, -r * 2.2), Color(col, 0.5), 2.0)
		"dart":
			var pts := PackedVector2Array([Vector2(0, r * 1.3), Vector2(-r * 0.8, -r), Vector2(0, -r * 0.4), Vector2(r * 0.8, -r)])
			draw_colored_polygon(pts, Color(col, 0.3))
			pts.append(pts[0])
			draw_polyline(pts, col, 2.0)
		"invader":
			draw_rect(Rect2(-r * 0.8, -r * 0.5, r * 1.6, r), Color(col, 0.25))
			draw_rect(Rect2(-r * 0.8, -r * 0.5, r * 1.6, r), col, false, 2.0)
			draw_rect(Rect2(-r * 0.45, -r * 0.2, r * 0.25, r * 0.3), col)
			draw_rect(Rect2(r * 0.2, -r * 0.2, r * 0.25, r * 0.3), col)
			var leg: float = sin(time * 8 + e["ph"]) * 3
			draw_line(Vector2(-r * 0.6, r * 0.5), Vector2(-r * 0.9, r * 0.9 + leg), col, 2)
			draw_line(Vector2(r * 0.6, r * 0.5), Vector2(r * 0.9, r * 0.9 - leg), col, 2)
			draw_line(Vector2(-r * 0.4, -r * 0.5), Vector2(-r * 0.7, -r), col, 2)
			draw_line(Vector2(r * 0.4, -r * 0.5), Vector2(r * 0.7, -r), col, 2)
		"chunk":
			draw_circle(Vector2.ZERO, r, Color(col, 0.2))
			glow_arc(Vector2.ZERO, r, 0, TAU, col, 2.5)
			for i in 3:
				var a := i * TAU / 3 + 0.4
				draw_circle(Vector2(cos(a), sin(a)) * r * 0.45, r * 0.22, Color(col, 0.7))
		"swarm", "hatch":
			var pts := PackedVector2Array([Vector2(0, r), Vector2(-r, -r * 0.6), Vector2(r, -r * 0.6)])
			draw_colored_polygon(pts, col)
		"orb":
			draw_circle(Vector2.ZERO, r, col)
			draw_circle(Vector2.ZERO, r * 1.8, Color(col, 0.25))
		"shield":
			draw_circle(Vector2.ZERO, r * 0.7, Color(col, 0.4))
			glow_arc(Vector2.ZERO, r, 0, TAU, col, 2)
			glow_arc(Vector2(0, -10), 72, PI * 1.1, PI * 1.9, Color(col, 0.8), 2.5)
		"brute":
			var pts := PackedVector2Array()
			for i in 6:
				var a := i * TAU / 6 + PI / 6
				pts.append(Vector2(cos(a), sin(a)) * r)
			draw_colored_polygon(pts, Color("#2a3440"))
			pts.append(pts[0])
			draw_polyline(pts, col, 3.0)
			draw_rect(Rect2(-r * 0.4, -r * 0.15, r * 0.8, r * 0.25), C["red"])
		"phantom":
			var pts := PackedVector2Array([Vector2(0, -r), Vector2(r * 0.8, 0), Vector2(0, r), Vector2(-r * 0.8, 0)])
			draw_colored_polygon(pts, Color(col, 0.25))
			pts.append(pts[0])
			draw_polyline(pts, Color(col, 0.8), 2)
		"leech":
			draw_circle(Vector2.ZERO, r, Color(col, 0.35))
			glow_arc(Vector2.ZERO, r, 0, TAU, col, 2)
			for i in 4:
				var a := PI * 0.2 + i * PI * 0.2
				draw_line(Vector2(cos(a), sin(a)) * r, Vector2(cos(a), sin(a)) * r * 1.6, col, 1.5)
		"tender":
			glow_arc(Vector2.ZERO, r, 0, TAU, col, 2)
			draw_line(Vector2(-r * 0.5, 0), Vector2(r * 0.5, 0), col, 3)
			draw_line(Vector2(0, -r * 0.5), Vector2(0, r * 0.5), col, 3)
		"egg":
			draw_colored_polygon(PackedVector2Array([Vector2(0, -r), Vector2(r * 0.8, 0), Vector2(r * 0.5, r * 0.8), Vector2(-r * 0.5, r * 0.8), Vector2(-r * 0.8, 0)]), Color(col, 0.3))
			glow_arc(Vector2.ZERO, r * 0.9, 0, TAU, col, 2)
		"regen":
			glow_arc(Vector2.ZERO, r, 0, TAU, col, 2)
			glow_arc(Vector2.ZERO, r * 0.55, time * 2, time * 2 + PI * 1.5, col, 2)
		"boss":
			draw_boss(e)
		_:
			draw_circle(Vector2.ZERO, r, col)
	if e["elite"]:
		glow_arc(Vector2.ZERO, r + 6, 0, TAU, C["yellow"], 1.5)
	if e["frozen"] > 0:
		draw_circle(Vector2.ZERO, r * 1.1, Color(C["ice"], 0.35))
	elif e["slow"] > 0:
		draw_circle(Vector2.ZERO, r * 1.05, Color(C["ice"], 0.15))
	if e["flash"] > 0:
		draw_circle(Vector2.ZERO, r * 0.95, Color(1, 1, 1, 0.75 * e["flash"] / 0.14))
	draw_set_transform(position + shake_off() * scale.x, 0, scale)
	if e["hp"] < e["maxhp"] and not e["boss"]:
		var f: float = clamp(e["hp"] / e["maxhp"], 0, 1)
		draw_rect(Rect2(p.x - r, p.y - r - 9, r * 2, 3), Color(0, 0, 0, 0.5))
		draw_rect(Rect2(p.x - r, p.y - r - 9, r * 2 * f, 3), col)

func shake_off() -> Vector2:
	if shake > 0 and not reduced:
		# current draw offset is not tracked; recompute is random so keep zero to avoid jitter between layers
		return Vector2.ZERO
	return Vector2.ZERO

func return_transform(p: Vector2, tilt: float, sx: float, sy: float) -> void:
	draw_set_transform(position + p * scale.x, tilt, Vector2(sx, sy) * scale.x)

func draw_boss(e: Dictionary) -> void:
	var r: float = e["r"]
	var col: Color = e["col"]
	var bk: int = e["bk"]
	if bk == 20:
		col = C["orange"]
	elif bk == 30:
		col = C["tender"]
	elif bk == 40:
		col = C["steel"]
	var hull := PackedVector2Array([Vector2(-r * 1.3, 0), Vector2(-r * 0.7, -r * 0.5), Vector2(r * 0.7, -r * 0.5), Vector2(r * 1.3, 0), Vector2(r * 0.8, r * 0.45), Vector2(-r * 0.8, r * 0.45)])
	draw_colored_polygon(hull, Color("#160a22"))
	hull.append(hull[0])
	draw_polyline(hull, col, 3.0)
	glow_arc(Vector2(0, -r * 0.2), r * 0.45, PI, TAU, col, 2.5)
	draw_circle(Vector2(0, r * 0.1), r * 0.18, Color(col, 0.6 + 0.3 * sin(time * 6)))
	for i in 4:
		draw_circle(Vector2(-r * 0.9 + i * r * 0.6, r * 0.25), 3.5, C["yellow"])
	if e["wind"] > 0:
		var k: float = e["wind"] / 0.9
		for j in 2:
			var rr: float = r * (1.3 + k * 1.2) + j * 14
			for s in 12:
				var a0 := s * TAU / 12 + time * 2
				draw_arc(Vector2.ZERO, rr, a0, a0 + TAU / 24, 6, Color(C["red"], 0.9), 2.5)

func draw_turret() -> void:
	var p := Vector2(tx, ty())
	var rec: float = trecoil * 4.0
	glow_circle(p, 22, C["cyan"], 0.3)
	draw_colored_polygon(PackedVector2Array([p + Vector2(-26, 12), p + Vector2(-18, -8), p + Vector2(18, -8), p + Vector2(26, 12)]), Color("#071a26"))
	draw_polyline(PackedVector2Array([p + Vector2(-26, 12), p + Vector2(-18, -8), p + Vector2(18, -8), p + Vector2(26, 12), p + Vector2(-26, 12)]), C["cyan"], 2.0)
	glow_line(p + Vector2(0, -4 + rec), p + Vector2(0, -34 + rec), C["cyan"], 6.0)
	draw_circle(p + Vector2(0, -2), 12, Color("#06202c"))
	draw_arc(p + Vector2(0, -2), 12, PI, TAU, 20, C["cyan"], 2.0)

func draw_bases() -> void:
	if tools.has("mortar"):
		var p := Vector2(70, GROUND + arc(70) - 6)
		draw_rect(Rect2(p.x - 16, p.y - 8, 32, 12), Color("#221a05"))
		draw_rect(Rect2(p.x - 16, p.y - 8, 32, 12), C["amber"], false, 2)
		glow_line(p + Vector2(0, -6), p + Vector2(8, -26), C["amber"], 5)
		text(str(mort), p + Vector2(-5, -30), 14, C["amber"], HORIZONTAL_ALIGNMENT_LEFT)
	if tools.has("laser"):
		var p := Vector2(W - 130, GROUND + arc(W - 130) - 6)
		draw_colored_polygon(PackedVector2Array([p + Vector2(-14, 4), p + Vector2(0, -20), p + Vector2(14, 4)]), Color("#26061f"))
		draw_polyline(PackedVector2Array([p + Vector2(-14, 4), p + Vector2(0, -20), p + Vector2(14, 4), p + Vector2(-14, 4)]), C["magenta"], 2)
	if tools.has("cryo"):
		var p := Vector2(130, GROUND + arc(130) - 6)
		draw_circle(p + Vector2(0, -8), 11, Color("#06202a"))
		glow_arc(p + Vector2(0, -8), 11, 0, TAU, C["ice"], 2)
		for i in 3:
			var a := i * PI / 3
			draw_line(p + Vector2(0, -8) - Vector2(cos(a), sin(a)) * 7, p + Vector2(0, -8) + Vector2(cos(a), sin(a)) * 7, C["ice"], 1.5)
	if tools.has("rail"):
		var o := rail_from()
		var a: float = rail["a"] if rail != null else -PI * 0.7
		draw_rect(Rect2(o.x - 14, o.y - 2, 28, 12), Color("#141a20"))
		draw_rect(Rect2(o.x - 14, o.y - 2, 28, 12), C["steel"], false, 2)
		var d := Vector2(cos(a), sin(a))
		glow_line(o, o + d * 30, C["steel"], 4)
		if rail != null:
			var k: float = rail["t"] / rail["max"]
			draw_line(o + d * 34, o + d * 34 + d * 400 * k, Color(C["steel"], 0.25), 1.0)
			glow_arc(o, 18, -PI / 2, -PI / 2 + TAU * k, C["steel"], 2)

# ---------- UI ----------
var buttons := []   # {rect, id, arg}

func btn(rect: Rect2, label: String, id: String, arg = null, col := Color("#00f0ff"), size := 22, enabled := true, sub := "") -> void:
	var c := col if enabled else Color(0.4, 0.4, 0.5)
	draw_rect(rect, Color(c, 0.10))
	draw_rect(rect, c, false, 2.0)
	draw_rect(rect.grow(3), Color(c, 0.15), false, 3.0)
	var yy := rect.position.y + rect.size.y / 2 + size * 0.36 - (8 if sub != "" else 0)
	text(label, Vector2(rect.position.x, yy), size, c, HORIZONTAL_ALIGNMENT_CENTER, rect.size.x)
	if sub != "":
		text(sub, Vector2(rect.position.x, yy + 20), 14, Color(c, 0.8), HORIZONTAL_ALIGNMENT_CENTER, rect.size.x)
	if enabled:
		buttons.append({"rect": rect, "id": id, "arg": arg})

func panel(rect: Rect2, col := Color("#00f0ff")) -> void:
	draw_rect(rect, Color(0.02, 0.01, 0.06, 0.92))
	draw_rect(rect, col, false, 2.0)

func fps() -> float:
	if fps_hist.is_empty(): return 0
	var s := 0.0
	for d in fps_hist: s += d
	return fps_hist.size() / max(0.0001, s)

func draw_menu() -> void:
	buttons = []
	text("NEON DEFENSE", Vector2(0, 230), 58, C["cyan"])
	text("GODOT TRIAL", Vector2(0, 272), 26, C["magenta"])
	text("Local trial: no sign-in, progress saved on this device only", Vector2(0, 306), 14, Color(1, 1, 1, 0.6))
	btn(Rect2(150, 360, 300, 70), "PLAY", "levels", null, C["lime"], 30)
	btn(Rect2(150, 450, 300, 64), "ARSENAL", "arsenal", null, C["amber"], 26)
	btn(Rect2(150, 534, 300, 54), "SOUND: " + ("ON" if P["sfx"] else "OFF"), "sfx", null, C["violet"], 20)
	text("Best level: " + str(P["best"]) + "    Crystals: " + str(P["cry"]), Vector2(0, 640), 18, Color(1, 1, 1, 0.8))
	text("Drag to steer the turret. Defenses fire on their own.", Vector2(0, 680), 15, Color(1, 1, 1, 0.55))
	text("Godot trial of build 355", Vector2(0, 720), 13, Color(1, 1, 1, 0.4))

func draw_levels() -> void:
	buttons = []
	text("SELECT LEVEL", Vector2(0, 70 - top * 0.5), 34, C["cyan"])
	text("Crystals: " + str(P["cry"]), Vector2(0, 100 - top * 0.5), 18, C["amber"])
	var best: int = P["best"]
	for i in LEVELS:
		var k := i + 1
		var col_i := i % 8
		var row := i / 8
		var rect := Rect2(28 + col_i * 69, 125 - top * 0.4 + row * 62, 60, 52)
		var open := k <= best + 1
		var c: Color = C["red"] if is_boss(k) else C["cyan"]
		if k <= best: c = C["lime"] if not is_boss(k) else C["orange"]
		btn(rect, str(k), "level", k, c, 22, open, "BOSS" if is_boss(k) else "")
	btn(Rect2(30, 760 + bot * 0.6, 160, 50), "BACK", "menu", null, C["steel"], 20)
	btn(Rect2(410, 760 + bot * 0.6, 160, 50), "ARSENAL", "arsenal", null, C["amber"], 20)
	if not owned("mortar") and best >= 1:
		text("Unlock the Mortar to play level 2", Vector2(0, 745 + bot * 0.5), 16, C["amber"])

func up_price(id: String) -> int:
	var base: int = UPCOST[id]
	var k := 1.5 if id in ["dmg", "rate", "pierce"] else 1.0
	return int(round(base * k * pow(1.35, up(id))))

func draw_arsenal() -> void:
	buttons = []
	var y0 := 50 - top * 0.5
	text("ARSENAL", Vector2(0, y0 + 10), 34, C["amber"])
	text("Crystals: " + str(P["cry"]), Vector2(0, y0 + 38), 18, C["cyan"])
	# loadout slots
	var eq := loadout()
	var sm := slot_max()
	text("LOADOUT: TURRET + BASE DEFENSES", Vector2(0, y0 + 72), 15, Color(1, 1, 1, 0.7))
	var labels := ["Turret"]
	for i in 2:
		if i < eq.size(): labels.append(WNAME[eq[i]])
		elif i < sm: labels.append("Empty")
		else: labels.append("Locked")
	for i in 3:
		var rect := Rect2(40 + i * 180, y0 + 84, 160, 46)
		var c: Color = C["cyan"] if i == 0 else (C["lime"] if labels[i] != "Locked" else Color(0.4, 0.4, 0.5))
		draw_rect(rect, Color(c, 0.08))
		draw_rect(rect, c, false, 2)
		text(labels[i], Vector2(rect.position.x, rect.position.y + 30), 18, c, HORIZONTAL_ALIGNMENT_CENTER, rect.size.x)
	var note := "Second slot opens together with the first (when the Mortar is unlocked)." if sm >= 2 else "Base defense slots open when you unlock the Mortar."
	text(note, Vector2(0, y0 + 150), 13, Color(1, 1, 1, 0.6))
	# defenses
	var y := y0 + 170
	for w in DEFS:
		var rect := Rect2(30, y, 540, 62)
		var c: Color = C[WCOL[w]]
		draw_rect(rect, Color(c, 0.06))
		draw_rect(rect, Color(c, 0.6), false, 1.5)
		text(WNAME[w], Vector2(46, y + 26), 20, c, HORIZONTAL_ALIGNMENT_LEFT)
		text(WDESC[w], Vector2(46, y + 48), 13, Color(1, 1, 1, 0.65), HORIZONTAL_ALIGNMENT_LEFT)
		if owned(w):
			var on := eq.has(w)
			btn(Rect2(440, y + 12, 116, 38), "EQUIPPED" if on else "EQUIP", "equip", w, C["lime"] if on else c, 15)
		else:
			var pr: int = WPRICE[w]
			btn(Rect2(440, y + 12, 116, 38), "BUY " + str(pr), "buy", w, C["amber"], 16, int(P["cry"]) >= pr)
		y += 70
	# upgrades
	y += 6
	text("UPGRADES", Vector2(0, y + 14), 18, C["violet"])
	y += 26
	var ids := ["dmg", "rate", "pierce", "armor", "mortdmg", "ldps", "cydps", "rdmg"]
	for i in ids.size():
		var id: String = ids[i]
		var rect := Rect2(30 + (i % 2) * 275, y + (i / 2) * 52, 265, 46)
		var w: String = UPW[id]
		var avail: bool = w == "turret" or w == "base" or owned(w)
		var pr := up_price(id)
		var c: Color = C[WCOL.get(w, "lime")]
		btn(rect, UPNAME[id] + "  Lv " + str(up(id)), "up", id, c, 15, avail and int(P["cry"]) >= pr, str(pr) + " crystals" if avail else "locked")
	btn(Rect2(30, 760 + bot * 0.6, 160, 50), "BACK", "menu", null, C["steel"], 20)
	btn(Rect2(410, 760 + bot * 0.6, 160, 50), "LEVELS", "levels", null, C["lime"], 20)

func draw_hud() -> void:
	buttons = []
	text(("BOSS LEVEL " if is_boss(n) else "LEVEL ") + str(n), Vector2(0, 36 - top * 0.6), 22, C["cyan"])
	text("WAVE " + str(wave) + " / " + str(NW), Vector2(16, 36 - top * 0.6), 16, Color(1, 1, 1, 0.75), HORIZONTAL_ALIGNMENT_LEFT)
	if show_fps:
		text(str(int(round(fps()))) + " fps", Vector2(16, 58 - top * 0.6), 13, Color(1, 1, 1, 0.45), HORIZONTAL_ALIGNMENT_LEFT)
	btn(Rect2(W - 96, 14 - top * 0.6, 80, 34), "PAUSE", "pause", null, C["steel"], 14)
	if boss != null and not boss["dead"]:
		var f: float = clamp(boss["hp"] / boss["maxhp"], 0, 1)
		draw_rect(Rect2(80, 50 - top * 0.6, W - 160, 12), Color(0, 0, 0, 0.5))
		draw_rect(Rect2(80, 50 - top * 0.6, (W - 160) * f, 12), C["red"])
		draw_rect(Rect2(80, 50 - top * 0.6, W - 160, 12), Color(1, 1, 1, 0.5), false, 1)
		text(BOSSES.get(n, "Boss"), Vector2(0, 80 - top * 0.6), 14, C["red"])
	text("BASE " + str(int(ceil(max(0, hp)))) + " / " + str(int(max_hp)), Vector2(0, GROUND + 50), 14, Color(1, 1, 1, 0.7))

func card_rect(i: int) -> Rect2:
	return Rect2(60, 200 + i * 140, 480, 120)

func draw_cards() -> void:
	draw_rect(Rect2(-10, -top - 10, W + 20, H + top + bot + 20), Color(0, 0, 0, 0.65))
	text("CHOOSE AN UPGRADE", Vector2(0, 170), 28, C["cyan"])
	for i in offer.size():
		var c: Dictionary = offer[i]
		var rect := card_rect(i)
		var col: Color = C[WCOL.get(c["w"], "lime")]
		if c.get("evo", false): col = C["yellow"]
		panel(rect, col)
		var tag: String = ("EVOLUTION" if c.get("evo", false) else ("TIER " + str(c["t"]))) + "  -  " + WNAME.get(c["w"], "Base").to_upper()
		text(tag, Vector2(rect.position.x + 20, rect.position.y + 28), 13, Color(col, 0.8), HORIZONTAL_ALIGNMENT_LEFT)
		text(c["name"], Vector2(rect.position.x + 20, rect.position.y + 62), 26, col, HORIZONTAL_ALIGNMENT_LEFT)
		text(c["txt"], Vector2(rect.position.x + 20, rect.position.y + 94), 16, Color(1, 1, 1, 0.85), HORIZONTAL_ALIGNMENT_LEFT)
		buttons.append({"rect": rect, "id": "card", "arg": i})

func draw_pause() -> void:
	draw_rect(Rect2(-10, -top - 10, W + 20, H + top + bot + 20), Color(0, 0, 0, 0.65))
	text("PAUSED", Vector2(0, 280), 40, C["cyan"])
	btn(Rect2(150, 330, 300, 64), "RESUME", "resume", null, C["lime"], 26)
	btn(Rect2(150, 414, 300, 56), "SOUND: " + ("ON" if P["sfx"] else "OFF"), "sfx", null, C["violet"], 20)
	btn(Rect2(150, 490, 300, 56), "QUIT TO LEVELS", "quit", null, C["red"], 20)

func draw_result() -> void:
	draw_rect(Rect2(-10, -top - 10, W + 20, H + top + bot + 20), Color(0, 0, 0, 0.7))
	var won := state == "won"
	panel(Rect2(60, 200, 480, 400), C["lime"] if won else C["red"])
	text(("LEVEL " + str(n) + " CLEAR") if won else "BASE DESTROYED", Vector2(0, 270), 36, C["lime"] if won else C["red"])
	text("Kills: " + str(kills) + "    Leaks: " + str(leaks), Vector2(0, 320), 18, Color(1, 1, 1, 0.85))
	text("Base health: " + str(int(round(100.0 * max(0, hp) / max_hp))) + "%", Vector2(0, 350), 18, Color(1, 1, 1, 0.85))
	text("+" + str(cry_run if won else int(cry_run / 2.0)) + " crystals", Vector2(0, 390), 22, C["amber"])
	if won and n == 1 and not owned("mortar"):
		text("Unlock the Mortar to play level 2", Vector2(0, 425), 16, C["amber"])
	if won and n < LEVELS:
		btn(Rect2(110, 450, 380, 56), "NEXT LEVEL", "next", null, C["lime"], 22)
	elif not won:
		btn(Rect2(110, 450, 380, 56), "RETRY", "retry", null, C["cyan"], 22)
	btn(Rect2(110, 520, 185, 50), "ARSENAL", "arsenal", null, C["amber"], 18)
	btn(Rect2(305, 520, 185, 50), "LEVELS", "levels", null, C["steel"], 18)

# ---------- input ----------
func to_world(p: Vector2) -> Vector2:
	return (p - position) / scale.x

func _unhandled_input(ev: InputEvent) -> void:
	var p := Vector2.ZERO
	var pressed := false
	var released := false
	var moved := false
	var mouse_hover := false
	if ev is InputEventScreenTouch:
		p = ev.position; pressed = ev.pressed; released = not ev.pressed
	elif ev is InputEventScreenDrag:
		p = ev.position; moved = true
	elif ev is InputEventMouseButton and ev.button_index == MOUSE_BUTTON_LEFT:
		p = ev.position; pressed = ev.pressed; released = not ev.pressed
	elif ev is InputEventMouseMotion:
		p = ev.position; moved = true; mouse_hover = not Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)
	elif ev is InputEventKey and ev.pressed and ev.keycode == KEY_ESCAPE:
		if state == "playing": state = "paused"
		elif state == "paused": state = "playing"
		return
	else:
		return
	var w := to_world(p)
	if pressed:
		for b in buttons:
			if b["rect"].has_point(w):
				action(b["id"], b["arg"])
				return
		if state == "playing":
			input_x = w.x; input_active = true
	elif moved and state == "playing":
		if mouse_hover or input_active:
			input_x = w.x; input_active = true
	elif released:
		input_active = false

func action(id: String, arg) -> void:
	play("click")
	match id:
		"menu": state = "menu"
		"levels": state = "levels"
		"arsenal": state = "arsenal"
		"sfx":
			P["sfx"] = not P["sfx"]; save()
		"level": start_level(int(arg))
		"pause": state = "paused"
		"resume": state = "playing"
		"quit": state = "levels"
		"card": pick_card(int(arg))
		"next": start_level(min(LEVELS, n + 1))
		"retry": start_level(n)
		"buy":
			var w: String = arg
			if not owned(w) and int(P["cry"]) >= int(WPRICE[w]):
				P["cry"] = int(P["cry"]) - int(WPRICE[w])
				P["wown"][w] = true
				if loadout().size() < slot_max():
					P["load"].append(w)
				save(); play("upgrade")
			else:
				play("deny")
		"equip":
			var w: String = arg
			var cur := loadout()
			if cur.has(w):
				cur.erase(w)
			elif cur.size() < slot_max():
				cur.append(w)
			else:
				if cur.size() > 0: cur.pop_front()
				cur.append(w)
			P["load"] = cur
			save()
		"up":
			var uid: String = arg
			var pr := up_price(uid)
			if int(P["cry"]) >= pr:
				P["cry"] = int(P["cry"]) - pr
				P["up"][uid] = up(uid) + 1
				save(); play("upgrade")

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		if state == "playing":
			state = "paused"

# ---------- sound (synthesized, like the HTML5 game) ----------
func setup_audio() -> void:
	for i in 8:
		var a := AudioStreamPlayer.new()
		add_child(a)
		players.append(a)
	snd["shot"] = tone([[880, 420]], 0.06, 0.25, "square")
	snd["hit"] = tone([[1400, 1100]], 0.03, 0.10, "square")
	snd["hitbig"] = tone([[700, 300]], 0.07, 0.22, "saw")
	snd["kill"] = tone([[520, 160], [90, 50]], 0.14, 0.28, "noise")
	snd["killbig"] = tone([[300, 60], [70, 30]], 0.38, 0.4, "noise")
	snd["boom"] = tone([[160, 40]], 0.45, 0.45, "noise")
	snd["launch"] = tone([[200, 500]], 0.15, 0.18, "saw")
	snd["cryo"] = tone([[1800, 900]], 0.25, 0.18, "noise")
	snd["rail"] = tone([[1200, 200]], 0.22, 0.32, "saw")
	snd["leak"] = tone([[220, 80]], 0.3, 0.35, "saw")
	snd["upgrade"] = tone([[523, 523], [659, 659], [784, 784], [1046, 1046]], 0.32, 0.25, "square")
	snd["evo"] = tone([[392, 392], [523, 523], [659, 659], [784, 784], [1046, 1200]], 0.5, 0.28, "saw")
	snd["phase"] = tone([[120, 60], [400, 100]], 0.6, 0.4, "noise")
	snd["bossshot"] = tone([[300, 120]], 0.2, 0.25, "saw")
	snd["win"] = tone([[523, 523], [659, 659], [784, 784], [1046, 1046]], 0.6, 0.3, "square")
	snd["lose"] = tone([[400, 380], [300, 280], [200, 120]], 0.7, 0.3, "saw")
	snd["click"] = tone([[1000, 1000]], 0.04, 0.15, "square")
	snd["deny"] = tone([[200, 160]], 0.12, 0.2, "square")

func tone(segs: Array, dur: float, vol: float, kind: String) -> AudioStreamWAV:
	var rate := 22050
	var cnt := int(dur * rate)
	var data := PackedByteArray()
	data.resize(cnt * 2)
	var ph := 0.0
	var rng := RandomNumberGenerator.new()
	for i in cnt:
		var t := float(i) / cnt
		var si: int = min(segs.size() - 1, int(t * segs.size()))
		var seg: Array = segs[si]
		var st := float(si) / segs.size()
		var f: float = lerp(float(seg[0]), float(seg[1]), (t - st) * segs.size())
		ph += TAU * f / rate
		var v := 0.0
		match kind:
			"square": v = 1.0 if sin(ph) >= 0 else -1.0
			"saw": v = fmod(ph / TAU, 1.0) * 2.0 - 1.0
			"noise": v = rng.randf_range(-1, 1) * 0.7 + sin(ph) * 0.5
			_: v = sin(ph)
		var env: float = min(1.0, i / 60.0) * pow(1.0 - t, 1.6)
		var s := int(clamp(v * env * vol, -1, 1) * 32767)
		data.encode_s16(i * 2, s)
	var ws := AudioStreamWAV.new()
	ws.format = AudioStreamWAV.FORMAT_16_BITS
	ws.mix_rate = rate
	ws.data = data
	return ws

func play(name: String) -> void:
	if not P["sfx"] or not snd.has(name):
		return
	var now := Time.get_ticks_msec()
	var gap := 45 if name in ["hit", "shot"] else 70
	if now - int(snd_last.get(name, -1000)) < gap:
		return
	snd_last[name] = now
	for a in players:
		if not a.playing:
			a.stream = snd[name]
			a.play()
			return
	players[0].stream = snd[name]
	players[0].play()

# ---------- auto play (for testing / screenshots) ----------
var auto_t := 0.0
func auto_play(dt: float) -> void:
	if state == "cards":
		if shot_mode != "cards":
			pick_card(0)
		return
	auto_t += dt
	var tg = pick_target()
	if tg != null:
		input_x = aim_for(tg)
		autoplay_manual = true

func setup_shot() -> void:
	if OS.get_environment("SHOT_UP") != "":
		var u := int(OS.get_environment("SHOT_UP"))
		for id in UPCOST.keys(): P["up"][id] = u
		for w in DEFS: P["wown"][w] = true
		P["load"] = ["mortar", "rail"]
	P["best"] = max(int(P["best"]), 12)
	P["cry"] = max(int(P["cry"]), 200)
	P["wown"]["mortar"] = true
	P["wown"]["laser"] = true
	P["wown"]["cryo"] = true
	P["load"] = ["mortar", "laser"]
	match shot_mode:
		"menu": state = "menu"
		"arsenal": state = "arsenal"
		"levels": state = "levels"
		"boss":
			autoplay = true
			start_level(10)
		"cards":
			autoplay = true
			start_level(4)
		_:
			autoplay = true
			start_level(int(shot_mode) if shot_mode.is_valid_int() else 6)

func shot_step() -> void:
	shot_frames += 1
	if shot_frames % 300 == 0:
		print("TRACE f=", shot_frames, " state=", state, " lv=", n, " wave=", wave, "/", NW, " enemies=", enemies.size(), " hp=", int(hp), " kills=", kills, " leaks=", leaks, " fps=", int(fps()), " ev=", events.size())
	if OS.get_environment("SHOT_BOSSWAVE") != "" and shot_frames == 30:
		for e in enemies: e["dead"] = true
		events = []
		start_wave(NW)
	if shot_mode == "cards" and state == "playing" and wave >= 1 and shot_frames > 60:
		pass
	var want := int(OS.get_environment("SHOT_FRAME")) if OS.get_environment("SHOT_FRAME") != "" else 420
	if shot_mode == "menu" or shot_mode == "arsenal" or shot_mode == "levels": want = 10
	if DisplayServer.get_name() == "headless" and shot_frames >= 60 * 60 * 12:
		save_shot()
	if shot_mode == "cards":
		if state == "cards" or shot_frames > 3000:
			if shot_frames % 5 == 0:
				save_shot()
		return
	if shot_frames == want and DisplayServer.get_name() != "headless":
		save_shot()
	if DisplayServer.get_name() == "headless" and state in ["won", "lost"]:
		print("SIM_SECONDS ", snapped(shot_frames / 60.0, 0.1))
		save_shot()

func save_shot() -> void:
	if DisplayServer.get_name() == "headless":
		print("HEADLESS_END state=", state, " lv=", n, " wave=", wave, " hp=", int(hp), " kills=", kills, " leaks=", leaks)
		get_tree().quit()
		return
	var img := get_viewport().get_texture().get_image()
	var path := "/workspace/nd-godot-shots/shot_%s.png" % shot_mode
	img.save_png(path)
	print("SHOT_SAVED ", path, " state=", state, " enemies=", enemies.size(), " fps=", fps())
	get_tree().quit()
