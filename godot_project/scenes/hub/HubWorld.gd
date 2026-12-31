extends Node3D
## 4-District Free-Roaming Hub World for **MathLand 3D — THE ZERO PARADOX**.
##
## Features:
## - Playable Si 0 free-roaming via WASD / Arrow Keys AND Click-to-Move terrain raycast
##   with rolling/bouncing animation + smooth third-person follow camera (toggleable Overview).
## - 5 Interactive 3D NPCs (`Arsiparis`, `Si 1`, `Penjaga Menara`, `Si 9`, `Pedagang Pasar`)
##   with floating `[E] Bicara` proximity prompt (keyboard E or clickable touch/mouse).
## - Collectible glowing 3D Lore Log shards scattered around the island.
## - 4 Central Harmony Crystal Pedestals that visibly light up & boost district lighting as
##   each Act/Duel is completed.
## - Integrated `DialogueOverlay`, `ChronicleBookModal`, `QuestLogModal`, `MathMartModal`,
##   and smooth District Bottom Drawer launching all 17 mini-games.

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")
const MathMartScene = preload("res://scenes/ui/MathMartModal.tscn")
const DialogueScene = preload("res://scenes/ui/DialogueOverlay.tscn")
const ChronicleScene = preload("res://scenes/ui/ChronicleBookModal.tscn")
const QuestLogScene = preload("res://scenes/ui/QuestLogModal.tscn")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

const OVERVIEW_CAM_POS := Vector3(0.0, 9.8, 15.2)
const OVERVIEW_LOOK_AT := Vector3(0.0, 0.8, 0.0)
const ROAM_SPEED := 5.2
const INTERACT_RADIUS := 2.4

const DISTRICT_VIEWS: Dictionary = {
	"desa_angka": {
		"pos": Vector3(-5.5, 0.4, -3.5),
		"cam_pos": Vector3(-9.2, 5.0, 2.2),
		"look_at": Vector3(-5.5, 1.0, -3.5),
		"primary": Color("#4ADE80"),
		"secondary": Color("#B45309"),
		"name": "Desa Angka & Operasi",
	},
	"menara_logika": {
		"pos": Vector3(5.5, 0.4, -3.5),
		"cam_pos": Vector3(9.2, 5.4, 2.2),
		"look_at": Vector3(5.5, 1.6, -3.5),
		"primary": Color("#A78BFA"),
		"secondary": Color("#FEF3C7"),
		"name": "Menara Logika & Pola",
	},
	"teluk_geometri": {
		"pos": Vector3(5.2, 0.3, 4.2),
		"cam_pos": Vector3(8.8, 4.8, 9.8),
		"look_at": Vector3(5.2, 0.8, 4.2),
		"primary": Color("#38BDF8"),
		"secondary": Color("#FDE68A"),
		"name": "Teluk Geometri & Ukuran",
	},
	"pasar_dunia_nyata": {
		"pos": Vector3(-5.2, 0.4, 4.2),
		"cam_pos": Vector3(-8.8, 4.8, 9.8),
		"look_at": Vector3(-5.2, 0.9, 4.2),
		"primary": Color("#FB923C"),
		"secondary": Color("#F472B6"),
		"name": "Pasar Dunia Nyata",
	},
}

const WORLD_LORE_SHARDS: Array[Dictionary] = [
	{"id": "lore_01", "pos": Vector3(0.0, 1.05, 2.7), "color": "#FDE047"},
	{"id": "lore_02", "pos": Vector3(-6.4, 1.05, -4.6), "color": "#4ADE80"},
	{"id": "lore_04", "pos": Vector3(6.6, 1.05, -4.4), "color": "#A78BFA"},
	{"id": "lore_07", "pos": Vector3(6.4, 1.05, 5.2), "color": "#38BDF8"},
	{"id": "lore_10", "pos": Vector3(-6.5, 1.05, 5.1), "color": "#FB923C"},
]

var _si0: Node3D
var _mathmart_modal: CanvasLayer
var _dialogue_overlay: CanvasLayer
var _chronicle_modal: CanvasLayer
var _quest_modal: CanvasLayer

var _decorations_root: Node3D
var _crystals_root: Node3D
var _lore_shards_root: Node3D
var _submarine_prop: Node3D
var _windmill_blades: Node3D
var _move_marker: MeshInstance3D

var _elapsed: float = 0.0
var _cam_tween: Tween = null
var _selected_district: String = ""
var _follow_camera_mode: bool = true
var _click_target_pos: Vector3 = Vector3.ZERO
var _has_click_target: bool = false

## Registered interactables: `{ id, kind, label, pos, payload }`
var _interactables: Array[Dictionary] = []
var _nearest_interactable: Dictionary = {}
var _crystal_orbs: Array[MeshInstance3D] = []
var _crystal_lights: Array[OmniLight3D] = []

# HUD references
var _stars_lbl: Label
var _coins_lbl: Label
var _grade_btn: Button
var _time_btn: Button
var _cam_btn: Button
var _interact_btn: Button
var _drawer_panel: PanelContainer
var _drawer_title: Label
var _drawer_subtitle: Label
var _drawer_games_hbox: HBoxContainer
var _toast_lbl: Label


func _ready() -> void:
	_setup_sky()
	_build_hub_island()
	_build_hub_hud()

	_mathmart_modal = MathMartScene.instantiate()
	add_child(_mathmart_modal)

	_dialogue_overlay = DialogueScene.instantiate()
	add_child(_dialogue_overlay)
	_dialogue_overlay.dialogue_finished.connect(_on_dialogue_finished)

	_chronicle_modal = ChronicleScene.instantiate()
	add_child(_chronicle_modal)

	_quest_modal = QuestLogScene.instantiate()
	add_child(_quest_modal)

	if DayNightCycle:
		DayNightCycle.register_scene_environment(sun_light, world_env)
		DayNightCycle.phase_changed.connect(_on_phase_changed)
		DayNightCycle.clock_updated.connect(_on_clock_updated)

	if GameManager:
		GameManager.transition_to(GameManager.GameState.HUB)
		GameManager.currency_changed.connect(_on_currency_changed)
		GameManager.grade_changed.connect(_on_grade_changed)
		GameManager.loadout_changed.connect(_apply_3d_district_decorations)
		GameManager.story_state_updated.connect(_sync_story_visuals)
		GameManager.toast_requested.connect(_show_toast)
		_on_currency_changed(GameManager.get_stars(), GameManager.get_coins())
		_on_grade_changed(GameManager.get_selected_grade())
		_apply_3d_district_decorations(GameManager.get_loadout())
		_sync_story_visuals(GameManager.get_story_state())

		# Auto-play Prologue on very first arrival!
		var st: Dictionary = GameManager.get_story_state()
		if not bool(st.get("prologue_seen", false)):
			call_deferred("_trigger_prologue")

	_update_time_btn()


