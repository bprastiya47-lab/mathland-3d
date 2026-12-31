extends Node3D
## Live Playable Title Screen Controller for MathLand 3D (100% Viewport, No Scrolling).
##
## Features implemented in Phase 1:
## - Real-time 3D wooden-toy island alive before clicking MULAI:
##   - Pattern Train moving along an oval track (windows glow at night)
##   - Wooden Windmill blades rotating continuously
##   - Giant Clock tower hands synced in real time to device local clock (`DayNightCycle`)
##   - Submarine bobbing in the bay + animated ocean ripples
##   - Low-poly clouds & trees (clickable -> joyful particle burst)
##   - Clickable wooden number blocks (bounce + `pop` SFX)
##   - Si 0 Mascot (clickable -> 360° jump + `boing` SFX)
##   - Subtle camera parallax following cursor
## - Seamless camera zoom-in transition when `MULAI` is clicked into Grade Selection (1/2/3)
##   and Phase 1 verification hooks (Bridge Crossing & Math Builder quick test + Demo Time-of-Day toggle).

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

var _si0: Node3D
var _train_pivot: Node3D
var _windmill_blades: Node3D
var _submarine: Node3D
var _clock_hour_hand: Node3D
var _clock_minute_hand: Node3D
var _water_mesh: MeshInstance3D
var _water_base_y: float = -0.35

var _camera_base_pos: Vector3 = Vector3(0.0, 5.4, 11.8)
var _camera_look_target: Vector3 = Vector3(0.0, 1.3, 0.0)
var _parallax_offset: Vector2 = Vector2.ZERO
var _zoomed_into_hub: bool = false
var _elapsed: float = 0.0

# HUD references built cleanly for Phase 1 interactive verification
var _title_overlay: Control
var _grade_panel: PanelContainer
var _hub_preview_panel: PanelContainer
var _stars_label: Label
var _coins_label: Label
var _time_btn: Button
var _bgm_btn: Button
var _sfx_btn: Button
var _status_label: Label


func _ready() -> void:
	_setup_sky_environment()
	_build_live_island_world()
	_build_hud_overlay()

	if DayNightCycle:
		DayNightCycle.register_scene_environment(sun_light, world_env)
		DayNightCycle.clock_updated.connect(_on_clock_updated)
		DayNightCycle.phase_changed.connect(_on_phase_changed)
		_on_clock_updated(
			DayNightCycle.current_hour,
			DayNightCycle.current_minute,
			DayNightCycle.current_second,
			0.5
		)
		_update_time_button_text()

	if GameManager:
		GameManager.currency_changed.connect(_on_currency_changed)
		GameManager.question_presented.connect(_on_question_presented)
		GameManager.answer_evaluated.connect(_on_answer_evaluated)
		GameManager.toast_requested.connect(_on_toast_requested)
		_on_currency_changed(GameManager.get_stars(), GameManager.get_coins())


func _process(delta: float) -> void:
	_elapsed += delta

	# 1. Pattern Train orbiting smoothly
	if _train_pivot:
		_train_pivot.rotation.y += delta * 0.42

	# 2. Windmill blades rotating gently
	if _windmill_blades:
		_windmill_blades.rotation.z -= delta * 1.45

	# 3. Submarine bobbing in Teluk Geometri bay
	if _submarine:
		_submarine.position.y = -0.05 + sin(_elapsed * 2.1) * 0.14
		_submarine.rotation.z = sin(_elapsed * 1.4) * 0.08

	# 4. Gentle water wave motion
	if _water_mesh:
		_water_mesh.position.y = _water_base_y + sin(_elapsed * 1.6) * 0.04

	# 5. Subtle cursor camera parallax on Title Screen
	if not _zoomed_into_hub and camera:
		var viewport_size := get_viewport().get_visible_rect().size
		if viewport_size.x > 0.0 and viewport_size.y > 0.0:
			var mouse_norm := (get_viewport().get_mouse_position() / viewport_size) * 2.0 - Vector2.ONE
			_parallax_offset = _parallax_offset.lerp(mouse_norm.clamp(Vector2(-1, -1), Vector2(1, 1)), delta * 3.0)
			camera.position = _camera_base_pos + Vector3(_parallax_offset.x * 0.65, -_parallax_offset.y * 0.35, 0.0)
			camera.look_at(_camera_look_target, Vector3.UP)


