extends Node3D
## Cozy Matte Clay / Wooden-Toy 4-District Free-Roaming Hub World for MathLand 3D.
##
## Visual & UI Overhaul:
## - Stylized animated water shader with shoreline foam + soft balanced ACES lighting.
## - Rounded matte clay island mounds, handcrafted landmarks (Windmill, Clock Tower,
##   MathMart Kiosk, stepping stones, multi-tier clay trees, drifting clouds, wooden NPCs).
## - ZERO broken Unicode emojis — crisp inline SVG icons via `CozyUI`.
## - Clean HUD layout:
##   - Top-Left: `<- Judul`, Star pill, Coin pill, `Kelas X` badge.
##   - Top-Right: `Kronik`, `Quest`, highlighted warm-amber `MathMart`, `Kamera`, `Waktu`.
##   - Bottom-Center: Compact floating District Dock with locked pastel district accents.
##   - Floating Contextual Interaction Pill with amber `[E]` keycap badge above the dock.
## - Distance-faded, non-overlapping `Label3D` tags that only clarify when near Si 0.

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")
const CozyUI = preload("res://scripts/ui/CozyUI.gd")
const CozyProps = preload("res://scripts/world/CozyProps3D.gd")
const MathMartScene = preload("res://scenes/ui/MathMartModal.tscn")
const DialogueScene = preload("res://scenes/ui/DialogueOverlay.tscn")
const ChronicleScene = preload("res://scenes/ui/ChronicleBookModal.tscn")
const QuestLogScene = preload("res://scenes/ui/QuestLogModal.tscn")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

const OVERVIEW_CAM_POS := Vector3(0.0, 10.2, 15.8)
const OVERVIEW_LOOK_AT := Vector3(0.0, 0.7, 0.0)
const ROAM_SPEED := 5.2
const INTERACT_RADIUS := 2.45

const DISTRICT_VIEWS: Dictionary = {
	"desa_angka": {
		"pos": Vector3(-5.8, 0.35, -3.6),
		"cam_pos": Vector3(-9.4, 5.2, 2.4),
		"look_at": Vector3(-5.8, 1.0, -3.6),
		"primary": Color("#4ADE80"),
		"secondary": Color("#B45309"),
		"name": "Desa Angka & Operasi",
		"short_name": "Desa Angka",
	},
	"menara_logika": {
		"pos": Vector3(5.8, 0.35, -3.6),
		"cam_pos": Vector3(9.4, 5.5, 2.4),
		"look_at": Vector3(5.8, 1.6, -3.6),
		"primary": Color("#A78BFA"),
		"secondary": Color("#FEF3C7"),
		"name": "Menara Logika & Pola",
		"short_name": "Menara Logika",
	},
	"teluk_geometri": {
		"pos": Vector3(5.5, 0.28, 4.3),
		"cam_pos": Vector3(9.0, 5.0, 10.0),
		"look_at": Vector3(5.5, 0.8, 4.3),
		"primary": Color("#38BDF8"),
		"secondary": Color("#FDE68A"),
		"name": "Teluk Geometri & Ukuran",
		"short_name": "Teluk Geometri",
	},
	"pasar_dunia_nyata": {
		"pos": Vector3(-5.5, 0.35, 4.3),
		"cam_pos": Vector3(-9.0, 5.0, 10.0),
		"look_at": Vector3(-5.5, 0.9, 4.3),
		"primary": Color("#FB923C"),
		"secondary": Color("#F472B6"),
		"name": "Pasar Dunia Nyata",
		"short_name": "Pasar",
	},
}