func _trigger_prologue() -> void:
	if _dialogue_overlay and is_instance_valid(_dialogue_overlay):
		_dialogue_overlay.call("play_dialogue", "prologue_intro")


func _on_dialogue_finished(key: String) -> void:
	if key == "prologue_intro" and GameManager:
		GameManager.complete_prologue()
		_show_toast("Prolog selesai! Jelajahi pulau (WASD / Klik Tanah) atau temui Si 1 di Desa Angka!")


func _unhandled_input(event: InputEvent) -> void:
	if _is_any_modal_open():
		return

	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_E or event.keycode == KEY_SPACE:
			if not _nearest_interactable.is_empty():
				_execute_interactable(_nearest_interactable)
				return

	# Click-to-move onto the island ground plane (y = 0.4)
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		if camera == null:
			return
		var ray_origin: Vector3 = camera.project_ray_origin(event.position)
		var ray_dir: Vector3 = camera.project_ray_normal(event.position)
		if abs(ray_dir.y) > 0.001:
			var t: float = (0.4 - ray_origin.y) / ray_dir.y
			if t > 0.0 and t < 60.0:
				var hit: Vector3 = ray_origin + ray_dir * t
				if Vector2(hit.x, hit.z).length() <= 9.2:
					_click_target_pos = Vector3(hit.x, 0.4, hit.z)
					_has_click_target = true
					if _move_marker:
						_move_marker.position = Vector3(hit.x, 0.46, hit.z)
						_move_marker.visible = true


func _process(delta: float) -> void:
	_elapsed += delta
	if _windmill_blades:
		_windmill_blades.rotation.z -= delta * 1.4
	if _submarine_prop:
		_submarine_prop.position.y = 0.15 + sin(_elapsed * 2.2) * 0.14

	if _lore_shards_root:
		for shard in _lore_shards_root.get_children():
			if shard is Node3D and shard.visible:
				(shard as Node3D).rotation.y += delta * 1.8
				(shard as Node3D).position.y = 1.05 + sin(_elapsed * 3.0) * 0.14

	_update_si0_roaming(delta)
	_update_proximity_prompt()
	_update_camera(delta)


func _update_si0_roaming(delta: float) -> void:
	if _si0 == null or _is_any_modal_open():
		return

	var input_dir := Vector3.ZERO
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		input_dir.z -= 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		input_dir.z += 1.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		input_dir.x -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		input_dir.x += 1.0

	var velocity := Vector3.ZERO
	if input_dir.length_squared() > 0.01:
		_has_click_target = false
		if _move_marker:
			_move_marker.visible = false
		velocity = input_dir.normalized() * ROAM_SPEED
	elif _has_click_target:
		var to_target: Vector3 = _click_target_pos - _si0.position
		to_target.y = 0.0
		if to_target.length() <= 0.25:
			_has_click_target = false
			if _move_marker:
				_move_marker.visible = false
		else:
			velocity = to_target.normalized() * ROAM_SPEED

	if velocity.length_squared() > 0.01:
		var next_pos: Vector3 = _si0.position + velocity * delta
		var planar := Vector2(next_pos.x, next_pos.z)
		if planar.length() > 9.2:
			planar = planar.normalized() * 9.2
		_si0.position = Vector3(planar.x, 0.40, planar.y)
		if _si0.has_method("apply_roam_motion"):
			_si0.call("apply_roam_motion", velocity, delta)


func _update_proximity_prompt() -> void:
	if _si0 == null or _interact_btn == null or _is_any_modal_open():
		if _interact_btn:
			_interact_btn.visible = false
		return

	var best_dist: float = INTERACT_RADIUS
	var best_item: Dictionary = {}
	var p := Vector2(_si0.position.x, _si0.position.z)

	for item in _interactables:
		if item.get("kind", "") == "lore" and _is_lore_already_unlocked(String(item.get("id", ""))):
			continue
		var pos: Vector3 = item["pos"]
		var d: float = p.distance_to(Vector2(pos.x, pos.z))
		if d < best_dist:
			best_dist = d
			best_item = item

	_nearest_interactable = best_item
	if best_item.is_empty():
		_interact_btn.visible = false
	else:
		_interact_btn.visible = true
		_interact_btn.text = "[E] %s" % String(best_item.get("label", "Interaksi"))


func _update_camera(delta: float) -> void:
	if not _follow_camera_mode or not _selected_district.is_empty() or _si0 == null or camera == null:
		return
	var desired_pos := _si0.position + Vector3(0.0, 5.2, 7.2)
	var desired_look := _si0.position + Vector3(0.0, 0.85, 0.0)
	var target_xform := Transform3D(Basis.IDENTITY, desired_pos).looking_at(desired_look, Vector3.UP)
	camera.global_transform = camera.global_transform.interpolate_with(target_xform, clampf(delta * 4.5, 0.0, 1.0))


func _execute_interactable(item: Dictionary) -> void:
	var kind: String = String(item.get("kind", ""))
	var id: String = String(item.get("id", ""))
	if kind == "mathmart":
		open_mathmart()
	elif kind == "lore":
		if GameManager and GameManager.unlock_lore_log(id):
			_show_toast("✨ Catatan Kronik ditemukan! Baca di Buku Kronik (📖 Kronik)!")
	elif kind == "npc":
		_interact_with_npc(id)