func _setup_sky_environment() -> void:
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
	env.ambient_light_energy = 0.75
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	world_env.environment = env


func _build_live_island_world() -> void:
	# Ocean water plane
	var water_plane := PlaneMesh.new()
	water_plane.size = Vector2(65.0, 65.0)
	_water_mesh = MeshInstance3D.new()
	_water_mesh.mesh = water_plane
	_water_mesh.position = Vector3(0.0, _water_base_y, 0.0)
	var water_mat := _matte_mat(Color("#38BDF8"), 0.25)
	water_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	water_mat.albedo_color.a = 0.88
	_water_mesh.material_override = water_mat
	add_child(_water_mesh)

	# Central wooden-toy island base
	var island_base := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 5.6
	cyl.bottom_radius = 6.2
	cyl.height = 1.2
	cyl.radial_segments = 12
	island_base.mesh = cyl
	island_base.material_override = _matte_mat(Color("#4ADE80"), 0.85)
	island_base.position = Vector3(0.0, -0.2, 0.0)
	add_child(island_base)

	# Sandy Teluk shore ring
	var sand_ring := MeshInstance3D.new()
	var sand_cyl := CylinderMesh.new()
	sand_cyl.top_radius = 6.1
	sand_cyl.bottom_radius = 6.5
	sand_cyl.height = 0.45
	sand_cyl.radial_segments = 12
	sand_ring.mesh = sand_cyl
	sand_ring.material_override = _matte_mat(Color("#FDE68A"), 0.90)
	sand_ring.position = Vector3(0.0, -0.35, 0.0)
	add_child(sand_ring)

	# 4 District Mini Landmarks (Color-coded wooden toy landmarks)
	_build_giant_clock_tower(Vector3(-2.8, 0.4, -2.0)) # Menara Logika (#A78BFA / #FEF3C7)
	_build_windmill(Vector3(3.0, 0.4, -1.8))           # Desa Angka (#4ADE80 / #B45309)
	_build_pattern_train()                             # Orbiting wooden train with glowing night windows
	_build_submarine(Vector3(4.6, 0.0, 4.2))           # Teluk Geometri (#38BDF8 / #FDE68A)
	_build_mathmart_kiosk(Vector3(-3.1, 0.4, 2.2))     # Pasar Dunia Nyata / MathMart (#FB923C / #F472B6)

	# Interactive Number Blocks (bounce + pop SFX when clicked)
	_spawn_clickable_number_block(Vector3(-1.35, 0.72, 2.75), Color("#FB923C"))
	_spawn_clickable_number_block(Vector3(1.45, 0.72, 2.65), Color("#A78BFA"))
	_spawn_clickable_number_block(Vector3(2.25, 0.72, 2.10), Color("#38BDF8"))

	# Clickable low-poly trees & clouds (particle burst when clicked)
	_spawn_clickable_tree(Vector3(-4.1, 0.4, -0.2))
	_spawn_clickable_tree(Vector3(4.2, 0.4, 0.4))
	_spawn_clickable_cloud(Vector3(-3.6, 4.8, -3.5))
	_spawn_clickable_cloud(Vector3(3.4, 5.2, -4.2))

	# Night sky moon + fireflies (driven automatically by DayNightCycle node groups!)
	_build_night_elements()

	# Main Mascot Si 0 front and center!
	_si0 = Si0MascotScript.new()
	_si0.name = "Si0Mascot"
	_si0.position = Vector3(0.0, 0.4, 2.25)
	add_child(_si0)