const WORLD_LORE_SHARDS: Array[Dictionary] = [
	{"id": "lore_01", "pos": Vector3(0.0, 1.05, 2.85), "color": "#FDE047"},
	{"id": "lore_02", "pos": Vector3(-6.8, 1.05, -4.6), "color": "#4ADE80"},
	{"id": "lore_04", "pos": Vector3(6.8, 1.05, -4.5), "color": "#A78BFA"},
	{"id": "lore_07", "pos": Vector3(6.6, 1.05, 5.3), "color": "#38BDF8"},
	{"id": "lore_10", "pos": Vector3(-6.6, 1.05, 5.2), "color": "#FB923C"},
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
var _clock_hour_hand: Node3D
var _clock_minute_hand: Node3D
var _clouds: Array[Node3D] = []
var _move_marker: MeshInstance3D

var _elapsed: float = 0.0
var _cam_tween: Tween = null
var _selected_district: String = ""
var _follow_camera_mode: bool = true
var _click_target_pos: Vector3 = Vector3.ZERO
var _has_click_target: bool = false

var _interactables: Array[Dictionary] = []
var _nearest_interactable: Dictionary = {}
var _crystal_orbs: Array[MeshInstance3D] = []
var _crystal_lights: Array[OmniLight3D] = []
## Distance-faded Label3D entries: `{ label: Label3D, anchor_pos: Vector3, max_dist: float }`
var _floating_labels: Array[Dictionary] = []

# HUD references
var _stars_lbl: Label
var _coins_lbl: Label
var _grade_btn: Button
var _time_btn: Button
var _cam_btn: Button
var _interact_pill: PanelContainer
var _interact_text_lbl: Label
var _dock_panel: PanelContainer
var _drawer_panel: PanelContainer
var _drawer_title: Label
var _drawer_subtitle: Label
var _drawer_games_hbox: HBoxContainer
var _toast_panel: PanelContainer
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
		_on_clock_updated(DayNightCycle.current_hour, DayNightCycle.current_minute, DayNightCycle.current_second, 0.5)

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

		var st: Dictionary = GameManager.get_story_state()
		if not bool(st.get("prologue_seen", false)):
			call_deferred("_trigger_prologue")

	_update_time_btn()


func _exit_tree() -> void:
	if DayNightCycle:
		if DayNightCycle.phase_changed.is_connected(_on_phase_changed):
			DayNightCycle.phase_changed.disconnect(_on_phase_changed)
		if DayNightCycle.clock_updated.is_connected(_on_clock_updated):
			DayNightCycle.clock_updated.disconnect(_on_clock_updated)
	if GameManager:
		if GameManager.currency_changed.is_connected(_on_currency_changed):
			GameManager.currency_changed.disconnect(_on_currency_changed)
		if GameManager.grade_changed.is_connected(_on_grade_changed):
			GameManager.grade_changed.disconnect(_on_grade_changed)
		if GameManager.loadout_changed.is_connected(_apply_3d_district_decorations):
			GameManager.loadout_changed.disconnect(_apply_3d_district_decorations)
		if GameManager.story_state_updated.is_connected(_sync_story_visuals):
			GameManager.story_state_updated.disconnect(_sync_story_visuals)
		if GameManager.toast_requested.is_connected(_show_toast):
			GameManager.toast_requested.disconnect(_show_toast)


func _trigger_prologue() -> void:
	if _dialogue_overlay and is_instance_valid(_dialogue_overlay):
		_dialogue_overlay.call("play_dialogue", "prologue_intro")


func _on_dialogue_finished(key: String) -> void:
	if key == "prologue_intro" and GameManager:
		GameManager.complete_prologue()
		_show_toast("Prolog selesai! Jelajahi pulau (WASD / Klik Tanah) atau temui Si 1 di Desa Angka.")


func _unhandled_input(event: InputEvent) -> void:
	if _is_any_modal_open():
		return

	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_E or event.keycode == KEY_SPACE:
			if not _nearest_interactable.is_empty():
				_execute_interactable(_nearest_interactable)
				return

	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		if camera == null:
			return
		var ray_origin: Vector3 = camera.project_ray_origin(event.position)
		var ray_dir: Vector3 = camera.project_ray_normal(event.position)
		if abs(ray_dir.y) > 0.001:
			var t: float = (0.45 - ray_origin.y) / ray_dir.y
			if t > 0.0 and t < 65.0:
				var hit: Vector3 = ray_origin + ray_dir * t
				if Vector2(hit.x, hit.z).length() <= 9.6:
					_click_target_pos = Vector3(hit.x, 0.45, hit.z)
					_has_click_target = true
					if _move_marker:
						_move_marker.position = Vector3(hit.x, 0.50, hit.z)
						_move_marker.visible = true


func _process(delta: float) -> void:
	_elapsed += delta
	if _windmill_blades:
		_windmill_blades.rotation.z -= delta * 1.35
	if _submarine_prop:
		_submarine_prop.position.y = 0.14 + sin(_elapsed * 2.1) * 0.13

	for i in range(_clouds.size()):
		var cl := _clouds[i]
		cl.position.x += delta * (0.20 + float(i) * 0.05)
		if cl.position.x > 14.0:
			cl.position.x = -14.0

	if _lore_shards_root:
		for shard in _lore_shards_root.get_children():
			if shard is Node3D and shard.visible:
				(shard as Node3D).rotation.y += delta * 1.8
				(shard as Node3D).position.y = 1.05 + sin(_elapsed * 3.0) * 0.14

	_update_si0_roaming(delta)
	_update_proximity_prompt()
	_update_floating_labels()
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
		if planar.length() > 9.5:
			planar = planar.normalized() * 9.5
		_si0.position = Vector3(planar.x, 0.45, planar.y)
		if _si0.has_method("apply_roam_motion"):
			_si0.call("apply_roam_motion", velocity, delta)


func _update_proximity_prompt() -> void:
	if _si0 == null or _interact_pill == null or _is_any_modal_open() or _drawer_panel.visible:
		if _interact_pill:
			_interact_pill.visible = false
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
		_interact_pill.visible = false
	else:
		_interact_pill.visible = true
		_interact_text_lbl.text = String(best_item.get("label", "Interaksi"))


## Smoothly hides distant Label3D tags so they never clutter or clip off-screen.
func _update_floating_labels() -> void:
	if _si0 == null:
		return
	var p := Vector2(_si0.position.x, _si0.position.z)
	for entry in _floating_labels:
		var lbl: Label3D = entry["label"]
		if not is_instance_valid(lbl):
			continue
		var pos: Vector3 = entry["anchor_pos"]
		var max_d: float = float(entry["max_dist"])
		var d: float = p.distance_to(Vector2(pos.x, pos.z))
		var alpha: float = clampf(1.0 - (d - (max_d * 0.55)) / (max_d * 0.45), 0.0, 1.0)
		lbl.visible = alpha > 0.05
		if lbl.visible:
			lbl.modulate.a = alpha
			lbl.outline_modulate.a = alpha * 0.90


func _update_camera(delta: float) -> void:
	if not _follow_camera_mode or not _selected_district.is_empty() or _si0 == null or camera == null:
		return
	var desired_pos := _si0.position + Vector3(0.0, 5.4, 7.6)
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
			_show_toast("Catatan Kronik ditemukan! Baca selengkapnya di Buku Kronik.")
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
			else:
				_dialogue_overlay.call("play_dialogue", "npc_pedagang_pasar", "market_mirror", false)


func _setup_sky() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#4AA3E8")
	sky_mat.sky_horizon_color = Color("#C9ECFD")
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	world_env.environment = env


func _build_hub_island() -> void:
	# Stylized Animated Ocean with shoreline foam
	add_child(CozyProps.build_stylized_ocean(125.0, 9.6))

	# Warm matte sandstone-cream central plaza (NEVER blown-out bright white!)
	var plaza := CozyProps.build_rounded_island_mound(4.35, Color("#E9D8B4"), Color("#B0834F"))
	plaza.position = Vector3(0.0, 0.0, 0.0)
	add_child(plaza)

	# Click-to-move ring indicator
	_move_marker = MeshInstance3D.new()
	var mt := TorusMesh.new()
	mt.inner_radius = 0.24
	mt.outer_radius = 0.36
	_move_marker.mesh = mt
	_move_marker.material_override = CozyProps.clay_mat(Color("#FACC15"), 0.4, Color("#FDE047"), 1.0)
	_move_marker.visible = false
	add_child(_move_marker)

	# 4 Distinct Matte Clay District Islands
	_build_district_desa_angka()
	_build_district_menara_logika()
	_build_district_teluk_geometri()
	_build_district_pasar_dunia_nyata()

	# Central Handcrafted MathMart Kiosk
	_build_central_mathmart_kiosk()

	# 4 Central Harmony Crystal Pedestals
	_build_harmony_crystal_pedestals()

	# 5 Rounded Wooden-Peg Story NPCs
	_build_story_npcs()

	# Glowing Collectible Lore Log Shards
	_build_lore_shards()

	# Soft Drifting Clouds
	for c_cfg in [
		[Vector3(-7.0, 7.2, -7.5), 1.3],
		[Vector3(4.5, 7.8, -8.2), 1.15],
		[Vector3(9.5, 6.8, 3.0), 1.2],
	]:
		var cl := CozyProps.build_clay_cloud(c_cfg[0], float(c_cfg[1]))
		add_child(cl)
		_clouds.append(cl)

	# Dynamic 3D District Decorations container
	_decorations_root = Node3D.new()
	_decorations_root.name = "PlacedDistrictDecorations"
	add_child(_decorations_root)

	_build_night_atmosphere()

	# Playable Si 0 Mascot
	_si0 = Si0MascotScript.new()
	_si0.name = "Si0Mascot"
	_si0.position = Vector3(1.55, 0.45, 1.55)
	add_child(_si0)


func _build_district_desa_angka() -> void:
	var cfg: Dictionary = DISTRICT_VIEWS["desa_angka"]
	var root := _create_district_island("desa_angka", cfg["pos"], Color("#56C478"), Color("#9A6332"), 3.65)
	var mill := CozyProps.build_windmill(Vector3(-0.9, 0.42, -0.65))
	root.add_child(mill["root"])
	_windmill_blades = mill["blades"]
	root.add_child(CozyProps.build_clay_tree(Vector3(1.45, 0.42, -1.2), 0.95, Color("#22C55E")))
	root.add_child(CozyProps.build_clay_tree(Vector3(-2.1, 0.42, 0.95), 0.85, Color("#4ADE80")))


func _build_district_menara_logika() -> void:
	var cfg: Dictionary = DISTRICT_VIEWS["menara_logika"]
	var root := _create_district_island("menara_logika", cfg["pos"], Color("#A78BFA"), Color("#7E68B8"), 3.65)
	var clk := CozyProps.build_clock_tower(Vector3(0.25, 0.42, -0.55), Color("#9F82F5"))
	root.add_child(clk["root"])
	_clock_hour_hand = clk["hour_hand"]
	_clock_minute_hand = clk["minute_hand"]
	root.add_child(CozyProps.build_clay_tree(Vector3(-1.85, 0.42, -1.1), 0.88, Color("#C4B5FD")))


func _build_district_teluk_geometri() -> void:
	var cfg: Dictionary = DISTRICT_VIEWS["teluk_geometri"]
	var root := _create_district_island("teluk_geometri", cfg["pos"], Color("#EED79B"), Color("#C9A26B"), 3.65)

	_submarine_prop = Node3D.new()
	_submarine_prop.position = Vector3(2.0, 0.14, 1.85)
	root.add_child(_submarine_prop)
	var hull := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.40
	cap.height = 1.48
	hull.mesh = cap
	hull.rotation_degrees.z = 90.0
	hull.material_override = CozyProps.clay_mat(Color("#FACC15"), 0.68)
	_submarine_prop.add_child(hull)

	var arch := MeshInstance3D.new()
	var tor := TorusMesh.new()
	tor.inner_radius = 0.72
	tor.outer_radius = 0.94
	arch.mesh = tor
	arch.rotation_degrees.x = 90.0
	arch.position = Vector3(-0.65, 1.10, -0.45)
	arch.material_override = CozyProps.clay_mat(Color("#38BDF8"), 0.72)
	root.add_child(arch)
	root.add_child(CozyProps.build_lamp_post(Vector3(1.1, 0.42, -1.2)))


func _build_district_pasar_dunia_nyata() -> void:
	var cfg: Dictionary = DISTRICT_VIEWS["pasar_dunia_nyata"]
	var root := _create_district_island("pasar_dunia_nyata", cfg["pos"], Color("#F2A063"), Color("#C46D3B"), 3.65)
	root.add_child(CozyProps.build_mathmart_kiosk(Vector3(-0.35, 0.42, -0.55), 0.72))
	root.add_child(CozyProps.build_clay_tree(Vector3(1.75, 0.42, 1.05), 0.90, Color("#F472B6")))


func _create_district_island(slug: String, pos: Vector3, top_col: Color, rim_col: Color, radius: float) -> Node3D:
	var root := Node3D.new()
	root.name = "District_%s" % slug
	root.position = pos
	add_child(root)

	root.add_child(CozyProps.build_rounded_island_mound(radius, top_col, rim_col))

	# Wooden plank bridge linking district to center plaza
	var dir_to_center := (-pos).normalized()
	var connector := MeshInstance3D.new()
	var bridge_box := BoxMesh.new()
	bridge_box.size = Vector3(1.35, 0.16, 2.95)
	connector.mesh = bridge_box
	connector.material_override = CozyProps.clay_mat(Color("#9A5B25"), 0.84)
	var bridge_local_pos := dir_to_center * (radius - 0.05) + Vector3(0.0, 0.40, 0.0)
	connector.look_at_from_position(
		bridge_local_pos,
		bridge_local_pos + dir_to_center,
		Vector3.UP
	)
	root.add_child(connector)
	return root


func _build_central_mathmart_kiosk() -> void:
	var kiosk := CozyProps.build_mathmart_kiosk(Vector3(-0.45, 0.42, -0.25), 0.92)
	kiosk.name = "MathMartKiosk"
	add_child(kiosk)

	# Clean non-overlapping Label3D placed higher above roof ridge
	var sign_lbl := _make_clean_label3d("MathMart · Kios Si 0", Vector3(0.0, 3.05, 0.0), 30, Color("#FEF3C7"))
	kiosk.add_child(sign_lbl)
	_floating_labels.append({"label": sign_lbl, "anchor_pos": Vector3(-0.45, 0.45, 0.4), "max_dist": 7.5})

	var area := Area3D.new()
	area.input_ray_pickable = true
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(2.5, 2.2, 2.1)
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
		"pos": Vector3(-0.45, 0.45, 1.15),
	})


