class_name CozyProps3D
extends RefCounted
## Procedural Cozy Matte Clay / Wooden-Toy 3D Prop & Stylized Water Shader Factory.
##
## Replaces raw primitive boxes/cones/flat ocean planes with layered, beveled,
## handcrafted silhouettes (`roughness 0.75-0.86`) shared by `TitleScreen` and `HubWorld`.

const STYLIZED_WATER_SHADER := """
shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;

uniform vec4 shallow_color : source_color = vec4(0.32, 0.78, 0.92, 0.94);
uniform vec4 deep_color : source_color = vec4(0.11, 0.42, 0.68, 0.98);
uniform vec4 foam_color : source_color = vec4(0.95, 0.98, 1.0, 0.92);
uniform float shore_radius = 6.4;
uniform float foam_width = 0.85;
uniform float wave_speed = 1.15;
uniform float night_mix = 0.0;

varying vec3 v_world_pos;

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float w1 = sin(wp.x * 0.45 + TIME * wave_speed) * 0.07;
	float w2 = cos(wp.z * 0.38 - TIME * wave_speed * 0.82) * 0.06;
	VERTEX.y += w1 + w2;
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float dist = length(v_world_pos.xz);
	float depth_t = clamp((dist - shore_radius) / 14.0, 0.0, 1.0);

	vec3 day_shallow = shallow_color.rgb;
	vec3 day_deep = deep_color.rgb;
	vec3 night_shallow = vec3(0.16, 0.27, 0.48);
	vec3 night_deep = vec3(0.08, 0.12, 0.26);

	vec3 base_col = mix(
		mix(day_shallow, day_deep, depth_t),
		mix(night_shallow, night_deep, depth_t),
		night_mix
	);

	// Gentle stylized shimmer ripples
	float ripple = sin(v_world_pos.x * 1.1 + TIME * 1.4) * cos(v_world_pos.z * 0.95 - TIME * 1.1);
	base_col += vec3(0.04, 0.06, 0.08) * smoothstep(0.35, 0.95, ripple);

	// Soft animated foam ring hugging the shoreline
	float shore_wave = sin(TIME * 1.8 + atan(v_world_pos.z, v_world_pos.x) * 5.0) * 0.18;
	float foam_band = 1.0 - smoothstep(0.0, foam_width, abs(dist - (shore_radius + shore_wave)));
	float outer_ring = 1.0 - smoothstep(0.0, 0.42, abs(dist - (shore_radius + 1.15 - shore_wave * 0.6)));
	float foam_mask = clamp(foam_band * 0.85 + outer_ring * 0.32, 0.0, 1.0);

	vec3 final_col = mix(base_col, foam_color.rgb * mix(1.0, 0.62, night_mix), foam_mask);
	ALBEDO = final_col;
	ROUGHNESS = mix(0.22, 0.55, foam_mask);
	METALLIC = 0.04;
	SPECULAR = 0.55;
}
"""


