extends Node
## Adaptive Audio Manager for MathLand 3D.
##
## Features:
## - Time-of-day adaptive BGM crossfading:
##   - Morning: Kalimba
##   - Day: Marimba & Ukulele
##   - Golden Hour: Warm Electric Piano
##   - Night: Gentle Music Box
## - Subtle additive District Layer (`desa_angka`, `menara_logika`, `teluk_geometri`, `pasar_dunia_nyata`).
## - Separate BGM & SFX toggles + volumes.
## - Child-friendly SFX palette (NO harsh wrong-answer buzzers — soft `plop` / `hmm`).
## - Procedural soft-tone fallback synthesizer so interactive SFX work even before `.ogg`/`.wav`
##   assets are added to `res://assets/audio/`.

signal audio_settings_changed(bgm_enabled: bool, sfx_enabled: bool)

const BGM_PATHS: Dictionary = {
	"morning": "res://assets/audio/bgm/bgm_morning_kalimba.ogg",
	"day": "res://assets/audio/bgm/bgm_day_marimba_ukulele.ogg",
	"golden_hour": "res://assets/audio/bgm/bgm_golden_epiano.ogg",
	"night": "res://assets/audio/bgm/bgm_night_musicbox.ogg",
}

const DISTRICT_LAYER_PATHS: Dictionary = {
	"desa_angka": "res://assets/audio/bgm/layer_desa_angka.ogg",
	"menara_logika": "res://assets/audio/bgm/layer_menara_logika.ogg",
	"teluk_geometri": "res://assets/audio/bgm/layer_teluk_geometri.ogg",
	"pasar_dunia_nyata": "res://assets/audio/bgm/layer_pasar_dunia_nyata.ogg",
}

const SFX_PATHS: Dictionary = {
	"pop": "res://assets/audio/sfx/sfx_pop.wav",
	"boing": "res://assets/audio/sfx/sfx_boing.wav",
	"chime": "res://assets/audio/sfx/sfx_chime.wav",
	"coin": "res://assets/audio/sfx/sfx_coin.wav",
	"sparkle": "res://assets/audio/sfx/sfx_sparkle.wav",
	"plop": "res://assets/audio/sfx/sfx_plop.wav",
	"hmm": "res://assets/audio/sfx/sfx_hmm.wav",
	"fanfare": "res://assets/audio/sfx/sfx_fanfare.wav",
}

const CROSSFADE_SEC: float = 1.6
const SILENT_DB: float = -60.0
const DISTRICT_LAYER_RATIO: float = 0.42

var bgm_enabled: bool = true
var sfx_enabled: bool = true
var bgm_volume: float = 0.75
var sfx_volume: float = 0.90

var _bgm_player_a: AudioStreamPlayer
var _bgm_player_b: AudioStreamPlayer
var _district_layer_player: AudioStreamPlayer
var _sfx_pool: Array[AudioStreamPlayer] = []
var _sfx_pool_idx: int = 0

var _active_is_a: bool = true
var _current_phase_slug: String = ""
var _current_district_slug: String = ""
var _procedural_sfx_cache: Dictionary = {}
var _bgm_tween: Tween = null
var _web_audio_unlocked: bool = false
var _pending_bgm_phase: String = ""


func _ready() -> void:
	_web_audio_unlocked = not OS.has_feature("web")
	_bgm_player_a = AudioStreamPlayer.new()
	_bgm_player_a.name = "BGMPlayerA"
	add_child(_bgm_player_a)

	_bgm_player_b = AudioStreamPlayer.new()
	_bgm_player_b.name = "BGMPlayerB"
	add_child(_bgm_player_b)

	_district_layer_player = AudioStreamPlayer.new()
	_district_layer_player.name = "DistrictLayerPlayer"
	add_child(_district_layer_player)

	for i in range(6):
		var p := AudioStreamPlayer.new()
		p.name = "SFXPlayer_%d" % i
		add_child(p)
		_sfx_pool.append(p)

	_build_procedural_sfx_fallbacks()

	if DayNightCycle:
		DayNightCycle.phase_changed.connect(_on_day_night_phase_changed)
		set_time_phase_bgm(DayNightCycle.get_phase_slug())


func _input(event: InputEvent) -> void:
	if _web_audio_unlocked:
		return
	if (event is InputEventMouseButton and event.pressed) or (event is InputEventScreenTouch and event.pressed) or (event is InputEventKey and event.pressed):
		_web_audio_unlocked = true
		if not _pending_bgm_phase.is_empty():
			var slug := _pending_bgm_phase
			_pending_bgm_phase = ""
			_current_phase_slug = ""
			set_time_phase_bgm(slug)