func _build_harmony_crystal_pedestals() -> void:
	_crystals_root = Node3D.new()
	_crystals_root.name = "HarmonyCrystalPedestals"
	add_child(_crystals_root)

	var configs := [
		[Vector3(-2.6, 0.42, -1.7), Color("#4ADE80")],
		[Vector3(2.6, 0.42, -1.7), Color("#A78BFA")],
		[Vector3(2.6, 0.42, 1.7), Color("#38BDF8")],
		[Vector3(-2.6, 0.42, 1.7), Color("#FB923C")],
	]
	for cfg in configs:
		var pos: Vector3 = cfg[0]
		var col: Color = cfg[1]
		var ped := MeshInstance3D.new()
		var pc := CylinderMesh.new()
		pc.top_radius = 0.30
		pc.bottom_radius = 0.40
		pc.height = 0.62
		pc.radial_segments = 16
		ped.mesh = pc
		ped.material_override = CozyProps.clay_mat(Color("#CBD5E1"), 0.84)
		ped.position = pos + Vector3(0.0, 0.31, 0.0)
		_crystals_root.add_child(ped)

		var orb := MeshInstance3D.new()
		var sph := SphereMesh.new()
		sph.radius = 0.27
		sph.height = 0.66
		orb.mesh = sph
		var omat := CozyProps.clay_mat(Color("#94A3B8"), 0.45, col, 0.0)
		orb.material_override = omat
		orb.position = pos + Vector3(0.0, 0.96, 0.0)
		orb.set_meta("lit_color", col)
		_crystals_root.add_child(orb)
		_crystal_orbs.append(orb)

		var light := OmniLight3D.new()
		light.light_color = col
		light.light_energy = 0.0
		light.omni_range = 4.4
		light.position = pos + Vector3(0.0, 1.25, 0.0)
		_crystals_root.add_child(light)
		_crystal_lights.append(light)