func _interact_with_npc(npc_id: String) -> void:
	if GameManager == null or _dialogue_overlay == null:
		return
	var st: Dictionary = GameManager.record_npc_talk(npc_id)
	var defeated: Array = st.get("defeated_duels", [])
	var all_crystals: bool = true
	for c in st.get("crystals_unlocked", [false, false, false, false]):
		if not bool(c):
			all_crystals = false

	match npc_id:
		"arsiparis":
			if all_crystals and not defeated.has("absolute_null"):
				_dialogue_overlay.call("play_dialogue", "epilogue_pre_duel", "absolute_null", false)
			elif all_crystals and defeated.has("absolute_null"):
				_dialogue_overlay.call("play_dialogue", "epilogue_victory", "absolute_null", false)
			else:
				_dialogue_overlay.call("play_dialogue", "npc_arsiparis")
		"si1":
			if not defeated.has("si1_rival"):
				_dialogue_overlay.call("play_dialogue", "act1_intro", "si1_rival", false)
			else:
				_dialogue_overlay.call("play_dialogue", "npc_si1", "si1_rival", false)
		"penjaga_menara":
			if not defeated.has("shadow_scale"):
				_dialogue_overlay.call("play_dialogue", "act2_intro", "shadow_scale", false)
			else:
				_dialogue_overlay.call("play_dialogue", "npc_penjaga_menara", "shadow_scale", false)
		"si9":
			if not defeated.has("si9_council"):
				_dialogue_overlay.call("play_dialogue", "act3_intro", "si9_council", false)
			else:
				_dialogue_overlay.call("play_dialogue", "npc_si9", "si9_council", false)
		"pedagang_pasar":
			var moral: String = String(st.get("act4_moral_choice", "undecided"))
			if moral == "undecided":
				_dialogue_overlay.call("play_dialogue", "act4_intro", "", true)
			elif not defeated.has("market_mirror"):
				_dialogue_overlay.call("play_dialogue", "npc_pedagang_pasar", "market_mirror", false)
			else:
				_dialogue_overlay.call("play_dialogue", "npc_pedagang_pasar", "market_mirror", false)


func _setup_sky() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#38BDF8")
	sky_mat.sky_horizon_color = Color("#BAE6FD")
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#E0F2FE")
	env.ambient_light_energy = 0.78
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	world_env.environment = env


func _build_hub_island() -> void:
	var water := MeshInstance3D.new()
	var w_mesh := PlaneMesh.new()
	w_mesh.size = Vector2(90.0, 90.0)
	water.mesh = w_mesh
	water.position = Vector3(0.0, -0.35, 0.0)
	var w_mat := _matte_mat(Color("#38BDF8"), 0.25)
	w_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	w_mat.albedo_color.a = 0.88
	water.material_override = w_mat
	add_child(water)

	# Central Wooden Plaza Base
	var plaza := MeshInstance3D.new()
	var p_cyl := CylinderMesh.new()
	p_cyl.top_radius = 4.2
	p_cyl.bottom_radius = 4.7
	p_cyl.height = 0.9
	p_cyl.radial_segments = 14
	plaza.mesh = p_cyl
	plaza.material_override = _matte_mat(Color("#FEF3C7"), 0.85)
	plaza.position = Vector3(0.0, -0.05, 0.0)
	add_child(plaza)

	# Click-to-move ring indicator
	_move_marker = MeshInstance3D.new()
	var mt := TorusMesh.new()
	mt.inner_radius = 0.24
	mt.outer_radius = 0.36
	_move_marker.mesh = mt
	_move_marker.material_override = _matte_mat(Color("#FACC15"), 0.4)
	_move_marker.visible = false
	add_child(_move_marker)

	# 4 Distinct District Islands
	_build_district_desa_angka()
	_build_district_menara_logika()
	_build_district_teluk_geometri()
	_build_district_pasar_dunia_nyata()

	# Central Clickable MathMart / Kios Si 0 Building
	_build_central_mathmart_kiosk()

	# 4 Harmony Crystal Pedestals in Central Hub
	_build_harmony_crystal_pedestals()

	# 5 Interactive 3D Story NPCs
	_build_story_npcs()

	# Glowing collectible 3D Lore Log Shards
	_build_lore_shards()

	# Dynamic 3D District Decorations container
	_decorations_root = Node3D.new()
	_decorations_root.name = "PlacedDistrictDecorations"
	add_child(_decorations_root)

	_build_night_atmosphere()

	# Playable Si 0 Mascot
	_si0 = Si0MascotScript.new()
	_si0.name = "Si0Mascot"
	_si0.position = Vector3(1.65, 0.40, 1.35)
	add_child(_si0)


func _build_harmony_crystal_pedestals() -> void:
	_crystals_root = Node3D.new()
	_crystals_root.name = "HarmonyCrystalPedestals"
	add_child(_crystals_root)

	var configs := [
		[Vector3(-2.3, 0.4, -1.6), Color("#4ADE80")],
		[Vector3(2.3, 0.4, -1.6), Color("#A78BFA")],
		[Vector3(2.3, 0.4, 1.6), Color("#38BDF8")],
		[Vector3(-2.3, 0.4, 1.6), Color("#FB923C")],
	]
	for cfg in configs:
		var pos: Vector3 = cfg[0]
		var col: Color = cfg[1]
		var ped := MeshInstance3D.new()
		var pc := CylinderMesh.new()
		pc.top_radius = 0.30
		pc.bottom_radius = 0.38
		pc.height = 0.65
		ped.mesh = pc
		ped.material_override = _matte_mat(Color("#E2E8F0"), 0.82)
		ped.position = pos + Vector3(0.0, 0.32, 0.0)
		_crystals_root.add_child(ped)

		var orb := MeshInstance3D.new()
		var sph := SphereMesh.new()
		sph.radius = 0.28
		sph.height = 0.72
		orb.mesh = sph
		var omat := _matte_mat(Color("#94A3B8"), 0.45)
		omat.emission = col
		omat.emission_enabled = false
		orb.material_override = omat
		orb.position = pos + Vector3(0.0, 0.98, 0.0)
		orb.set_meta("lit_color", col)
		_crystals_root.add_child(orb)
		_crystal_orbs.append(orb)

		var light := OmniLight3D.new()
		light.light_color = col
		light.light_energy = 0.0
		light.omni_range = 4.2
		light.position = pos + Vector3(0.0, 1.25, 0.0)
		_crystals_root.add_child(light)
		_crystal_lights.append(light)