func set_bgm_enabled(enabled: bool) -> void:
	bgm_enabled = enabled
	_apply_bgm_volumes()
	audio_settings_changed.emit(bgm_enabled, sfx_enabled)


func set_sfx_enabled(enabled: bool) -> void:
	sfx_enabled = enabled
	audio_settings_changed.emit(bgm_enabled, sfx_enabled)


func toggle_bgm() -> bool:
	set_bgm_enabled(not bgm_enabled)
	return bgm_enabled


func toggle_sfx() -> bool:
	set_sfx_enabled(not sfx_enabled)
	return sfx_enabled


func set_volumes(new_bgm_volume: float, new_sfx_volume: float) -> void:
	bgm_volume = clampf(new_bgm_volume, 0.0, 1.0)
	sfx_volume = clampf(new_sfx_volume, 0.0, 1.0)
	_apply_bgm_volumes()


## Crossfades the primary BGM bed to match the time of day (`morning`, `day`, `golden_hour`, `night`).
func set_time_phase_bgm(phase_slug: String) -> void:
	if not _web_audio_unlocked:
		_pending_bgm_phase = phase_slug
		return
	if phase_slug == _current_phase_slug:
		return
	_current_phase_slug = phase_slug

	var path: String = String(BGM_PATHS.get(phase_slug, ""))
	if path.is_empty() or not ResourceLoader.exists(path):
		# Gracefully stay silent if external music files haven't been imported yet.
		return

	var stream: AudioStream = load(path)
	if stream == null:
		return

	var incoming := _bgm_player_b if _active_is_a else _bgm_player_a
	var outgoing := _bgm_player_a if _active_is_a else _bgm_player_b
	_active_is_a = not _active_is_a

	incoming.stream = stream
	incoming.volume_db = SILENT_DB
	incoming.play()

	var target_db := _bgm_target_db(1.0)
	if _bgm_tween and _bgm_tween.is_valid():
		_bgm_tween.kill()
	_bgm_tween = create_tween().set_parallel(true)
	_bgm_tween.tween_property(incoming, "volume_db", target_db, CROSSFADE_SEC)
	if outgoing.playing:
		_bgm_tween.tween_property(outgoing, "volume_db", SILENT_DB, CROSSFADE_SEC)
		_bgm_tween.chain().tween_callback(outgoing.stop)


## Fades in a subtle district-specific instrument layer, or fades it out when empty/`hub`.
func set_district_layer(district_slug: String) -> void:
	if district_slug == _current_district_slug:
		return
	_current_district_slug = district_slug

	var path: String = String(DISTRICT_LAYER_PATHS.get(district_slug, ""))
	if path.is_empty() or not ResourceLoader.exists(path):
		if _district_layer_player.playing:
			var tw := create_tween()
			tw.tween_property(_district_layer_player, "volume_db", SILENT_DB, 0.8)
			tw.tween_callback(_district_layer_player.stop)
		return

	var stream: AudioStream = load(path)
	if stream == null:
		return

	_district_layer_player.stream = stream
	_district_layer_player.volume_db = SILENT_DB
	_district_layer_player.play()
	var tw_in := create_tween()
	tw_in.tween_property(
		_district_layer_player, "volume_db", _bgm_target_db(DISTRICT_LAYER_RATIO), 1.0
	)


## Plays a child-friendly sound effect (`pop`, `boing`, `chime`, `coin`, `sparkle`, `plop`, `hmm`, `fanfare`).
func play_sfx(cue_name: String, pitch_jitter: float = 0.04) -> void:
	if not _web_audio_unlocked or not sfx_enabled or sfx_volume <= 0.001:
		return

	var stream: AudioStream = null
	var path: String = String(SFX_PATHS.get(cue_name, ""))
	if not path.is_empty() and ResourceLoader.exists(path):
		stream = load(path)
	elif _procedural_sfx_cache.has(cue_name):
		stream = _procedural_sfx_cache[cue_name]

	if stream == null:
		return

	var player := _sfx_pool[_sfx_pool_idx]
	_sfx_pool_idx = (_sfx_pool_idx + 1) % _sfx_pool.size()
	player.stream = stream
	player.volume_db = linear_to_db(maxf(sfx_volume, 0.001))
	player.pitch_scale = randf_range(1.0 - pitch_jitter, 1.0 + pitch_jitter)
	player.play()