func _build_story_npcs() -> void:
	# Carefully spaced positions & y offsets so labels NEVER overlap MathMart or clip off-screen!
	var npcs := [
		{"id": "arsiparis", "name": "Arsiparis", "pos": Vector3(0.95, 0.44, -2.85), "color": "#F59E0B", "hat": "#FEF3C7"},
		{"id": "si1", "name": "Si 1 · Desa Angka", "pos": Vector3(-4.25, 0.42, -2.45), "color": "#4ADE80", "hat": "#B45309"},
		{"id": "penjaga_menara", "name": "Penjaga Menara", "pos": Vector3(4.25, 0.42, -2.45), "color": "#A78BFA", "hat": "#FEF3C7"},
		{"id": "si9", "name": "Si 9 · Dewan Pilar", "pos": Vector3(3.95, 0.38, 3.15), "color": "#38BDF8", "hat": "#FDE68A"},
		{"id": "pedagang_pasar", "name": "Pedagang Pasar", "pos": Vector3(-3.95, 0.42, 3.15), "color": "#FB923C", "hat": "#F472B6"},
	]
	for npc in npcs:
		var pos: Vector3 = npc["pos"]
		var npc_id: String = String(npc["id"])
		var npc_name: String = String(npc["name"])

		var holder := CozyProps.build_wooden_npc(Color(String(npc["color"])), Color(String(npc["hat"])))
		holder.position = pos
		add_child(holder)

		var lbl := _make_clean_label3d(npc_name, Vector3(0.0, 1.72, 0.0), 28, Color("#FFFBEB"))
		holder.add_child(lbl)
		_floating_labels.append({"label": lbl, "anchor_pos": pos, "max_dist": 6.2})

		var area := Area3D.new()
		area.input_ray_pickable = true
		var col_s := CollisionShape3D.new()
		var sph := SphereShape3D.new()
		sph.radius = 0.85
		col_s.shape = sph
		col_s.position = Vector3(0.0, 0.72, 0.0)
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
		box.size = Vector3(0.30, 0.54, 0.30)
		crystal.mesh = box
		crystal.rotation_degrees = Vector3(35.0, 0.0, 35.0)
		crystal.material_override = CozyProps.clay_mat(col, 0.25, col, 1.8)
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
					_show_toast("Catatan Kronik ditemukan! Baca di Buku Kronik.")
		)

		_interactables.append({
			"id": lore_id,
			"kind": "lore",
			"label": "Ambil Serpihan Kronik",
			"pos": pos,
		})