func _build_story_npcs() -> void:
	var npcs := [
		{"id": "arsiparis", "name": "Arsiparis (Jam Raksasa)", "pos": Vector3(0.0, 0.40, -2.55), "color": "#FDE047"},
		{"id": "si1", "name": "Si 1 — Desa Angka", "pos": Vector3(-4.1, 0.40, -2.5), "color": "#4ADE80"},
		{"id": "penjaga_menara", "name": "Penjaga Menara", "pos": Vector3(4.1, 0.40, -2.5), "color": "#A78BFA"},
		{"id": "si9", "name": "Si 9 — Dewan Pilar", "pos": Vector3(3.8, 0.35, 3.1), "color": "#38BDF8"},
		{"id": "pedagang_pasar", "name": "Pedagang Pasar", "pos": Vector3(-3.8, 0.40, 3.1), "color": "#FB923C"},
	]
	for npc in npcs:
		var pos: Vector3 = npc["pos"]
		var col := Color(String(npc["color"]))
		var npc_id: String = String(npc["id"])
		var npc_name: String = String(npc["name"])

		var holder := Node3D.new()
		holder.position = pos
		add_child(holder)

		var body := MeshInstance3D.new()
		var cap := CapsuleMesh.new()
		cap.radius = 0.34
		cap.height = 1.15
		body.mesh = cap
		body.material_override = _matte_mat(col, 0.70)
		body.position = Vector3(0.0, 0.62, 0.0)
		holder.add_child(body)

		var lbl := Label3D.new()
		lbl.text = "💬 %s" % npc_name
		lbl.font_size = 36
		lbl.modulate = Color("#FFFBEB")
		lbl.outline_modulate = Color("#1E293B")
		lbl.outline_size = 8
		lbl.position = Vector3(0.0, 1.55, 0.0)
		lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		holder.add_child(lbl)

		var area := Area3D.new()
		area.input_ray_pickable = true
		var col_s := CollisionShape3D.new()
		var sph := SphereShape3D.new()
		sph.radius = 0.9
		col_s.shape = sph
		col_s.position = Vector3(0.0, 0.7, 0.0)
		area.add_child(col_s)
		holder.add_child(area)
		area.input_event.connect(func(_c: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
			if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
				_interact_with_npc(npc_id)
		)

		_interactables.append({
			"id": npc_id,
			"kind": "npc",
			"label": "Bicara dengan %s" % npc_name,
			"pos": pos,
		})


func _build_lore_shards() -> void:
	_lore_shards_root = Node3D.new()
	_lore_shards_root.name = "LoreShards"
	add_child(_lore_shards_root)

	for entry in WORLD_LORE_SHARDS:
		var lore_id: String = String(entry["id"])
		var pos: Vector3 = entry["pos"]
		var col := Color(String(entry["color"]))

		var shard := Node3D.new()
		shard.name = lore_id
		shard.position = pos
		_lore_shards_root.add_child(shard)

		var crystal := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(0.32, 0.56, 0.32)
		crystal.mesh = box
		crystal.rotation_degrees = Vector3(35.0, 0.0, 35.0)
		var mat := _matte_mat(col, 0.25)
		mat.emission_enabled = true
		mat.emission = col
		mat.emission_energy_multiplier = 1.6
		crystal.material_override = mat
		shard.add_child(crystal)

		var area := Area3D.new()
		area.input_ray_pickable = true
		var cs := CollisionShape3D.new()
		var sph := SphereShape3D.new()
		sph.radius = 0.75
		cs.shape = sph
		area.add_child(cs)
		shard.add_child(area)
		area.input_event.connect(func(_c: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
			if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
				if GameManager and GameManager.unlock_lore_log(lore_id):
					_show_toast("✨ Catatan Kronik ditemukan! Baca di Buku Kronik!")
		)

		_interactables.append({
			"id": lore_id,
			"kind": "lore",
			"label": "Ambil Serpihan Kronik",
			"pos": pos,
		})


func _sync_story_visuals(st: Dictionary) -> void:
	var crystals: Array = st.get("crystals_unlocked", [false, false, false, false])
	for i in range(mini(crystals.size(), _crystal_orbs.size())):
		var lit: bool = bool(crystals[i])
		var orb := _crystal_orbs[i]
		var mat := orb.material_override as StandardMaterial3D
		if mat:
			var lit_col: Color = orb.get_meta("lit_color")
			mat.albedo_color = lit_col if lit else Color("#94A3B8")
			mat.emission_enabled = lit
			mat.emission_energy_multiplier = 1.8 if lit else 0.0
		if i < _crystal_lights.size():
			_crystal_lights[i].light_energy = 1.6 if lit else 0.0

	var unlocked_logs: Array = st.get("lore_logs_unlocked", [])
	if _lore_shards_root:
		for shard in _lore_shards_root.get_children():
			shard.visible = not unlocked_logs.has(shard.name)


func _is_lore_already_unlocked(lore_id: String) -> bool:
	if GameManager == null:
		return false
	var unlocked: Array = GameManager.get_story_state().get("lore_logs_unlocked", [])
	return unlocked.has(lore_id)


func _is_any_modal_open() -> bool:
	return (
		(_mathmart_modal and _mathmart_modal.visible)
		or (_dialogue_overlay and _dialogue_overlay.visible)
		or (_chronicle_modal and _chronicle_modal.visible)
		or (_quest_modal and _quest_modal.visible)
	)


func _build_district_desa_angka() -> void:
	var cfg: Dictionary = DISTRICT_VIEWS["desa_angka"]
	var root := _create_district_island("desa_angka", cfg["pos"], cfg["primary"], 3.6)

	var mill := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.45
	cyl.bottom_radius = 0.72
	cyl.height = 2.4
	mill.mesh = cyl
	mill.material_override = _matte_mat(cfg["secondary"], 0.86)
	mill.position = Vector3(-0.8, 1.5, -0.5)
	root.add_child(mill)

	_windmill_blades = Node3D.new()
	_windmill_blades.position = Vector3(-0.8, 2.3, 0.05)
	root.add_child(_windmill_blades)
	var blade_mat := _matte_mat(Color("#FEF3C7"), 0.8)
	for i in range(4):
		var holder := Node3D.new()
		holder.rotation_degrees.z = float(i) * 90.0
		var blade := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(0.18, 0.95, 0.05)
		blade.mesh = box
		blade.material_override = blade_mat
		blade.position = Vector3(0.0, 0.50, 0.0)
		holder.add_child(blade)
		_windmill_blades.add_child(holder)


func _build_district_menara_logika() -> void:
	var cfg: Dictionary = DISTRICT_VIEWS["menara_logika"]
	var root := _create_district_island("menara_logika", cfg["pos"], cfg["primary"], 3.6)

	var tower := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(1.5, 3.2, 1.5)
	tower.mesh = box
	tower.material_override = _matte_mat(cfg["primary"], 0.78)
	tower.position = Vector3(0.0, 1.9, -0.3)
	root.add_child(tower)

	var cap := MeshInstance3D.new()
	var cap_box := BoxMesh.new()
	cap_box.size = Vector3(1.75, 0.35, 1.75)
	cap.mesh = cap_box
	cap.material_override = _matte_mat(cfg["secondary"], 0.78)
	cap.position = Vector3(0.0, 3.6, -0.3)
	root.add_child(cap)


func _build_district_teluk_geometri() -> void:
	var cfg: Dictionary = DISTRICT_VIEWS["teluk_geometri"]
	var root := _create_district_island("teluk_geometri", cfg["pos"], cfg["secondary"], 3.6)

	_submarine_prop = Node3D.new()
	_submarine_prop.position = Vector3(1.6, 0.15, 1.7)
	root.add_child(_submarine_prop)

	var hull := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.40
	cap.height = 1.45
	hull.mesh = cap
	hull.rotation_degrees.z = 90.0
	hull.material_override = _matte_mat(Color("#FDE047"), 0.65)
	_submarine_prop.add_child(hull)

	var cube := MeshInstance3D.new()
	var c_mesh := BoxMesh.new()
	c_mesh.size = Vector3(0.9, 0.9, 0.9)
	cube.mesh = c_mesh
	cube.material_override = _matte_mat(cfg["primary"], 0.75)
	cube.position = Vector3(-0.8, 0.85, -0.4)
	root.add_child(cube)


func _build_district_pasar_dunia_nyata() -> void:
	var cfg: Dictionary = DISTRICT_VIEWS["pasar_dunia_nyata"]
	var root := _create_district_island("pasar_dunia_nyata", cfg["pos"], cfg["primary"], 3.6)

	var stall := MeshInstance3D.new()
	var s_box := BoxMesh.new()
	s_box.size = Vector3(1.9, 1.2, 1.3)
	stall.mesh = s_box
	stall.material_override = _matte_mat(Color("#FFF7ED"), 0.82)
	stall.position = Vector3(0.0, 0.95, -0.3)
	root.add_child(stall)

	var roof := MeshInstance3D.new()
	var r_box := BoxMesh.new()
	r_box.size = Vector3(2.2, 0.35, 1.6)
	roof.mesh = r_box
	roof.material_override = _matte_mat(cfg["secondary"], 0.76)
	roof.position = Vector3(0.0, 1.72, -0.3)
	root.add_child(roof)


func _create_district_island(slug: String, pos: Vector3, ground_color: Color, radius: float) -> Node3D:
	var root := Node3D.new()
	root.name = "District_%s" % slug
	root.position = pos
	add_child(root)

	var base := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = radius
	cyl.bottom_radius = radius + 0.45
	cyl.height = 0.85
	cyl.radial_segments = 10
	base.mesh = cyl
	base.material_override = _matte_mat(ground_color, 0.86)
	root.add_child(base)

	var dir_to_center := (-pos).normalized()
	var connector := MeshInstance3D.new()
	var bridge_box := BoxMesh.new()
	bridge_box.size = Vector3(1.3, 0.16, 2.8)
	connector.mesh = bridge_box
	connector.material_override = _matte_mat(Color("#B45309"), 0.85)
	var bridge_local_pos := dir_to_center * (radius - 0.1) + Vector3(0.0, 0.38, 0.0)
	connector.look_at_from_position(
		bridge_local_pos,
		bridge_local_pos + dir_to_center,
		Vector3.UP
	)
	root.add_child(connector)
	return root


func _build_central_mathmart_kiosk() -> void:
	var kiosk := Node3D.new()
	kiosk.name = "MathMartKiosk"
	kiosk.position = Vector3(-0.35, 0.4, -0.4)
	add_child(kiosk)

	var body := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(2.2, 1.5, 1.7)
	body.mesh = box
	body.material_override = _matte_mat(Color("#FB923C"), 0.80)
	body.position = Vector3(0.0, 0.75, 0.0)
	kiosk.add_child(body)

	var awning := MeshInstance3D.new()
	var a_box := BoxMesh.new()
	a_box.size = Vector3(2.55, 0.36, 2.05)
	awning.mesh = a_box
	awning.material_override = _matte_mat(Color("#F472B6"), 0.74)
	awning.position = Vector3(0.0, 1.66, 0.0)
	kiosk.add_child(awning)

	var win := MeshInstance3D.new()
	var w_box := BoxMesh.new()
	w_box.size = Vector3(1.4, 0.65, 0.12)
	win.mesh = w_box
	var win_mat := _matte_mat(Color("#FEF08A"), 0.35)
	win_mat.emission = Color("#FDE047")
	win.material_override = win_mat
	win.position = Vector3(0.0, 0.85, 0.88)
	win.add_to_group("night_glow_windows")
	kiosk.add_child(win)

	var sign_lbl := Label3D.new()
	sign_lbl.text = "🏪 MathMart\nKios Si 0"
	sign_lbl.font_size = 44
	sign_lbl.modulate = Color("#FFFBEB")
	sign_lbl.outline_modulate = Color("#7C2D12")
	sign_lbl.outline_size = 10
	sign_lbl.position = Vector3(0.0, 2.45, 0.0)
	sign_lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	kiosk.add_child(sign_lbl)

	var area := Area3D.new()
	area.input_ray_pickable = true
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(2.6, 2.2, 2.2)
	col.shape = shape
	col.position = Vector3(0.0, 1.0, 0.0)
	area.add_child(col)
	kiosk.add_child(area)
	area.input_event.connect(func(_cam: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			open_mathmart()
	)

	_interactables.append({
		"id": "mathmart_kiosk",
		"kind": "mathmart",
		"label": "Buka Kios MathMart Si 0",
		"pos": Vector3(-0.35, 0.4, 0.8),
	})


func _build_night_atmosphere() -> void:
	var lantern := OmniLight3D.new()
	lantern.light_color = Color("#FDBA74")
	lantern.omni_range = 9.0
	lantern.position = Vector3(0.0, 2.8, 0.8)
	lantern.add_to_group("night_lanterns")
	add_child(lantern)

	var fireflies := CPUParticles3D.new()
	fireflies.position = Vector3(0.0, 2.0, 0.0)
	fireflies.amount = 28
	fireflies.lifetime = 3.6
	fireflies.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	fireflies.emission_box_extents = Vector3(8.5, 2.0, 7.5)
	fireflies.gravity = Vector3(0.0, 0.06, 0.0)
	var fm := SphereMesh.new()
	fm.radius = 0.05
	fm.height = 0.10
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color("#FDE047")
	fmat.emission_enabled = true
	fmat.emission = Color("#FDE047")
	fmat.emission_energy_multiplier = 2.0
	fm.material = fmat
	fireflies.mesh = fm
	fireflies.add_to_group("night_fireflies")
	add_child(fireflies)


func _apply_3d_district_decorations(loadout: Dictionary) -> void:
	if _decorations_root == null:
		return
	for child in _decorations_root.get_children():
		child.queue_free()

	var placed: Array = loadout.get("placed_decorations", [])
	for dec_id_v in placed:
		var dec_id := String(dec_id_v)
		match dec_id:
			"dec_desa_lanterns":
				_decorations_root.add_child(_make_prop_cylinder(Vector3(-4.2, 1.4, -2.0), 0.12, 1.8, Color("#B45309")))
				_decorations_root.add_child(_make_glow_orb(Vector3(-4.2, 2.35, -2.0), 0.28, Color("#FDE047")))
			"dec_menara_banners":
				_decorations_root.add_child(_make_prop_cylinder(Vector3(4.0, 1.5, -2.2), 0.08, 2.2, Color("#FEF3C7")))
				var flag := MeshInstance3D.new()
				var fbox := BoxMesh.new()
				fbox.size = Vector3(0.9, 0.55, 0.06)
				flag.mesh = fbox
				flag.material_override = _matte_mat(Color("#A78BFA"), 0.7)
				flag.position = Vector3(4.45, 2.3, -2.2)
				_decorations_root.add_child(flag)
			"dec_teluk_lighthouse":
				_decorations_root.add_child(_make_prop_cylinder(Vector3(6.6, 1.6, 2.6), 0.42, 2.4, Color("#FFFFFF")))
				_decorations_root.add_child(_make_glow_orb(Vector3(6.6, 2.95, 2.6), 0.34, Color("#38BDF8")))
			"dec_pasar_pinwheels":
				_decorations_root.add_child(_make_glow_orb(Vector3(-6.4, 2.0, 2.9), 0.38, Color("#F472B6")))
			"dec_island_fireworks_arch":
				for s in [-1.0, 1.0]:
					_decorations_root.add_child(_make_prop_cylinder(Vector3(1.8 * s, 1.6, 2.5), 0.16, 2.4, Color("#FB923C")))
				var top_bar := MeshInstance3D.new()
				var tbox := BoxMesh.new()
				tbox.size = Vector3(4.0, 0.32, 0.35)
				top_bar.mesh = tbox
				top_bar.material_override = _matte_mat(Color("#FACC15"), 0.55)
				top_bar.position = Vector3(0.0, 2.9, 2.5)
				_decorations_root.add_child(top_bar)


func _make_prop_cylinder(pos: Vector3, radius: float, height: float, col: Color) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = radius
	c.bottom_radius = radius * 1.15
	c.height = height
	m.mesh = c
	m.material_override = _matte_mat(col, 0.8)
	m.position = pos
	return m


func _make_glow_orb(pos: Vector3, radius: float, col: Color) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = radius
	sph.height = radius * 2.0
	m.mesh = sph
	var mat := _matte_mat(col, 0.3)
	mat.emission_enabled = true
	mat.emission = col
	mat.emission_energy_multiplier = 1.6
	m.material_override = mat
	m.position = pos
	return m


func _build_hub_hud() -> void:
	var hud := CanvasLayer.new()
	hud.name = "HubHUD"
	add_child(hud)

	# Top Bar
	var top_bar := HBoxContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_left = 14
	top_bar.offset_top = 10
	top_bar.offset_right = -14
	top_bar.offset_bottom = 52
	top_bar.add_theme_constant_override("separation", 8)
	hud.add_child(top_bar)

	var title_btn := Button.new()
	title_btn.text = "🏠 Judul"
	title_btn.pressed.connect(func() -> void:
		if GameManager:
			GameManager.go_to_title()
	)
	top_bar.add_child(title_btn)

	_stars_lbl = Label.new()
	_stars_lbl.text = "⭐ 0"
	_stars_lbl.add_theme_font_size_override("font_size", 18)
	top_bar.add_child(_stars_lbl)

	_coins_lbl = Label.new()
	_coins_lbl.text = "🪙 0"
	_coins_lbl.add_theme_font_size_override("font_size", 18)
	top_bar.add_child(_coins_lbl)

	_grade_btn = Button.new()
	_grade_btn.text = "🎒 Kls 1"
	_grade_btn.pressed.connect(_cycle_grade)
	top_bar.add_child(_grade_btn)

	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_bar.add_child(spacer)

	var kronik_btn := Button.new()
	kronik_btn.text = "📖 Kronik"
	kronik_btn.pressed.connect(func() -> void:
		if _chronicle_modal:
			_chronicle_modal.call("open_book")
	)
	top_bar.add_child(kronik_btn)

	var quest_btn := Button.new()
	quest_btn.text = "📜 Quest"
	quest_btn.pressed.connect(func() -> void:
		if _quest_modal:
			_quest_modal.call("open_quests", "main")
	)
	top_bar.add_child(quest_btn)

	var mart_btn := Button.new()
	mart_btn.text = "🏪 MathMart"
	mart_btn.pressed.connect(open_mathmart)
	top_bar.add_child(mart_btn)

	_cam_btn = Button.new()
	_cam_btn.text = "🎥 Ikuti Si 0"
	_cam_btn.pressed.connect(_toggle_camera_mode)
	top_bar.add_child(_cam_btn)

	_time_btn = Button.new()
	_time_btn.text = "🕒 Waktu"
	_time_btn.pressed.connect(func() -> void:
		if DayNightCycle:
			DayNightCycle.cycle_demo_phase()
			_update_time_btn()
		if AudioManager:
			AudioManager.play_sfx("pop")
	)
	top_bar.add_child(_time_btn)

	# District Quick-Access Row
	var quick_row := HBoxContainer.new()
	quick_row.set_anchors_preset(Control.PRESET_TOP_WIDE)
	quick_row.offset_left = 14
	quick_row.offset_top = 58
	quick_row.offset_right = -14
	quick_row.offset_bottom = 94
	quick_row.alignment = BoxContainer.ALIGNMENT_CENTER
	quick_row.add_theme_constant_override("separation", 8)
	hud.add_child(quick_row)

	for slug in ["desa_angka", "menara_logika", "teluk_geometri", "pasar_dunia_nyata"]:
		var d_btn := Button.new()
		d_btn.text = String(DISTRICT_VIEWS[slug]["name"])
		d_btn.pressed.connect(select_district.bind(slug))
		quick_row.add_child(d_btn)

	# Floating Clickable Proximity Prompt ([E] Bicara / Ambil)
	_interact_btn = Button.new()
	_interact_btn.visible = false
	_interact_btn.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_interact_btn.offset_left = -180
	_interact_btn.offset_right = 180
	_interact_btn.offset_top = -120
	_interact_btn.offset_bottom = -68
	_interact_btn.add_theme_font_size_override("font_size", 18)
	_interact_btn.pressed.connect(func() -> void:
		if not _nearest_interactable.is_empty():
			_execute_interactable(_nearest_interactable)
	)
	hud.add_child(_interact_btn)

	# Toast Banner
	_toast_lbl = Label.new()
	_toast_lbl.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_toast_lbl.offset_left = -340
	_toast_lbl.offset_right = 340
	_toast_lbl.offset_top = 102
	_toast_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_toast_lbl.visible = false
	hud.add_child(_toast_lbl)

	# Bottom District Mini-Game Drawer
	_drawer_panel = PanelContainer.new()
	_drawer_panel.name = "DistrictDrawer"
	_drawer_panel.visible = false
	_drawer_panel.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	_drawer_panel.offset_left = 20
	_drawer_panel.offset_right = -20
	_drawer_panel.offset_top = -230
	_drawer_panel.offset_bottom = -16
	var d_style := StyleBoxFlat.new()
	d_style.bg_color = Color("#FFFBEB")
	d_style.border_color = Color("#38BDF8")
	d_style.set_border_width_all(4)
	d_style.set_corner_radius_all(18)
	d_style.set_content_margin_all(16)
	_drawer_panel.add_theme_stylebox_override("panel", d_style)
	hud.add_child(_drawer_panel)

	var dv := VBoxContainer.new()
	dv.add_theme_constant_override("separation", 8)
	_drawer_panel.add_child(dv)

	var d_hdr := HBoxContainer.new()
	dv.add_child(d_hdr)

	_drawer_title = Label.new()
	_drawer_title.add_theme_font_size_override("font_size", 22)
	_drawer_title.add_theme_color_override("font_color", Color("#0F172A"))
	d_hdr.add_child(_drawer_title)

	var d_sp := Control.new()
	d_sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	d_hdr.add_child(d_sp)

	var close_drawer_btn := Button.new()
	close_drawer_btn.text = "✕ Tutup"
	close_drawer_btn.pressed.connect(deselect_district)
	d_hdr.add_child(close_drawer_btn)

	_drawer_subtitle = Label.new()
	_drawer_subtitle.add_theme_color_override("font_color", Color("#475569"))
	dv.add_child(_drawer_subtitle)

	var h_scroll := ScrollContainer.new()
	h_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	dv.add_child(h_scroll)

	_drawer_games_hbox = HBoxContainer.new()
	_drawer_games_hbox.add_theme_constant_override("separation", 12)
	h_scroll.add_child(_drawer_games_hbox)


func _toggle_camera_mode() -> void:
	_follow_camera_mode = not _follow_camera_mode
	_selected_district = ""
	_drawer_panel.visible = false
	_cam_btn.text = "🎥 Ikuti Si 0" if _follow_camera_mode else "🗺️ Peta Atas"
	if not _follow_camera_mode:
		_focus_camera(OVERVIEW_CAM_POS, OVERVIEW_LOOK_AT, 0.70)


func select_district(slug: String) -> void:
	if not DISTRICT_VIEWS.has(slug):
		return
	_selected_district = slug
	var cfg: Dictionary = DISTRICT_VIEWS[slug]
	if AudioManager:
		AudioManager.play_sfx("pop")
	if GameManager:
		GameManager.enter_district(slug)
	_focus_camera(cfg["cam_pos"], cfg["look_at"], 0.75)
	_populate_district_drawer(slug)


func deselect_district() -> void:
	_selected_district = ""
	_drawer_panel.visible = false
	if GameManager:
		GameManager.enter_district("")
	if not _follow_camera_mode:
		_focus_camera(OVERVIEW_CAM_POS, OVERVIEW_LOOK_AT, 0.75)


func open_mathmart() -> void:
	if _mathmart_modal:
		_mathmart_modal.call("open_modal", "si0_accessory")


func _populate_district_drawer(district_slug: String) -> void:
	var cfg: Dictionary = DISTRICT_VIEWS[district_slug]
	var grade: int = GameManager.get_selected_grade() if GameManager else 1
	var grade_key := "grade_%d" % grade
	var snap: Dictionary = GameManager.get_economy_snapshot() if GameManager else {}
	var best_stars: Dictionary = snap.get("best_stars_by_game", {})

	_drawer_title.text = "🏝️ %s — Kelas %d" % [String(cfg["name"]), grade]
	_drawer_subtitle.text = "Pilih permainan (semua 17 mini-game siap dimainkan! · 5 soal per sesi):"

	var panel_style := _drawer_panel.get_theme_stylebox("panel")
	if panel_style is StyleBoxFlat:
		(panel_style as StyleBoxFlat).border_color = cfg["primary"]

	for child in _drawer_games_hbox.get_children():
		child.queue_free()

	var catalog: Dictionary = GameManager.get_minigames_catalog() if GameManager else {}
	var games: Array = catalog.get("minigames", [])

	for raw_g in games:
		if not (raw_g is Dictionary):
			continue
		var g: Dictionary = raw_g
		if String(g.get("district_id", "")) != district_slug:
			continue

		var g_id: String = String(g.get("id", ""))
		var earned_stars: int = int(best_stars.get(g_id, 0))
		var grades_dict: Dictionary = g.get("grades", {})
		var g_params: Dictionary = grades_dict.get(grade_key, {})
		var n_min: int = int(g_params.get("number_min", 0))
		var n_max: int = int(g_params.get("number_max", 20))

		var card := PanelContainer.new()
		card.custom_minimum_size = Vector2(210, 118)
		var cs := StyleBoxFlat.new()
		cs.bg_color = Color("#FFFFFF")
		cs.border_color = cfg["primary"]
		cs.set_border_width_all(2)
		cs.set_corner_radius_all(12)
		cs.set_content_margin_all(10)
		card.add_theme_stylebox_override("panel", cs)
		_drawer_games_hbox.add_child(card)

		var cv := VBoxContainer.new()
		cv.add_theme_constant_override("separation", 4)
		card.add_child(cv)

		var t_lbl := Label.new()
		t_lbl.text = String(g.get("title", g_id))
		t_lbl.add_theme_font_size_override("font_size", 16)
		t_lbl.add_theme_color_override("font_color", Color("#0F172A"))
		cv.add_child(t_lbl)

		var sub_lbl := Label.new()
		sub_lbl.text = "%s · %d–%d" % [String(g.get("indonesian_subtitle", "")), n_min, n_max]
		sub_lbl.add_theme_font_size_override("font_size", 12)
		sub_lbl.add_theme_color_override("font_color", Color("#475569"))
		cv.add_child(sub_lbl)

		var star_lbl := Label.new()
		star_lbl.text = "⭐".repeat(earned_stars) + "☆".repeat(maxi(3 - earned_stars, 0))
		cv.add_child(star_lbl)

		var play_btn := Button.new()
		play_btn.text = "▶ Main!"
		play_btn.pressed.connect(func() -> void:
			if GameManager:
				GameManager.launch_minigame_scene(g_id, district_slug)
		)
		cv.add_child(play_btn)

	_drawer_panel.visible = true


func _focus_camera(target_pos: Vector3, look_target: Vector3, duration: float) -> void:
	if _cam_tween and _cam_tween.is_valid():
		_cam_tween.kill()
	var target_xform := Transform3D(Basis.IDENTITY, target_pos).looking_at(look_target, Vector3.UP)
	if duration <= 0.02:
		camera.global_transform = target_xform
		return
	_cam_tween = create_tween()
	_cam_tween.tween_property(
		camera, "global_transform", target_xform, duration
	).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)


func _cycle_grade() -> void:
	if GameManager == null:
		return
	var next_grade: int = (GameManager.get_selected_grade() % 3) + 1
	GameManager.select_grade(next_grade)


func _on_currency_changed(stars: int, coins: int) -> void:
	if _stars_lbl:
		_stars_lbl.text = "⭐ %d" % stars
	if _coins_lbl:
		_coins_lbl.text = "🪙 %d" % coins


func _on_grade_changed(grade: int) -> void:
	if _grade_btn:
		_grade_btn.text = "🎒 Kls %d" % grade
	if not _selected_district.is_empty():
		_populate_district_drawer(_selected_district)


func _on_phase_changed(_p: int, _n: String) -> void:
	_update_time_btn()


func _on_clock_updated(_h: int, _m: int, _s: int, _prog: float) -> void:
	_update_time_btn()


func _update_time_btn() -> void:
	if _time_btn == null or DayNightCycle == null:
		return
	var mode := "Demo" if DayNightCycle.demo_override_enabled else "Real"
	_time_btn.text = "🕒 %s (%s)" % [DayNightCycle.get_phase_name(), mode]


func _show_toast(msg: String) -> void:
	if _toast_lbl == null:
		return
	_toast_lbl.text = msg
	_toast_lbl.visible = true
	get_tree().create_timer(3.6).timeout.connect(func() -> void:
		if is_instance_valid(_toast_lbl):
			_toast_lbl.visible = false
	)


func _matte_mat(col: Color, roughness: float = 0.82) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = roughness
	return m