## Speaks Indonesian question prompts via Godot 4 TTS (with Web Speech API fallback on HTML5/WASM).
func speak_text(text: String) -> void:
	if text.is_empty():
		return
	play_sfx("pop", 0.02)
	if OS.has_feature("web"):
		var clean_js := text.replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ").replace("\r", "")
		JavaScriptBridge.eval(
			"(function(){try{if(typeof window!=='undefined'&&'speechSynthesis' in window){window.speechSynthesis.cancel();var u=new SpeechSynthesisUtterance('%s');u.lang='id-ID';u.rate=0.95;window.speechSynthesis.speak(u);}}catch(e){}})();" % clean_js
		)
		return
	if not DisplayServer.has_feature(DisplayServer.FEATURE_TEXT_TO_SPEECH):
		return
	var voices: PackedStringArray = DisplayServer.tts_get_voices_for_language("id")
	if voices.is_empty():
		voices = DisplayServer.tts_get_voices_for_language("en")
	if voices.is_empty():
		return
	DisplayServer.tts_stop()
	DisplayServer.tts_speak(text, voices[0], 65, 1.05, 0.95)


func _on_day_night_phase_changed(_new_phase: int, _phase_name: String) -> void:
	set_time_phase_bgm(DayNightCycle.get_phase_slug())


func _bgm_target_db(multiplier: float) -> float:
	if not bgm_enabled or bgm_volume <= 0.001:
		return SILENT_DB
	return linear_to_db(maxf(bgm_volume * multiplier, 0.001))


func _apply_bgm_volumes() -> void:
	var active := _bgm_player_a if _active_is_a else _bgm_player_b
	if active.playing:
		active.volume_db = _bgm_target_db(1.0)
	if _district_layer_player.playing:
		_district_layer_player.volume_db = _bgm_target_db(DISTRICT_LAYER_RATIO)


## Synthesizes soft, gentle wooden/toy placeholder WAV tones in memory so every
## micro-interaction (`pop`, `boing`, `chime`, `plop`, `hmm`) works out of the box.
func _build_procedural_sfx_fallbacks() -> void:
	_procedural_sfx_cache["pop"] = _synth_tone(520.0, 760.0, 0.10, 0.35)
	_procedural_sfx_cache["boing"] = _synth_tone(260.0, 620.0, 0.24, 0.38)
	_procedural_sfx_cache["chime"] = _synth_chord([523.25, 659.25, 783.99], 0.32, 0.30)
	_procedural_sfx_cache["coin"] = _synth_tone(880.0, 1318.5, 0.16, 0.30)
	_procedural_sfx_cache["sparkle"] = _synth_chord([783.99, 1046.5, 1318.5], 0.28, 0.26)
	# Gentle, non-punitive wrong-answer sounds (soft low woodblock plop & mellow hum)
	_procedural_sfx_cache["plop"] = _synth_tone(310.0, 210.0, 0.16, 0.30)
	_procedural_sfx_cache["hmm"] = _synth_tone(290.0, 245.0, 0.22, 0.26)
	_procedural_sfx_cache["fanfare"] = _synth_chord([523.25, 659.25, 783.99, 1046.5], 0.55, 0.32)


func _synth_tone(start_hz: float, end_hz: float, duration_sec: float, gain: float) -> AudioStreamWAV:
	var sample_rate: int = 22050
	var frame_count: int = int(sample_rate * duration_sec)
	var data := PackedByteArray()
	data.resize(frame_count * 2)
	var phase: float = 0.0

	for i in range(frame_count):
		var t: float = float(i) / float(max(frame_count - 1, 1))
		var freq: float = lerpf(start_hz, end_hz, t)
		var env: float = sin(PI * minf(t * 8.0, 0.5)) * pow(1.0 - t, 1.8)
		phase += TAU * freq / float(sample_rate)
		var sample_f: float = sin(phase) * env * gain
		var sample_i: int = clampi(int(sample_f * 32767.0), -32768, 32767)
		data.encode_s16(i * 2, sample_i)

	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = sample_rate
	wav.stereo = false
	wav.data = data
	return wav


func _synth_chord(freqs: Array, duration_sec: float, gain: float) -> AudioStreamWAV:
	var sample_rate: int = 22050
	var frame_count: int = int(sample_rate * duration_sec)
	var data := PackedByteArray()
	data.resize(frame_count * 2)
	var note_count: float = float(max(freqs.size(), 1))

	for i in range(frame_count):
		var t: float = float(i) / float(max(frame_count - 1, 1))
		var env: float = sin(PI * minf(t * 10.0, 0.5)) * pow(1.0 - t, 1.6)
		var sum_f: float = 0.0
		for n_idx in range(freqs.size()):
			var f: float = float(freqs[n_idx])
			sum_f += sin(TAU * f * (float(i) / float(sample_rate)))
		var sample_f: float = (sum_f / note_count) * env * gain
		var sample_i: int = clampi(int(sample_f * 32767.0), -32768, 32767)
		data.encode_s16(i * 2, sample_i)

	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = sample_rate
	wav.stereo = false
	wav.data = data
	return wav