func _build_night_atmosphere() -> void:
	var fireflies := CPUParticles3D.new()
	fireflies.position = Vector3(0.0, 2.0, 0.0)
	fireflies.amount = 30
	fireflies.lifetime = 3.8
	fireflies.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	fireflies.emission_box_extents = Vector3(8.5, 2.0, 7.5)
	fireflies.gravity = Vector3(0.0, 0.05, 0.0)
	var fm := SphereMesh.new()
	fm.radius = 0.045
	fm.height = 0.09
	fm.material = CozyProps.clay_mat(Color("#FDE047"), 0.3, Color("#FDE047"), 2.0)
	fireflies.mesh = fm
	fireflies.add_to_group("night_fireflies")
	add_child(fireflies)


func _build_hub_hud() -> void:
	var hud := CanvasLayer.new()
	hud.name = "HubHUD"
	add_child(hud)

	# --- TOP BAR: Left Cluster (Compact Pills) + Right Cluster (Icon + Short Label Pills) ---
	var top_bar := HBoxContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_left = 18
	top_bar.offset_top = 14
	top_bar.offset_right = -18
	top_bar.offset_bottom = 58
	top_bar.add_theme_constant_override("separation", 8)
	hud.add_child(top_bar)

	# Top-Left Cluster
	var title_btn := Button.new()
	title_btn.text = "<- Judul"
	CozyUI.style_button(title_btn, "frosted", Color("#FFFBEB"), "home", 16)
	title_btn.pressed.connect(func() -> void:
		if GameManager:
			GameManager.go_to_title()
	)
	top_bar.add_child(title_btn)

	var star_pill := CozyUI.make_stat_pill("star", "0", Color("#FDE047"))
	_stars_lbl = star_pill["label"]
	top_bar.add_child(star_pill["panel"])

	var coin_pill := CozyUI.make_stat_pill("coin", "0", Color("#FBBF24"))
	_coins_lbl = coin_pill["label"]
	top_bar.add_child(coin_pill["panel"])

	_grade_btn = Button.new()
	_grade_btn.text = "Kelas 1"
	CozyUI.style_button(_grade_btn, "frosted", Color("#4ADE80"), "grade", 17)
	_grade_btn.pressed.connect(_cycle_grade)
	top_bar.add_child(_grade_btn)

	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_bar.add_child(spacer)

	# Top-Right Cluster
	var kronik_btn := Button.new()
	kronik_btn.text = "Kronik"
	CozyUI.style_button(kronik_btn, "frosted", Color("#A78BFA"), "book", 17)
	kronik_btn.pressed.connect(func() -> void:
		if _chronicle_modal:
			_chronicle_modal.call("open_book")
	)
	top_bar.add_child(kronik_btn)

	var quest_btn := Button.new()
	quest_btn.text = "Quest"
	CozyUI.style_button(quest_btn, "frosted", Color("#4ADE80"), "quest", 17)
	quest_btn.pressed.connect(func() -> void:
		if _quest_modal:
			_quest_modal.call("open_quests", "main")
	)
	top_bar.add_child(quest_btn)

	var mart_btn := Button.new()
	mart_btn.text = "MathMart"
	CozyUI.style_button(mart_btn, "primary", Color("#F59E0B"), "shop", 18)
	mart_btn.pressed.connect(open_mathmart)
	top_bar.add_child(mart_btn)

	_cam_btn = Button.new()
	_cam_btn.text = "Ikuti"
	CozyUI.style_button(_cam_btn, "frosted", Color("#38BDF8"), "camera", 17)
	_cam_btn.pressed.connect(_toggle_camera_mode)
	top_bar.add_child(_cam_btn)

	_time_btn = Button.new()
	_time_btn.text = "Waktu"
	CozyUI.style_button(_time_btn, "frosted", Color("#F59E0B"), "clock", 17)
	_time_btn.pressed.connect(func() -> void:
		if DayNightCycle:
			DayNightCycle.cycle_demo_phase()
			_update_time_btn()
		if AudioManager:
			AudioManager.play_sfx("pop")
	)
	top_bar.add_child(_time_btn)

	# --- TOAST NOTIFICATION PILL ---
	_toast_panel = PanelContainer.new()
	_toast_panel.visible = false
	_toast_panel.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_toast_panel.offset_left = -280
	_toast_panel.offset_right = 280
	_toast_panel.offset_top = 70
	_toast_panel.offset_bottom = 112
	_toast_panel.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color(0.09, 0.11, 0.22, 0.88), Color("#FACC15"), 18, 16, 8, 2, 8)
	)
	hud.add_child(_toast_panel)

	_toast_lbl = Label.new()
	_toast_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_toast_lbl.add_theme_color_override("font_color", Color("#FFFBEB"))
	_toast_panel.add_child(_toast_lbl)

	# --- CONTEXTUAL INTERACTION PILL WITH AMBER [E] KEYCAP BADGE ---
	_interact_pill = PanelContainer.new()
	_interact_pill.visible = false
	_interact_pill.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_interact_pill.offset_left = -195
	_interact_pill.offset_right = 195
	_interact_pill.offset_top = -142
	_interact_pill.offset_bottom = -92
	_interact_pill.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color(0.08, 0.10, 0.19, 0.88), Color("#F59E0B"), 22, 14, 8, 2, 10)
	)
	hud.add_child(_interact_pill)

	var int_btn := Button.new()
	int_btn.flat = true
	int_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	int_btn.pressed.connect(func() -> void:
		if not _nearest_interactable.is_empty():
			_execute_interactable(_nearest_interactable)
	)
	_interact_pill.add_child(int_btn)

	var int_row := HBoxContainer.new()
	int_row.alignment = BoxContainer.ALIGNMENT_CENTER
	int_row.add_theme_constant_override("separation", 10)
	int_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_interact_pill.add_child(int_row)

	var keycap := PanelContainer.new()
	keycap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	keycap.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color("#F59E0B"), Color("#FEF3C7"), 10, 10, 3, 2, 2)
	)
	int_row.add_child(keycap)

	var key_lbl := Label.new()
	key_lbl.text = "E"
	key_lbl.add_theme_font_size_override("font_size", 15)
	key_lbl.add_theme_color_override("font_color", Color("#FFFBEB"))
	keycap.add_child(key_lbl)

	_interact_text_lbl = Label.new()
	_interact_text_lbl.text = "Buka Kios MathMart Si 0"
	_interact_text_lbl.add_theme_font_size_override("font_size", 16)
	_interact_text_lbl.add_theme_color_override("font_color", Color("#FFFBEB"))
	int_row.add_child(_interact_text_lbl)

	# --- BOTTOM-CENTER FLOATING DISTRICT DOCK ---
	_dock_panel = PanelContainer.new()
	_dock_panel.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_dock_panel.offset_left = -335
	_dock_panel.offset_right = 335
	_dock_panel.offset_top = -76
	_dock_panel.offset_bottom = -16
	_dock_panel.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color(0.08, 0.10, 0.20, 0.78), Color(1, 1, 1, 0.20), 24, 12, 8, 2, 10)
	)
	hud.add_child(_dock_panel)

	var dock_row := HBoxContainer.new()
	dock_row.alignment = BoxContainer.ALIGNMENT_CENTER
	dock_row.add_theme_constant_override("separation", 8)
	_dock_panel.add_child(dock_row)

	for slug in ["desa_angka", "menara_logika", "teluk_geometri", "pasar_dunia_nyata"]:
		var d_cfg: Dictionary = DISTRICT_VIEWS[slug]
		var d_btn := Button.new()
		d_btn.text = String(d_cfg["short_name"])
		d_btn.custom_minimum_size = Vector2(148, 42)
		d_btn.add_theme_font_size_override("font_size", 15)
		CozyUI.style_button(d_btn, "accent", d_cfg["primary"])
		d_btn.pressed.connect(select_district.bind(slug))
		dock_row.add_child(d_btn)

	# --- BOTTOM DISTRICT MINI-GAME DRAWER (replaces dock while open) ---
	_drawer_panel = PanelContainer.new()
	_drawer_panel.name = "DistrictDrawer"
	_drawer_panel.visible = false
	_drawer_panel.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	_drawer_panel.offset_left = 24
	_drawer_panel.offset_right = -24
	_drawer_panel.offset_top = -238
	_drawer_panel.offset_bottom = -18
	CozyUI.style_modal_card(_drawer_panel, Color("#38BDF8"))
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
	close_drawer_btn.text = "Tutup"
	CozyUI.style_button(close_drawer_btn, "frosted")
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