func _build_giant_clock_tower(pos: Vector3) -> void:
	var tower := Node3D.new()
	tower.position = pos
	add_child(tower)

	var body := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(1.3, 3.0, 1.3)
	body.mesh = box
	body.material_override = _matte_mat(Color("#A78BFA"), 0.80)
	body.position = Vector3(0.0, 1.5, 0.0)
	tower.add_child(body)

	var face := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.52
	cyl.bottom_radius = 0.52
	cyl.height = 0.12
	face.mesh = cyl
	var face_mat := _matte_mat(Color("#FEF3C7"), 0.75)
	face_mat.emission = Color("#FDE68A")
	face.material_override = face_mat
	face.position = Vector3(0.0, 2.35, 0.66)
	face.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	face.add_to_group("giant_clock_glow")
	tower.add_child(face)

	# Clock hands synced to local time
	var hand_mat := _matte_mat(Color("#B45309"), 0.6)
	_clock_hour_hand = Node3D.new()
	_clock_hour_hand.position = Vector3(0.0, 2.35, 0.75)
	var h_mesh := MeshInstance3D.new()
	var h_box := BoxMesh.new()
	h_box.size = Vector3(0.07, 0.28, 0.04)
	h_mesh.mesh = h_box
	h_mesh.material_override = hand_mat
	h_mesh.position = Vector3(0.0, 0.12, 0.0)
	_clock_hour_hand.add_child(h_mesh)
	tower.add_child(_clock_hour_hand)

	_clock_minute_hand = Node3D.new()
	_clock_minute_hand.position = Vector3(0.0, 2.35, 0.78)
	var m_mesh := MeshInstance3D.new()
	var m_box := BoxMesh.new()
	m_box.size = Vector3(0.05, 0.40, 0.04)
	m_mesh.mesh = m_box
	m_mesh.material_override = hand_mat
	m_mesh.position = Vector3(0.0, 0.18, 0.0)
	_clock_minute_hand.add_child(m_mesh)
	tower.add_child(_clock_minute_hand)


func _build_windmill(pos: Vector3) -> void:
	var mill := Node3D.new()
	mill.position = pos
	add_child(mill)

	var body := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.45
	cyl.bottom_radius = 0.75
	cyl.height = 2.4
	cyl.radial_segments = 8
	body.mesh = cyl
	body.material_override = _matte_mat(Color("#B45309"), 0.85)
	body.position = Vector3(0.0, 1.2, 0.0)
	mill.add_child(body)

	_windmill_blades = Node3D.new()
	_windmill_blades.position = Vector3(0.0, 2.05, 0.56)
	mill.add_child(_windmill_blades)

	var blade_mat := _matte_mat(Color("#FEF3C7"), 0.8)
	for i in range(4):
		var blade := MeshInstance3D.new()
		var b_box := BoxMesh.new()
		b_box.size = Vector3(0.18, 0.95, 0.05)
		blade.mesh = b_box
		blade.material_override = blade_mat
		var holder := Node3D.new()
		holder.rotation_degrees.z = float(i) * 90.0
		blade.position = Vector3(0.0, 0.52, 0.0)
		holder.add_child(blade)
		_windmill_blades.add_child(holder)


func _build_pattern_train() -> void:
	_train_pivot = Node3D.new()
	_train_pivot.position = Vector3(0.0, 0.52, 0.0)
	add_child(_train_pivot)

	var colors := [Color("#FB923C"), Color("#A78BFA"), Color("#38BDF8")]
	for i in range(3):
		var car := Node3D.new()
		var angle: float = float(i) * 0.24
		car.position = Vector3(cos(angle) * 4.4, 0.18, sin(angle) * 4.4)
		car.rotation.y = -angle

		var hull := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(0.55, 0.42, 0.82)
		hull.mesh = box
		hull.material_override = _matte_mat(colors[i], 0.78)
		car.add_child(hull)

		var win := MeshInstance3D.new()
		var w_box := BoxMesh.new()
		w_box.size = Vector3(0.58, 0.16, 0.36)
		win.mesh = w_box
		var win_mat := _matte_mat(Color("#FEF08A"), 0.3)
		win_mat.emission = Color("#FDE047")
		win.material_override = win_mat
		win.position = Vector3(0.0, 0.08, 0.0)
		win.add_to_group("night_glow_windows")
		car.add_child(win)

		_train_pivot.add_child(car)