static func clay_mat(col: Color, roughness: float = 0.80, emission_col: Color = Color(0, 0, 0, 0), emission_energy: float = 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = roughness
	m.metallic = 0.0
	if emission_energy > 0.0:
		m.emission_enabled = true
		m.emission = emission_col
		m.emission_energy_multiplier = emission_energy
	return m


static func build_stylized_ocean(size: float = 110.0, shore_radius: float = 6.5) -> MeshInstance3D:
	var ocean := MeshInstance3D.new()
	ocean.name = "StylizedOcean"
	var pl := PlaneMesh.new()
	pl.size = Vector2(size, size)
	pl.subdivide_width = 48
	pl.subdivide_depth = 48
	ocean.mesh = pl
	ocean.position = Vector3(0.0, -0.35, 0.0)

	var shader := Shader.new()
	shader.code = STYLIZED_WATER_SHADER
	var mat := ShaderMaterial.new()
	mat.shader = shader
	mat.set_shader_parameter("shore_radius", shore_radius)
	ocean.material_override = mat
	ocean.add_to_group("stylized_water")
	return ocean


## Layered, rounded wooden-toy island mound with grassy cap & warm earthen rim.
static func build_rounded_island_mound(radius: float, top_color: Color, rim_color: Color = Color("#D97706")) -> Node3D:
	var root := Node3D.new()

	var dirt := MeshInstance3D.new()
	var dc := CylinderMesh.new()
	dc.top_radius = radius * 1.04
	dc.bottom_radius = radius * 0.90
	dc.height = 0.85
	dc.radial_segments = 24
	dirt.mesh = dc
	dirt.material_override = clay_mat(rim_color, 0.86)
	dirt.position.y = -0.18
	root.add_child(dirt)

	var cap := MeshInstance3D.new()
	var cc := CylinderMesh.new()
	cc.top_radius = radius * 0.98
	cc.bottom_radius = radius * 1.05
	cc.height = 0.34
	cc.radial_segments = 24
	cap.mesh = cc
	cap.material_override = clay_mat(top_color, 0.82)
	cap.position.y = 0.28
	root.add_child(cap)

	var bevel := MeshInstance3D.new()
	var tor := TorusMesh.new()
	tor.inner_radius = radius * 0.82
	tor.outer_radius = radius * 1.01
	tor.rings = 24
	tor.ring_segments = 10
	bevel.mesh = tor
	bevel.scale = Vector3(1.0, 0.36, 1.0)
	bevel.position.y = 0.32
	bevel.material_override = clay_mat(top_color.lightened(0.05), 0.80)
	root.add_child(bevel)

	return root


## Rounded multi-tier clay tree with organic puff canopy & slight tilt.
static func build_clay_tree(pos: Vector3, scale_factor: float = 1.0, leaf_tint: Color = Color("#22C55E")) -> Node3D:
	var tree := Node3D.new()
	tree.position = pos
	tree.scale = Vector3.ONE * scale_factor
	tree.rotation_degrees.z = randf_range(-4.5, 4.5)

	var trunk := MeshInstance3D.new()
	var tc := CylinderMesh.new()
	tc.top_radius = 0.13
	tc.bottom_radius = 0.21
	tc.height = 0.95
	tc.radial_segments = 12
	trunk.mesh = tc
	trunk.material_override = clay_mat(Color("#92400E"), 0.85)
	trunk.position.y = 0.45
	tree.add_child(trunk)

	var puff_defs := [
		[Vector3(0.0, 1.12, 0.0), 0.56, leaf_tint],
		[Vector3(-0.34, 1.02, 0.16), 0.38, leaf_tint.lightened(0.08)],
		[Vector3(0.32, 1.04, -0.14), 0.40, leaf_tint.darkened(0.06)],
		[Vector3(0.04, 1.56, 0.02), 0.42, leaf_tint.lightened(0.12)],
	]
	for p in puff_defs:
		var puff := MeshInstance3D.new()
		var sph := SphereMesh.new()
		sph.radius = float(p[1])
		sph.height = float(p[1]) * 1.75
		sph.radial_segments = 16
		sph.rings = 10
		puff.mesh = sph
		puff.material_override = clay_mat(p[2], 0.82)
		puff.position = p[0]
		tree.add_child(puff)

	return tree


## Soft multi-sphere drifting cloud cluster.
static func build_clay_cloud(pos: Vector3, scale_factor: float = 1.0) -> Node3D:
	var cloud := Node3D.new()
	cloud.position = pos
	cloud.scale = Vector3.ONE * scale_factor
	var mat := clay_mat(Color("#FFFDF7"), 0.92)

	var puffs := [
		[Vector3(-0.62, -0.05, 0.0), 0.42],
		[Vector3(-0.20, 0.18, 0.08), 0.56],
		[Vector3(0.32, 0.10, -0.04), 0.48],
		[Vector3(0.68, -0.06, 0.04), 0.36],
	]
	for p in puffs:
		var m := MeshInstance3D.new()
		var sph := SphereMesh.new()
		sph.radius = float(p[1])
		sph.height = float(p[1]) * 1.45
		sph.radial_segments = 16
		sph.rings = 10
		m.mesh = sph
		m.material_override = mat
		m.position = p[0]
		cloud.add_child(m)
	return cloud


## Detailed wooden-toy Clock Tower: framed stone base, arched doorway, recessed glowing face + 12 ticks, pitched cap, lamp post.
static func build_clock_tower(pos: Vector3, body_color: Color = Color("#A78BFA")) -> Dictionary:
	var tower := Node3D.new()
	tower.position = pos

	# Framed stone pedestal base
	var base := MeshInstance3D.new()
	var bb := BoxMesh.new()
	bb.size = Vector3(1.85, 0.55, 1.85)
	base.mesh = bb
	base.material_override = clay_mat(Color("#E2E8F0"), 0.85)
	base.position.y = 0.27
	tower.add_child(base)

	# Tapered wooden tower shaft
	var shaft := MeshInstance3D.new()
	var sb := BoxMesh.new()
	sb.size = Vector3(1.48, 2.75, 1.48)
	shaft.mesh = sb
	shaft.material_override = clay_mat(body_color, 0.78)
	shaft.position.y = 1.90
	tower.add_child(shaft)

	# Arched doorway recess at ground floor
	var door := MeshInstance3D.new()
	var dc := CapsuleMesh.new()
	dc.radius = 0.26
	dc.height = 0.86
	door.mesh = dc
	door.material_override = clay_mat(Color("#7C2D12"), 0.82)
	door.position = Vector3(0.0, 0.72, 0.72)
	tower.add_child(door)

	# Cornice trim + Pitched Pyramid Roof Cap
	var trim := MeshInstance3D.new()
	var tb := BoxMesh.new()
	tb.size = Vector3(1.76, 0.20, 1.76)
	trim.mesh = tb
	trim.material_override = clay_mat(Color("#FEF3C7"), 0.76)
	trim.position.y = 3.32
	tower.add_child(trim)

	var roof := MeshInstance3D.new()
	var rc := CylinderMesh.new()
	rc.top_radius = 0.08
	rc.bottom_radius = 1.24
	rc.height = 1.05
	rc.radial_segments = 4
	roof.mesh = rc
	roof.rotation_degrees.y = 45.0
	roof.material_override = clay_mat(Color("#6D28D9"), 0.76)
	roof.position.y = 3.92
	tower.add_child(roof)

	# Recessed clock bezel + glowing dial + 12 tick markers
	var bezel := MeshInstance3D.new()
	var bt := TorusMesh.new()
	bt.inner_radius = 0.48
	bt.outer_radius = 0.62
	bezel.mesh = bt
	bezel.rotation_degrees.x = 90.0
	bezel.material_override = clay_mat(Color("#F59E0B"), 0.62)
	bezel.position = Vector3(0.0, 2.45, 0.74)
	tower.add_child(bezel)

	var face := MeshInstance3D.new()
	var fc := CylinderMesh.new()
	fc.top_radius = 0.50
	fc.bottom_radius = 0.50
	fc.height = 0.08
	face.mesh = fc
	var face_mat := clay_mat(Color("#FFFBEB"), 0.65, Color("#FDE68A"), 0.0)
	face.material_override = face_mat
	face.rotation_degrees.x = 90.0
	face.position = Vector3(0.0, 2.45, 0.73)
	face.add_to_group("giant_clock_glow")
	tower.add_child(face)

	var tick_mat := clay_mat(Color("#7C2D12"), 0.6)
	for h in range(12):
		var a := deg_to_rad(float(h) * 30.0)
		var tick := MeshInstance3D.new()
		var tkb := BoxMesh.new()
		tkb.size = Vector3(0.035, 0.08 if h % 3 == 0 else 0.045, 0.03)
		tick.mesh = tkb
		tick.material_override = tick_mat
		tick.position = Vector3(sin(a) * 0.40, 2.45 + cos(a) * 0.40, 0.78)
		tick.rotation_degrees.z = -float(h) * 30.0
		tower.add_child(tick)

	var hour_hand := Node3D.new()
	hour_hand.position = Vector3(0.0, 2.45, 0.80)
	var h_m := MeshInstance3D.new()
	var h_b := BoxMesh.new()
	h_b.size = Vector3(0.065, 0.28, 0.03)
	h_m.mesh = h_b
	h_m.material_override = clay_mat(Color("#EA580C"), 0.5)
	h_m.position.y = 0.11
	hour_hand.add_child(h_m)
	tower.add_child(hour_hand)

	var minute_hand := Node3D.new()
	minute_hand.position = Vector3(0.0, 2.45, 0.83)
	var m_m := MeshInstance3D.new()
	var m_b := BoxMesh.new()
	m_b.size = Vector3(0.045, 0.38, 0.03)
	m_m.mesh = m_b
	m_m.material_override = clay_mat(Color("#1E293B"), 0.5)
	m_m.position.y = 0.16
	minute_hand.add_child(m_m)
	tower.add_child(minute_hand)

	# Warm street lamp post beside tower
	tower.add_child(build_lamp_post(Vector3(1.18, 0.0, 0.85)))

	return {"root": tower, "hour_hand": hour_hand, "minute_hand": minute_hand}


## Handcrafted MathMart / Kios Si 0: pitched overhanging roof, striped awning, glowing window panes, stepping stones.
static func build_mathmart_kiosk(pos: Vector3, scale_factor: float = 1.0) -> Node3D:
	var kiosk := Node3D.new()
	kiosk.position = pos
	kiosk.scale = Vector3.ONE * scale_factor

	# Wooden foundation deck
	var deck := MeshInstance3D.new()
	var db := BoxMesh.new()
	db.size = Vector3(2.6, 0.22, 2.1)
	deck.mesh = db
	deck.material_override = clay_mat(Color("#92400E"), 0.84)
	deck.position.y = 0.11
	kiosk.add_child(deck)

	# Cozy cream-coral shop walls
	var body := MeshInstance3D.new()
	var bb := BoxMesh.new()
	bb.size = Vector3(2.25, 1.48, 1.65)
	body.mesh = bb
	body.material_override = clay_mat(Color("#FFF7ED"), 0.80)
	body.position.y = 0.96
	kiosk.add_child(body)

	# Wooden corner beams
	for sx in [-1.08, 1.08]:
		for sz in [-0.78, 0.78]:
			var post := MeshInstance3D.new()
			var pb := BoxMesh.new()
			pb.size = Vector3(0.14, 1.52, 0.14)
			post.mesh = pb
			post.material_override = clay_mat(Color("#B45309"), 0.82)
			post.position = Vector3(sx, 0.96, sz)
			kiosk.add_child(post)

	# Pitched overhanging roof
	var roof := MeshInstance3D.new()
	var pr := PrismMesh.new()
	pr.size = Vector3(2.85, 0.95, 2.15)
	roof.mesh = pr
	roof.material_override = clay_mat(Color("#FB923C"), 0.76)
	roof.position.y = 2.16
	kiosk.add_child(roof)

	# Striped Pink & Cream Awning over counter
	for i in range(5):
		var stripe := MeshInstance3D.new()
		var sb := BoxMesh.new()
		sb.size = Vector3(0.46, 0.12, 0.72)
		stripe.mesh = sb
		var col := Color("#F472B6") if i % 2 == 0 else Color("#FFFBEB")
		stripe.material_override = clay_mat(col, 0.74)
		stripe.position = Vector3((float(i) - 2.0) * 0.46, 1.58, 1.06)
		stripe.rotation_degrees.x = 18.0
		kiosk.add_child(stripe)

	# Warm glowing shop window with wooden muntin crossbars
	var win := MeshInstance3D.new()
	var wb := BoxMesh.new()
	wb.size = Vector3(1.38, 0.68, 0.08)
	win.mesh = wb
	var win_mat := clay_mat(Color("#FEF08A"), 0.30, Color("#FDE047"), 0.55)
	win.material_override = win_mat
	win.position = Vector3(0.0, 0.98, 0.84)
	win.add_to_group("night_glow_windows")
	kiosk.add_child(win)

	# Warm wooden counter ledge + stepping stones
	var counter := MeshInstance3D.new()
	var cb := BoxMesh.new()
	cb.size = Vector3(1.65, 0.14, 0.42)
	counter.mesh = cb
	counter.material_override = clay_mat(Color("#B45309"), 0.78)
	counter.position = Vector3(0.0, 0.60, 0.98)
	kiosk.add_child(counter)

	for i in range(3):
		var stone := MeshInstance3D.new()
		var sc := CylinderMesh.new()
		sc.top_radius = 0.28 - float(i) * 0.02
		sc.bottom_radius = 0.32
		sc.height = 0.08
		stone.mesh = sc
		stone.material_override = clay_mat(Color("#E2E8F0"), 0.86)
		stone.position = Vector3(float(i % 2) * 0.22 - 0.11, 0.04, 1.48 + float(i) * 0.52)
		kiosk.add_child(stone)

	kiosk.add_child(build_lamp_post(Vector3(-1.45, 0.0, 0.95)))
	return kiosk


## Tapered wooden Windmill with conical cap and framed angled sail blades.
static func build_windmill(pos: Vector3) -> Dictionary:
	var mill := Node3D.new()
	mill.position = pos

	var tower := MeshInstance3D.new()
	var tc := CylinderMesh.new()
	tc.top_radius = 0.46
	tc.bottom_radius = 0.84
	tc.height = 2.45
	tc.radial_segments = 12
	tower.mesh = tc
	tower.material_override = clay_mat(Color("#B45309"), 0.84)
	tower.position.y = 1.22
	mill.add_child(tower)

	var cap := MeshInstance3D.new()
	var cc := CylinderMesh.new()
	cc.top_radius = 0.05
	cc.bottom_radius = 0.58
	cc.height = 0.68
	cc.radial_segments = 12
	cap.mesh = cc
	cap.material_override = clay_mat(Color("#15803D"), 0.78)
	cap.position.y = 2.75
	mill.add_child(cap)

	var hub := Node3D.new()
	hub.position = Vector3(0.0, 2.15, 0.56)
	mill.add_child(hub)

	var axle := MeshInstance3D.new()
	var ax := CylinderMesh.new()
	ax.top_radius = 0.12
	ax.bottom_radius = 0.12
	ax.height = 0.26
	axle.mesh = ax
	axle.rotation_degrees.x = 90.0
	axle.material_override = clay_mat(Color("#7C2D12"), 0.76)
	hub.add_child(axle)

	var spar_mat := clay_mat(Color("#78350F"), 0.82)
	var sail_mat := clay_mat(Color("#FFFBEB"), 0.80)
	for i in range(4):
		var arm := Node3D.new()
		arm.rotation_degrees.z = float(i) * 90.0
		hub.add_child(arm)

		var spar := MeshInstance3D.new()
		var spb := BoxMesh.new()
		spb.size = Vector3(0.07, 1.22, 0.06)
		spar.mesh = spb
		spar.material_override = spar_mat
		spar.position.y = 0.62
		arm.add_child(spar)

		var sail := MeshInstance3D.new()
		var slb := BoxMesh.new()
		slb.size = Vector3(0.28, 0.92, 0.03)
		sail.mesh = slb
		sail.material_override = sail_mat
		sail.position = Vector3(0.16, 0.70, 0.03)
		sail.rotation_degrees.y = 14.0
		arm.add_child(sail)

	return {"root": mill, "blades": hub}


## Cozy warm street lamp post reactive to DayNightCycle (`night_lanterns` + `night_glow_windows`).
static func build_lamp_post(pos: Vector3) -> Node3D:
	var post := Node3D.new()
	post.position = pos

	var pole := MeshInstance3D.new()
	var pc := CylinderMesh.new()
	pc.top_radius = 0.045
	pc.bottom_radius = 0.065
	pc.height = 1.45
	pole.mesh = pc
	pole.material_override = clay_mat(Color("#475569"), 0.75)
	pole.position.y = 0.72
	post.add_child(pole)

	var bulb := MeshInstance3D.new()
	var bs := SphereMesh.new()
	bs.radius = 0.14
	bs.height = 0.28
	bulb.mesh = bs
	bulb.material_override = clay_mat(Color("#FEF08A"), 0.30, Color("#FDBA74"), 0.0)
	bulb.position.y = 1.52
	bulb.add_to_group("night_glow_windows")
	post.add_child(bulb)

	var light := OmniLight3D.new()
	light.light_color = Color("#FDBA74")
	light.omni_range = 4.6
	light.light_energy = 0.0
	light.position.y = 1.55
	light.add_to_group("night_lanterns")
	post.add_child(light)
	return post


## Charming rounded wooden-peg NPC character (head + rosy cheeks + glossy eyes + cloak body).
static func build_wooden_npc(accent_color: Color, hat_color: Color = Color("#FFFBEB")) -> Node3D:
	var root := Node3D.new()

	# Soft ground contact shadow
	var shadow := MeshInstance3D.new()
	var sc := CylinderMesh.new()
	sc.top_radius = 0.42
	sc.bottom_radius = 0.42
	sc.height = 0.02
	shadow.mesh = sc
	var sm := StandardMaterial3D.new()
	sm.albedo_color = Color(0.06, 0.08, 0.14, 0.32)
	sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	sm.roughness = 1.0
	shadow.material_override = sm
	shadow.position.y = 0.02
	root.add_child(shadow)

	# Rounded peg torso
	var torso := MeshInstance3D.new()
	var tc := CylinderMesh.new()
	tc.top_radius = 0.24
	tc.bottom_radius = 0.36
	tc.height = 0.78
	tc.radial_segments = 18
	torso.mesh = tc
	torso.material_override = clay_mat(accent_color, 0.78)
	torso.position.y = 0.42
	root.add_child(torso)

	# Wooden head
	var head := MeshInstance3D.new()
	var hs := SphereMesh.new()
	hs.radius = 0.31
	hs.height = 0.62
	hs.radial_segments = 20
	hs.rings = 12
	head.mesh = hs
	head.material_override = clay_mat(Color("#FFFBEB"), 0.76)
	head.position.y = 1.02
	root.add_child(head)

	# Cute cap/crown
	var cap := MeshInstance3D.new()
	var cc := CylinderMesh.new()
	cc.top_radius = 0.22
	cc.bottom_radius = 0.29
	cc.height = 0.20
	cap.mesh = cc
	cap.material_override = clay_mat(hat_color, 0.74)
	cap.position.y = 1.30
	root.add_child(cap)

	# Minimal glossy eyes + cheeks
	var eye_mat := clay_mat(Color("#1E293B"), 0.18)
	var blush_mat := clay_mat(Color("#FDA4AF"), 0.85)
	for s in [-1.0, 1.0]:
		var eye := MeshInstance3D.new()
		var es := SphereMesh.new()
		es.radius = 0.042
		es.height = 0.084
		eye.mesh = es
		eye.material_override = eye_mat
		eye.position = Vector3(0.10 * s, 1.05, 0.27)
		root.add_child(eye)

		var cheek := MeshInstance3D.new()
		var cs := SphereMesh.new()
		cs.radius = 0.048
		cs.height = 0.06
		cheek.mesh = cs
		cheek.material_override = blush_mat
		cheek.position = Vector3(0.17 * s, 0.96, 0.25)
		root.add_child(cheek)

	return root