func _make_clean_label3d(txt: String, local_pos: Vector3, size_px: int, tint: Color) -> Label3D:
	var lbl := Label3D.new()
	lbl.text = txt
	lbl.font_size = size_px
	lbl.modulate = tint
	lbl.outline_modulate = Color(0.08, 0.10, 0.20, 0.90)
	lbl.outline_size = 7
	lbl.position = local_pos
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	return lbl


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
			_crystal_lights[i].light_energy = 1.7 if lit else 0.0

	var unlocked_logs: Array = st.get("lore_logs_unlocked", [])
	if _lore_shards_root:
		for shard in _lore_shards_root.get_children():
			shard.visible = not unlocked_logs.has(shard.name)


func _apply_3d_district_decorations(loadout: Dictionary) -> void:
	if _decorations_root == null:
		return
	for child in _decorations_root.get_children():
		child.queue_free()

	var placed: Array = loadout.get("placed_decorations", [])
	for dec_id_v in placed:
		match String(dec_id_v):
			"dec_desa_lanterns":
				_decorations_root.add_child(CozyProps.build_lamp_post(Vector3(-4.4, 0.42, -2.0)))
			"dec_menara_banners":
				var pole := MeshInstance3D.new()
				var pc := CylinderMesh.new()
				pc.top_radius = 0.06
				pc.bottom_radius = 0.08
				pc.height = 2.2
				pole.mesh = pc
				pole.material_override = CozyProps.clay_mat(Color("#FEF3C7"), 0.8)
				pole.position = Vector3(4.2, 1.5, -2.2)
				_decorations_root.add_child(pole)
			"dec_teluk_lighthouse":
				_decorations_root.add_child(CozyProps.build_lamp_post(Vector3(6.8, 0.35, 2.7)))
			"dec_pasar_pinwheels":
				_decorations_root.add_child(CozyProps.build_lamp_post(Vector3(-6.4, 0.42, 3.0)))
			"dec_island_fireworks_arch":
				_decorations_root.add_child(CozyProps.build_lamp_post(Vector3(-1.8, 0.42, 2.4)))
				_decorations_root.add_child(CozyProps.build_lamp_post(Vector3(1.8, 0.42, 2.4)))