func _build_submarine(pos: Vector3) -> void:
	_submarine = Node3D.new()
	_submarine.position = pos
	add_child(_submarine)

	var hull := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.38
	cap.height = 1.4
	hull.mesh = cap
	hull.rotation_degrees = Vector3(0.0, 0.0, 90.0)
	hull.material_override = _matte_mat(Color("#FDE047"), 0.65)
	_submarine.add_child(hull)

	var tower := MeshInstance3D.new()
	var t_cyl := CylinderMesh.new()
	t_cyl.top_radius = 0.18
	t_cyl.bottom_radius = 0.22
	t_cyl.height = 0.45
	tower.mesh = t_cyl
	tower.position = Vector3(0.0, 0.36, 0.0)
	tower.material_override = _matte_mat(Color("#FB923C"), 0.7)
	_submarine.add_child(tower)


func _build_mathmart_kiosk(pos: Vector3) -> void:
	var kiosk := Node3D.new()
	kiosk.position = pos
	add_child(kiosk)

	var stall := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(1.25, 1.05, 1.1)
	stall.mesh = box
	stall.material_override = _matte_mat(Color("#FB923C"), 0.80)
	stall.position = Vector3(0.0, 0.52, 0.0)
	kiosk.add_child(stall)

	var awning := MeshInstance3D.new()
	var a_box := BoxMesh.new()
	a_box.size = Vector3(1.45, 0.24, 1.32)
	awning.mesh = a_box
	awning.material_override = _matte_mat(Color("#F472B6"), 0.75)
	awning.position = Vector3(0.0, 1.15, 0.0)
	kiosk.add_child(awning)


func _spawn_clickable_number_block(pos: Vector3, color: Color) -> void:
	var holder := Node3D.new()
	holder.position = pos
	add_child(holder)

	var mesh_inst := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(0.62, 0.62, 0.62)
	mesh_inst.mesh = box
	mesh_inst.material_override = _matte_mat(color, 0.76)
	holder.add_child(mesh_inst)

	var area := _attach_click_sphere(holder, 0.48)
	area.input_event.connect(func(_cam: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			if AudioManager:
				AudioManager.play_sfx("pop")
			var tw := create_tween()
			tw.tween_property(mesh_inst, "scale", Vector3(1.22, 0.76, 1.22), 0.08)
			tw.tween_property(mesh_inst, "position:y", 0.42, 0.14).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			tw.parallel().tween_property(mesh_inst, "scale", Vector3(0.88, 1.18, 0.88), 0.12)
			tw.tween_property(mesh_inst, "position:y", 0.0, 0.16).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
			tw.parallel().tween_property(mesh_inst, "scale", Vector3.ONE, 0.16)
	)


func _spawn_clickable_tree(pos: Vector3) -> void:
	var tree_node := Node3D.new()
	tree_node.position = pos
	add_child(tree_node)

	var trunk := MeshInstance3D.new()
	var t_cyl := CylinderMesh.new()
	t_cyl.top_radius = 0.14
	t_cyl.bottom_radius = 0.18
	t_cyl.height = 0.85
	trunk.mesh = t_cyl
	trunk.material_override = _matte_mat(Color("#B45309"), 0.88)
	trunk.position = Vector3(0.0, 0.42, 0.0)
	tree_node.add_child(trunk)

	var crown := MeshInstance3D.new()
	var cone := CylinderMesh.new()
	cone.top_radius = 0.05
	cone.bottom_radius = 0.72
	cone.height = 1.25
	cone.radial_segments = 7
	crown.mesh = cone
	crown.material_override = _matte_mat(Color("#22C55E"), 0.84)
	crown.position = Vector3(0.0, 1.25, 0.0)
	tree_node.add_child(crown)

	var area := _attach_click_sphere(tree_node, 0.85)
	area.position = Vector3(0.0, 1.1, 0.0)
	area.input_event.connect(func(_cam: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			if AudioManager:
				AudioManager.play_sfx("sparkle")
			_spawn_burst_particles(tree_node.global_position + Vector3(0.0, 1.4, 0.0), Color("#86EFAC"))
	)


func _spawn_clickable_cloud(pos: Vector3) -> void:
	var cloud := Node3D.new()
	cloud.position = pos
	add_child(cloud)

	var mat := _matte_mat(Color("#FFFFFF"), 0.92)
	for offset in [Vector3(-0.45, 0, 0), Vector3(0, 0.15, 0), Vector3(0.45, 0, 0)]:
		var puff := MeshInstance3D.new()
		var sph := SphereMesh.new()
		sph.radius = 0.48
		sph.height = 0.78
		puff.mesh = sph
		puff.material_override = mat
		puff.position = offset
		cloud.add_child(puff)

	var area := _attach_click_sphere(cloud, 0.95)
	area.input_event.connect(func(_cam: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			if AudioManager:
				AudioManager.play_sfx("pop")
			_spawn_burst_particles(cloud.global_position, Color("#BAE6FD"))
	)


func _build_night_elements() -> void:
	# Soft glowing moon visible at night
	var moon := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 0.95
	sph.height = 1.9
	moon.mesh = sph
	var moon_mat := _matte_mat(Color("#FEF9C3"), 0.5)
	moon_mat.emission_enabled = true
	moon_mat.emission = Color("#FEF08A")
	moon_mat.emission_energy_multiplier = 1.5
	moon.material_override = moon_mat
	moon.position = Vector3(-6.5, 8.2, -12.0)
	moon.add_to_group("sky_moon")
	add_child(moon)

	# Warm lantern light in Desa Angka / MathMart
	var lantern := OmniLight3D.new()
	lantern.light_color = Color("#FDBA74")
	lantern.omni_range = 6.0
	lantern.position = Vector3(-2.6, 1.8, 2.3)
	lantern.add_to_group("night_lanterns")
	add_child(lantern)

	# Gentle fireflies floating over the island at night
	var fireflies := CPUParticles3D.new()
	fireflies.position = Vector3(0.0, 1.8, 0.0)
	fireflies.amount = 24
	fireflies.lifetime = 3.5
	fireflies.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	fireflies.emission_box_extents = Vector3(5.0, 1.6, 5.0)
	fireflies.gravity = Vector3(0.0, 0.08, 0.0)
	var f_mesh := SphereMesh.new()
	f_mesh.radius = 0.045
	f_mesh.height = 0.09
	var f_mat := StandardMaterial3D.new()
	f_mat.albedo_color = Color("#FDE047")
	f_mat.emission_enabled = true
	f_mat.emission = Color("#FDE047")
	f_mat.emission_energy_multiplier = 2.0
	f_mesh.material = f_mat
	fireflies.mesh = f_mesh
	fireflies.add_to_group("night_fireflies")
	add_child(fireflies)


func _build_hud_overlay() -> void:
	var canvas := CanvasLayer.new()
	canvas.name = "HUD"
	add_child(canvas)

	# Top Bar: Dual Currency + Demo Time-of-Day + Audio Toggles
	var top_bar := HBoxContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_left = 18
	top_bar.offset_top = 14
	top_bar.offset_right = -18
	top_bar.offset_bottom = 58
	top_bar.add_theme_constant_override("separation", 12)
	canvas.add_child(top_bar)

	_stars_label = Label.new()
	_stars_label.text = "⭐ 0"
	top_bar.add_child(_stars_label)

	_coins_label = Label.new()
	_coins_label.text = "🪙 0"
	top_bar.add_child(_coins_label)

	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_bar.add_child(spacer)

	_time_btn = Button.new()
	_time_btn.text = "🕒 Waktu: Real-Time"
	_time_btn.pressed.connect(_on_cycle_demo_time_pressed)
	top_bar.add_child(_time_btn)

	_bgm_btn = Button.new()
	_bgm_btn.text = "🎵 BGM: ON"
	_bgm_btn.pressed.connect(func() -> void:
		if AudioManager:
			var on := AudioManager.toggle_bgm()
			_bgm_btn.text = "🎵 BGM: %s" % ("ON" if on else "OFF")
	)
	top_bar.add_child(_bgm_btn)

	_sfx_btn = Button.new()
	_sfx_btn.text = "🔊 SFX: ON"
	_sfx_btn.pressed.connect(func() -> void:
		if AudioManager:
			var on := AudioManager.toggle_sfx()
			_sfx_btn.text = "🔊 SFX: %s" % ("ON" if on else "OFF")
	)
	top_bar.add_child(_sfx_btn)

	# Center Title Overlay with MULAI CTA
	_title_overlay = VBoxContainer.new()
	_title_overlay.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_title_overlay.offset_left = -220
	_title_overlay.offset_right = 220
	_title_overlay.offset_top = -180
	_title_overlay.offset_bottom = -36
	_title_overlay.alignment = BoxContainer.ALIGNMENT_CENTER
	_title_overlay.add_theme_constant_override("separation", 10)
	canvas.add_child(_title_overlay)

	var title_lbl := Label.new()
	title_lbl.text = "MATHLAND 3D"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 42)
	_title_overlay.add_child(title_lbl)

	var sub_lbl := Label.new()
	sub_lbl.text = "Klik Si 0, balok angka, pohon, atau awan! Siap berpetualang?"
	sub_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title_overlay.add_child(sub_lbl)

	var start_btn := Button.new()
	start_btn.text = "MULAI"
	start_btn.custom_minimum_size = Vector2(220, 56)
	start_btn.add_theme_font_size_override("font_size", 24)
	start_btn.pressed.connect(_on_mulai_pressed)
	_title_overlay.add_child(start_btn)

	# Grade Selection Panel (Hidden until MULAI zoom completes)
	_grade_panel = PanelContainer.new()
	_grade_panel.visible = false
	_grade_panel.set_anchors_preset(Control.PRESET_CENTER)
	_grade_panel.offset_left = -240
	_grade_panel.offset_right = 240
	_grade_panel.offset_top = -110
	_grade_panel.offset_bottom = 110
	canvas.add_child(_grade_panel)

	var grade_box := VBoxContainer.new()
	grade_box.alignment = BoxContainer.ALIGNMENT_CENTER
	grade_box.add_theme_constant_override("separation", 12)
	_grade_panel.add_child(grade_box)

	var g_title := Label.new()
	g_title.text = "Pilih Kelasmu (SD Kelas 1 - 3)"
	g_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	g_title.add_theme_font_size_override("font_size", 22)
	grade_box.add_child(g_title)

	var g_row := HBoxContainer.new()
	g_row.alignment = BoxContainer.ALIGNMENT_CENTER
	g_row.add_theme_constant_override("separation", 12)
	grade_box.add_child(g_row)

	for grade_num in [1, 2, 3]:
		var btn := Button.new()
		btn.text = "Kelas %d" % grade_num
		btn.custom_minimum_size = Vector2(120, 52)
		btn.pressed.connect(_on_grade_selected.bind(grade_num))
		g_row.add_child(btn)

	# Phase 1 Hub / Rust Core Verification Panel
	_hub_preview_panel = PanelContainer.new()
	_hub_preview_panel.visible = false
	_hub_preview_panel.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	_hub_preview_panel.offset_left = 24
	_hub_preview_panel.offset_right = -24
	_hub_preview_panel.offset_top = -130
	_hub_preview_panel.offset_bottom = -18
	canvas.add_child(_hub_preview_panel)

	var hub_v := VBoxContainer.new()
	hub_v.add_theme_constant_override("separation", 8)
	_hub_preview_panel.add_child(hub_v)

	_status_label = Label.new()
	_status_label.text = "Selamat datang di Hub 4 Distrik! Uji generator soal Rust Phase 1:"
	hub_v.add_child(_status_label)

	var hub_row := HBoxContainer.new()
	hub_row.add_theme_constant_override("separation", 10)
	hub_v.add_child(hub_row)

	var btn_bridge := Button.new()
	btn_bridge.text = "Uji Bridge Crossing (Distrik 1)"
	btn_bridge.pressed.connect(func() -> void:
		if GameManager:
			GameManager.start_minigame("bridge_crossing", "desa_angka")
	)
	hub_row.add_child(btn_bridge)

	var btn_builder := Button.new()
	btn_builder.text = "Uji Math Builder (Distrik 1)"
	btn_builder.pressed.connect(func() -> void:
		if GameManager:
			GameManager.start_minigame("math_builder", "desa_angka")
	)
	hub_row.add_child(btn_builder)


func _on_mulai_pressed() -> void:
	if _zoomed_into_hub:
		return
	_zoomed_into_hub = true
	_title_overlay.visible = false

	if AudioManager:
		AudioManager.play_sfx("chime")
	if _si0:
		_si0.trigger_360_jump()

	# Seamless camera zoom-in transition into the 4-District Hub World
	var tw := create_tween().set_parallel(true)
	tw.tween_property(
		camera, "position", Vector3(0.0, 3.6, 6.8), 1.15
	).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	tw.chain().tween_callback(func() -> void:
		if GameManager:
			GameManager.transition_to(GameManager.GameState.GRADE_SELECT)
		_grade_panel.visible = true
	)


func _on_grade_selected(grade: int) -> void:
	if GameManager:
		GameManager.select_grade(grade)
		GameManager.transition_to(GameManager.GameState.HUB)
	_grade_panel.visible = false
	_hub_preview_panel.visible = true
	_status_label.text = "Kelas %d aktif! Pilih mini-game Distrik 1 untuk menguji Rust Question Engine." % grade


func _on_cycle_demo_time_pressed() -> void:
	if DayNightCycle:
		DayNightCycle.cycle_demo_phase()
		_update_time_button_text()
	if AudioManager:
		AudioManager.play_sfx("pop")


func _on_clock_updated(hour: int, minute: int, _second: int, _progress: float) -> void:
	if _clock_minute_hand:
		_clock_minute_hand.rotation.z = -TAU * (float(minute) / 60.0)
	if _clock_hour_hand:
		var h12: float = float(hour % 12) + float(minute) / 60.0
		_clock_hour_hand.rotation.z = -TAU * (h12 / 12.0)
	_update_time_button_text()


func _on_phase_changed(_phase: int, _name: String) -> void:
	_update_time_button_text()


func _update_time_button_text() -> void:
	if _time_btn == null or DayNightCycle == null:
		return
	var mode := "Demo" if DayNightCycle.demo_override_enabled else "Real-Time"
	_time_btn.text = "🕒 %s (%s · %s)" % [
		DayNightCycle.get_phase_name(),
		DayNightCycle.get_formatted_time(),
		mode,
	]


func _on_currency_changed(stars: int, coins: int) -> void:
	if _stars_label:
		_stars_label.text = "⭐ %d" % stars
	if _coins_label:
		_coins_label.text = "🪙 %d" % coins


func _on_question_presented(question: Dictionary) -> void:
	if _status_label:
		_status_label.text = "[Soal %d/%d] %s | Pilihan: %s" % [
			int(question.get("question_index", 0)) + 1,
			int(question.get("total_questions", 5)),
			String(question.get("prompt_text", "")),
			str(question.get("choices", [])),
		]


func _on_answer_evaluated(result: Dictionary) -> void:
	var eval_dict: Dictionary = result.get("evaluation", {})
	if _status_label and not eval_dict.is_empty():
		_status_label.text = String(eval_dict.get("mascot_message", ""))


func _on_toast_requested(message: String) -> void:
	if _status_label:
		_status_label.text = message


func _attach_click_sphere(parent: Node3D, radius: float) -> Area3D:
	var area := Area3D.new()
	area.input_ray_pickable = true
	var col := CollisionShape3D.new()
	var sph := SphereShape3D.new()
	sph.radius = radius
	col.shape = sph
	area.add_child(col)
	parent.add_child(area)
	return area


func _spawn_burst_particles(world_pos: Vector3, color: Color) -> void:
	var burst := CPUParticles3D.new()
	burst.global_position = world_pos
	burst.one_shot = true
	burst.explosiveness = 0.9
	burst.amount = 10
	burst.lifetime = 0.55
	burst.spread = 110.0
	burst.initial_velocity_min = 1.6
	burst.initial_velocity_max = 3.2
	var m := SphereMesh.new()
	m.radius = 0.06
	m.height = 0.12
	m.material = _matte_mat(color, 0.5)
	burst.mesh = m
	add_child(burst)
	burst.emitting = true
	get_tree().create_timer(0.8).timeout.connect(burst.queue_free)


func _matte_mat(color: Color, roughness: float = 0.82) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = roughness
	m.metallic = 0.0
	return m