func _is_lore_already_unlocked(lore_id: String) -> bool:
	if GameManager == null:
		return false
	return GameManager.get_story_state().get("lore_logs_unlocked", []).has(lore_id)


func _is_any_modal_open() -> bool:
	return (
		(_mathmart_modal and _mathmart_modal.visible)
		or (_dialogue_overlay and _dialogue_overlay.visible)
		or (_chronicle_modal and _chronicle_modal.visible)
		or (_quest_modal and _quest_modal.visible)
	)


func _toggle_camera_mode() -> void:
	_follow_camera_mode = not _follow_camera_mode
	_selected_district = ""
	_drawer_panel.visible = false
	_dock_panel.visible = true
	_cam_btn.text = "Ikuti" if _follow_camera_mode else "Peta"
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
	_dock_panel.visible = true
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

	_drawer_title.text = "%s — Kelas %d" % [String(cfg["name"]), grade]
	_drawer_subtitle.text = "Pilih permainan di bawah (5 soal per sesi · hadiah Bintang & Koin):"
	CozyUI.style_modal_card(_drawer_panel, cfg["primary"])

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
		card.custom_minimum_size = Vector2(215, 126)
		card.add_theme_stylebox_override(
			"panel",
			CozyUI.make_pill_style(Color("#FFFFFF"), cfg["primary"], 14, 12, 10, 2, 4)
		)
		_drawer_games_hbox.add_child(card)

		var cv := VBoxContainer.new()
		cv.add_theme_constant_override("separation", 5)
		card.add_child(cv)

		var t_lbl := Label.new()
		t_lbl.text = String(g.get("title", g_id))
		t_lbl.add_theme_font_size_override("font_size", 16)
		t_lbl.add_theme_color_override("font_color", Color("#0F172A"))
		cv.add_child(t_lbl)

		var sub_lbl := Label.new()
		sub_lbl.text = "%s (%d-%d)" % [String(g.get("indonesian_subtitle", "")), n_min, n_max]
		sub_lbl.add_theme_font_size_override("font_size", 12)
		sub_lbl.add_theme_color_override("font_color", Color("#475569"))
		cv.add_child(sub_lbl)

		# Crisp SVG star indicators (ZERO tofu boxes)
		var star_row := HBoxContainer.new()
		star_row.add_theme_constant_override("separation", 3)
		for si in range(3):
			var st_tex := TextureRect.new()
			st_tex.texture = CozyUI.get_icon("star" if si < earned_stars else "star_empty", 18)
			st_tex.custom_minimum_size = Vector2(18, 18)
			st_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			star_row.add_child(st_tex)
		cv.add_child(star_row)

		var play_btn := Button.new()
		play_btn.text = "Main!"
		CozyUI.style_button(play_btn, "primary", cfg["primary"], "play", 15)
		play_btn.pressed.connect(func() -> void:
			if GameManager:
				GameManager.launch_minigame_scene(g_id, district_slug)
		)
		cv.add_child(play_btn)

	_dock_panel.visible = false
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
		_stars_lbl.text = str(stars)
	if _coins_lbl:
		_coins_lbl.text = str(coins)


func _on_grade_changed(grade: int) -> void:
	if _grade_btn:
		_grade_btn.text = "Kelas %d" % grade
	if not _selected_district.is_empty():
		_populate_district_drawer(_selected_district)


func _on_phase_changed(_p: int, _n: String) -> void:
	_update_time_btn()


func _on_clock_updated(hour: int, minute: int, _s: int, _prog: float) -> void:
	if _clock_minute_hand:
		_clock_minute_hand.rotation.z = -TAU * (float(minute) / 60.0)
	if _clock_hour_hand:
		var h12: float = float(hour % 12) + float(minute) / 60.0
		_clock_hour_hand.rotation.z = -TAU * (h12 / 12.0)
	_update_time_btn()


func _update_time_btn() -> void:
	if _time_btn == null or DayNightCycle == null:
		return
	var mode := "Demo" if DayNightCycle.demo_override_enabled else "Real"
	_time_btn.text = "%s (%s)" % [DayNightCycle.get_phase_name(), mode]


func _show_toast(msg: String) -> void:
	if _toast_lbl == null or _toast_panel == null:
		return
	_toast_lbl.text = msg
	_toast_panel.visible = true
	get_tree().create_timer(3.6).timeout.connect(func() -> void:
		if is_instance_valid(_toast_panel):
			_toast_panel.visible = false
	)
