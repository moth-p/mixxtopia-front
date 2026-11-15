import { useEffect, useRef } from 'react'
import type * as THREE from 'three'
import { measureFlight } from '@/flight/anchors'
import type { DepartFrom } from '@/flight/path'
import {
  DEPART_MS,
  IDLE_MS,
  clamp,
  clamp01,
  departurePose,
  flightPose,
  flightProgress,
  voyagePose,
  voyageProgress,
} from '@/flight/path'
import type { FlightAnchors } from '@/flight/path'
import { useLoadingReport } from '@/loading/LoadingProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { BASE_URL } from '@/base'

/**
 * Built from `BASE_URL` rather than a hard-coded leading slash, so the model still
 * resolves if the app is ever served from a sub-path.
 */
const MODEL_URL = `${BASE_URL}models/mechanical-submarine.glb`

/** Radians per second while parked in the hero; negative spins the other way. */
const SPIN_RATE = -0.15

/** Radians of parked spin per pixel of horizontal drag. ~0.01 puts a full turn
 *  at roughly 630px of travel — a comfortable throw at any canvas size. */
const DRAG_SENSITIVITY = 0.01

/** World-space size the model is normalised to, so framing is asset-independent. */
const TARGET_SIZE = 2

const DEG = Math.PI / 180
const TAU = Math.PI * 2

/**
 * Where the camera sits, as a compass angle around the model. It never moves —
 * the submarine turns and the camera watches.
 *
 * ELEVATION is load-bearing beyond framing: the bank direction below is derived
 * from `sin(ELEVATION)`, so a negative elevation would invert every bank and a
 * zero one would leave the camera edge-on to the turn plane, with no readable
 * bank at all.
 */
const CAMERA_AZIMUTH = 55 * DEG
const CAMERA_ELEVATION = 30 * DEG

/**
 * How much of the canvas the model's bounding sphere fills — a *relative* fit,
 * not a zoom. Below 1.0 the model is drawn larger than the frame and gets
 * cropped. Fitting the bounding *sphere* is what lets the attitude below turn
 * the model freely without ever clipping a corner.
 */
const FRAMING_MARGIN = 1

/** Ceiling on the drawing buffer's longest side. The canvas box is sized for
 *  the flypast peak, so without this a retina screen would allocate a very
 *  large buffer for a model that is usually drawn much smaller. */
const MAX_BUFFER_PX = 2048

/**
 * Phone-class, for the two places this scene spends GPU memory it can give back.
 *
 * Deliberately NOT `hooks/viewport.ts`'s `STATIC_REEL_QUERY`, which happens to
 * carry the same string today: that one means "the EVENTS reel is stacked rather
 * than pinned", and it is quoted in `styles/features/events.css` as well. This
 * one means "the device is likely memory-constrained". Two unrelated decisions
 * that agree on a number are not one decision, and sharing the constant would
 * mean a future change to the reel's breakpoint silently re-tuned the renderer.
 */
const PHONE_QUERY = '(width < 48rem)'

/** Device pixel ratio ceiling. Phones get less: see MAX_PIXEL_RATIO_PHONE's use. */
const MAX_PIXEL_RATIO = 2
const MAX_PIXEL_RATIO_PHONE = 1.5

/**
 * Flip to -1 if the submarine flies tail-first.
 *
 * The nose *axis* is derived — it is the model's longest bounding-box axis —
 * so this is only which of its two ends is the bow.
 */
const NOSE_FLIP = 1

/**
 * Roll about the nose, folded into the alignment below. Only needed if the GLB
 * is not Y-up; glTF mandates Y-up, so this should stay 0. If the sub flies
 * permanently on its side, this is the one number to change.
 */
const NOSE_ROLL = 0

/**
 * The docked pose: facing the viewer, yawed 45 degrees to screen-left.
 *
 * The pitch is not decoration. Seen from 30 degrees above, *any* world-
 * horizontal direction projects downward on screen — so an un-pitched dock
 * reads nose-down-left. At ~22 degrees it projects exactly level, which is what
 * "facing front, 45 degrees left" should look like. Push it past ~35 and it
 * goes back to nose-up-left.
 */
const DOCK_YAW = 45 * DEG
const DOCK_PITCH = 22 * DEG

/**
 * The parked pose in the hero, and the only attitude the boot reveal ever
 * shows: nose at the viewer, turned to screen-left, and level in *world* space.
 *
 * Deliberately un-pitched, unlike the dock above. Seen from 30 degrees up a
 * horizontal hull projects nose-down — and that foreshortened, tail-high
 * three-quarter view is the read this pose wants. Pitching it to project level
 * would aim the bow nearly at the camera and cost a third of the hull's
 * on-screen length. Do not "fix" this to match DOCK_PITCH.
 *
 * This is only where the idle spin *starts*; drag and SPIN_RATE both move off it.
 */
const REST_YAW = 30 * DEG

/**
 * Bank, driven by the path's curvature rather than by scroll speed, so the
 * roll is a function of position and scrubbing is exactly reversible.
 *
 * The sign is derived, not tuned: after the alignment below, basis +X is the
 * port wing, so a positive roll about the nose banks right — and the turn
 * centre lies to starboard whenever `sin(CAMERA_ELEVATION) > 0`, for every
 * heading. So a positive DOM turn rate always wants a positive roll.
 */
const BANK_GAIN = 0.11
const BANK_MAX = 28 * DEG

/**
 * The airplane loiter, in world units and radians against TARGET_SIZE = 2.
 *
 * The three frequencies are mutually incommensurate, so the composite never
 * visibly repeats — the difference between "aircraft holding station" and
 * "cork bobbing". Bob is a world-vertical translation; pitch and roll are
 * rotations in the craft's own frame, composed with its attitude.
 */
const BOB_AMP = 0.06
const BOB_HZ = 0.28
const PITCH_AMP = 3.5 * DEG
const PITCH_HZ = 0.19
const ROLL_AMP = 5 * DEG
const ROLL_HZ = 0.13

/** Seconds for the loiter to fade in or out. */
const FLOAT_TAU = 0.35

/**
 * The touchdown settle.
 *
 * Runs on real time rather than on scroll, because a spring that only springs
 * as fast as you scroll is not a spring.
 *
 * It fires a little before the geometric end and re-arms well below it, so
 * jitter at the boundary cannot retrigger it.
 */
const TOUCHDOWN_P = 0.97
const RE_ARM_P = 0.92

/** Envelope and frequency: ~1.4 cycles before it is spent, i.e. compress,
 *  rebound, one small dip, done inside a second. */
const SETTLE_TAU = 0.3
const SETTLE_HZ = 1.6

/**
 * Compression depth, in world units against TARGET_SIZE = 2.
 *
 * Not the on-screen depth: the envelope has already decayed to ~0.63 by the time
 * the sine reaches its first extreme, so the peak deflection is about 63% of
 * this. At ~159px per world unit at the docked size (after the camera's
 * elevation foreshortens it) that works out to an 11.5px drop.
 */
const SETTLE_DIP = 0.115

/** How far the nose comes up on the approach. */
const FLARE_PITCH = 8 * DEG

/**
 * The layer flies over everything in the hero and under the concept copy once
 * it gets there. Switched on progress, not once, so scrubbing back up restores
 * the hero order — and switched at a point where the sub is over open
 * background between the two sections, so the flip is not visible.
 */
const HERO_Z = '30'
const TRAVERSE_Z = '0'
const Z_SWITCH_P = 0.45

/**
 * The attribute BON VOYAGE's GO button raises on <html> to send the sub away.
 *
 * A DOM attribute rather than a prop or a context, and that is not laziness:
 * this component owns a WebGL context, so it must never re-render — which is
 * why `App.tsx` keeps it outside `MainGate` and why the boot reveal below is
 * read through a MutationObserver rather than through `useLoadingStatus()`.
 * The same channel `data-member-modal` already uses.
 */
const DEPART_ATTR = 'data-voyage-depart'

/** How long the sub may sit off-screen with the page still before the loop parks. */
const SLEEP_MS = 500

/** Slack, in px, around the viewport before a frame is considered wasted. */
const CULL_MARGIN = 120

interface SceneLights {
  hemisphere: THREE.HemisphereLight
  key: THREE.DirectionalLight
  rim: THREE.DirectionalLight
  ambient: THREE.AmbientLight
}

/**
 * Reads the `--model-*` tokens off `<html>`.
 *
 * This is the project's one sanctioned place to pull a colour into JS: a WebGL
 * light has no way to consume a CSS custom property. The values themselves
 * still live only in `styles/tokens/light.css`, so the "no colour in a .tsx" rule holds.
 */
function readSceneTokens() {
  const style = getComputedStyle(document.documentElement)
  const token = (name: string) => style.getPropertyValue(name).trim()
  const num = (name: string, fallback: number) => {
    const parsed = Number.parseFloat(token(name))
    return Number.isFinite(parsed) ? parsed : fallback
  }

  return {
    key: token('--model-key'),
    fill: token('--model-fill'),
    rim: token('--model-rim'),
    ambient: token('--model-ambient'),
    keyIntensity: num('--model-key-intensity', 2.4),
    rimIntensity: num('--model-rim-intensity', 1.6),
    ambientIntensity: num('--model-ambient-intensity', 0.6),
    hemiIntensity: num('--model-hemi-intensity', 1.2),
  }
}

function applySceneTokens(lights: SceneLights) {
  const tokens = readSceneTokens()


  lights.hemisphere.color.set(tokens.key)
  lights.hemisphere.groundColor.set(tokens.fill)
  lights.hemisphere.intensity = tokens.hemiIntensity

  lights.key.color.set(tokens.key)
  lights.key.intensity = tokens.keyIntensity

  lights.rim.color.set(tokens.rim)
  lights.rim.intensity = tokens.rimIntensity

  lights.ambient.color.set(tokens.ambient)
  lights.ambient.intensity = tokens.ambientIntensity
}

/**
 * The submarine, rendered with three.js — parked, grabbable, and flown.
 *
 * At rest it sits on the hero's SYS.LOG panel, spinning slowly; press and drag
 * horizontally and it follows the pointer. Scroll and it launches: it turns
 * head-on, flies out of the screen at you and fades, then reappears small at
 * the left edge of the concept section and descends onto the MixxDiagram in a
 * banking arc. Docked, it holds a level three-quarter pose and loiters.
 *
 * Orientation is a **world-space attitude**, not a screen-space roll: the nose
 * is aimed along a direction and the craft is levelled against world up, so
 * flying inverted is unreachable by construction. That is also what lets it
 * bank into turns the way an aircraft does.
 *
 * The layer is positioned **absolutely, in document coordinates**. Once docked
 * the transform is a constant and the browser scrolls the submarine natively,
 * glued to the diagram; a `fixed` layer would recompute `docY - scrollY` every
 * frame and visibly swim against it for the rest of the page.
 *
 * `three` and the model are both fetched lazily, keeping them out of the initial
 * bundle. The GLB is 0.72 MB — it was 5.6 until it was packed with `gltfpack -cc`,
 * which left its 323,230 triangles untouched and halved its GPU buffers as well.
 * See the MeshoptDecoder import, which that packing makes mandatory.
 */
export function SubmarineCanvas() {
  const layerRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const lightsRef = useRef<SceneLights | null>(null)
  const renderFrameRef = useRef<(() => void) | null>(null)
  const { theme } = useTheme()

  // The loading gate waits on this canvas, so it says when it is done. The
  // reporter's identity never changes, which is what lets the setup effect
  // below keep its empty dependency array — it must never re-run and rebuild
  // the WebGL context.
  const report = useLoadingReport()
  const reportRef = useRef(report)
  reportRef.current = report

  useEffect(() => {
    const layer = layerRef.current
    const host = hostRef.current
    if (!layer || !host) return

    let cancelled = false
    let disposed = false
    let frameId = 0
    let teardown: (() => void) | null = null

    const start = async () => {
      const THREE_NS = await import('three')
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
      /*
       * The model is packed with `gltfpack -cc`, so it arrives quantized
       * (KHR_mesh_quantization, which GLTFLoader handles unaided) and
       * meshopt-compressed (EXT_meshopt_compression, which it does not). Without
       * this decoder the load fails outright — the hero simply has no submarine
       * in it — so the two must move together: repack the asset and this import
       * is needed, drop this import and the asset must be repacked.
       *
       * It adds NO npm dependency. It ships inside `three`, from the same
       * `addons` tree GLTFLoader itself comes from, and it is dynamically
       * imported for the same reason: neither belongs in the initial bundle.
       * `setMeshoptDecoder` takes the module object as-is — GLTFLoader awaits
       * its `ready` promise internally, so there is nothing to sequence here.
       */
      const { MeshoptDecoder } = await import(
        'three/addons/libs/meshopt_decoder.module.js'
      )
      if (cancelled) return

      /*
       * `antialias` is off on a phone, and that is a memory decision rather than
       * a quality one: MSAA allocates a multisampled buffer alongside the
       * ordinary one, and this canvas is already drawing at up to DPR 1.5 there,
       * where the difference on a hull this small is very hard to see. iOS
       * Safari kills the whole tab when it runs short — see the note on
       * MemberGame's SPRITE_W — so anything the scene can hand back, it does.
       *
       * The query is read ONCE, here, and never re-read. The renderer is built
       * exactly once and never rebuilt (a re-render would tear the context
       * down, which is the whole reason this component sits outside MainGate),
       * so there is nothing a later match could be applied to. A device does not
       * cross this breakpoint without a resize, and a resize does not rebuild
       * the context.
       *
       * `low-power` asks a dual-GPU machine for the integrated chip. One
       * submarine at a few hundred pixels does not need the discrete one, and on
       * a laptop it is the difference between the fans coming on and not.
       */
      const phone = window.matchMedia(PHONE_QUERY).matches
      const renderer = new THREE_NS.WebGLRenderer({
        antialias: !phone,
        alpha: true,
        powerPreference: 'low-power',
      })
      renderer.setClearAlpha(0)
      renderer.outputColorSpace = THREE_NS.SRGBColorSpace
      renderer.toneMapping = THREE_NS.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1
      renderer.domElement.style.display = 'block'
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      host.appendChild(renderer.domElement)

      const scene = new THREE_NS.Scene()
      const camera = new THREE_NS.PerspectiveCamera(38, 1, 0.1, 100)

      const lights: SceneLights = {
        hemisphere: new THREE_NS.HemisphereLight(),
        key: new THREE_NS.DirectionalLight(),
        rim: new THREE_NS.DirectionalLight(),
        ambient: new THREE_NS.AmbientLight(),
      }
      lights.key.position.set(-3, 4, 5)
      lights.rim.position.set(4, 1.5, -5)
      // Fixed studio lights, parented to the scene rather than to the craft.
      // Lighting that turned with the hull would leave the model looking flat
      // and unchanging through every manoeuvre; fixed lights are what make a
      // real three-dimensional turn read as one.
      scene.add(lights.hemisphere, lights.key, lights.rim, lights.ambient)
      applySceneTokens(lights)
      lightsRef.current = lights

      // scene -> float -> attitude -> model
      //
      // `float` carries the loiter's world-vertical bob and nothing else.
      // `attitude` carries every rotation: aim, bank, the loiter's own pitch
      // and roll, and the one-time alignment that puts the model's nose on +Z.
      const floatGroup = new THREE_NS.Group()
      const attitude = new THREE_NS.Group()
      scene.add(floatGroup)
      floatGroup.add(attitude)

      // ---- camera basis (constant: the camera never moves) -----------------
      const WORLD_UP = new THREE_NS.Vector3(0, 1, 0)
      const AXIS_X = new THREE_NS.Vector3(1, 0, 0)
      const AXIS_Z = new THREE_NS.Vector3(0, 0, 1)

      const camFwd = new THREE_NS.Vector3(
        -Math.cos(CAMERA_ELEVATION) * Math.sin(CAMERA_AZIMUTH),
        -Math.sin(CAMERA_ELEVATION),
        -Math.cos(CAMERA_ELEVATION) * Math.cos(CAMERA_AZIMUTH),
      ).normalize()
      const camRight = new THREE_NS.Vector3().crossVectors(camFwd, WORLD_UP).normalize()
      const camUp = new THREE_NS.Vector3().crossVectors(camRight, camFwd)

      /** Straight at the viewer, but horizontal. */
      const frontLevel = new THREE_NS.Vector3(-camFwd.x, 0, -camFwd.z).normalize()

      // Yaw off the head-on direction, picking whichever sign points left on
      // screen, then pitch up so the result projects level rather than down.
      const dirDock = frontLevel.clone().applyAxisAngle(WORLD_UP, DOCK_YAW)
      if (dirDock.dot(camRight) > 0) {
        dirDock.copy(frontLevel).applyAxisAngle(WORLD_UP, -DOCK_YAW)
      }
      dirDock
        .multiplyScalar(Math.cos(DOCK_PITCH))
        .addScaledVector(WORLD_UP, Math.sin(DOCK_PITCH))
        .normalize()

      // The BON VOYAGE berth faces the other way. Derived by flipping the same
      // screen-sense test rather than by negating DOCK_YAW, so it stays correct
      // if the camera ever moves — and pitched by the identical DOCK_PITCH,
      // which is not decoration: from 30 degrees up, an un-pitched hull projects
      // nose-down whichever way it is turned. See the constant's own note.
      const dirVoyageDock = frontLevel.clone().applyAxisAngle(WORLD_UP, DOCK_YAW)
      if (dirVoyageDock.dot(camRight) < 0) {
        dirVoyageDock.copy(frontLevel).applyAxisAngle(WORLD_UP, -DOCK_YAW)
      }
      dirVoyageDock
        .multiplyScalar(Math.cos(DOCK_PITCH))
        .addScaledVector(WORLD_UP, Math.sin(DOCK_PITCH))
        .normalize()

      // Where the idle spin starts, derived the same way rather than tuned:
      // whichever sign of REST_YAW lands on the far side of camRight is the one
      // that points left on screen. `atan2(x, z)` because `dirRest` in the step
      // below is parametrised as (sin spin, ., cos spin), so this is its angle.
      const dirRestBase = frontLevel.clone().applyAxisAngle(WORLD_UP, REST_YAW)
      if (dirRestBase.dot(camRight) > 0) {
        dirRestBase.copy(frontLevel).applyAxisAngle(WORLD_UP, -REST_YAW)
      }
      const restSpin = Math.atan2(dirRestBase.x, dirRestBase.z)

      // ---- the aim ---------------------------------------------------------
      // Preallocated; nothing here allocates per frame.
      const qFix = new THREE_NS.Quaternion()
      const qAim = new THREE_NS.Quaternion()
      const qBlend = new THREE_NS.Quaternion()
      const qBank = new THREE_NS.Quaternion()
      const qLoiter = new THREE_NS.Quaternion()
      const qSpin = new THREE_NS.Quaternion()
      const qOut = new THREE_NS.Quaternion()
      const basis = new THREE_NS.Matrix4()
      const aimFwd = new THREE_NS.Vector3()
      const aimRight = new THREE_NS.Vector3(1, 0, 0)
      const aimUp = new THREE_NS.Vector3()
      const dirRest = new THREE_NS.Vector3()
      const dirTravel = new THREE_NS.Vector3()

      /**
       * Points the craft's nose along `dir`, levelled against world up.
       *
       * The cross order is load-bearing. `cross(fwd, WORLD_UP)` is also a valid
       * rotation — it just happens to be this one rolled 180 degrees, i.e.
       * upside down, and no determinant check would catch it. Built this way,
       * `up . WORLD_UP = sqrt(1 - fwd.y^2) >= 0` always, so inverted is
       * unreachable.
       */
      const aimInto = (out: THREE.Quaternion, dir: THREE.Vector3) => {
        aimFwd.copy(dir).normalize()
        aimUp.crossVectors(WORLD_UP, aimFwd)
        // Only reachable if the nose goes vertical, which the flight never
        // does; keeping the last good axis avoids a spin at the singularity.
        if (aimUp.lengthSq() > 1e-8) aimRight.copy(aimUp).normalize()
        aimUp.crossVectors(aimFwd, aimRight)
        basis.makeBasis(aimRight, aimUp, aimFwd)
        out.setFromRotationMatrix(basis)
      }

      let needsRender = true
      const requestRender = () => {
        needsRender = true
      }
      renderFrameRef.current = requestRender

      const resize = () => {
        const { clientWidth, clientHeight } = host
        if (clientWidth === 0 || clientHeight === 0) return
        // Three ceilings, and the phone one is the reason this is not just a
        // constant: DPR 3 is common on a phone, and every step of it costs the
        // square in buffer bytes. 1.5 against 3 is a quarter of the memory.
        const ratio = Math.min(
          window.devicePixelRatio,
          phone ? MAX_PIXEL_RATIO_PHONE : MAX_PIXEL_RATIO,
          MAX_BUFFER_PX / clientWidth,
        )
        renderer.setPixelRatio(ratio)
        renderer.setSize(clientWidth, clientHeight, false)
        camera.aspect = clientWidth / clientHeight
        camera.updateProjectionMatrix()
        requestRender()
      }

      const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      let reduced = motionQuery.matches

      // ---- flight state ----------------------------------------------------
      // Plain closure variables, never React state: a re-render here would tear
      // down the WebGL context.
      let anchors: FlightAnchors | null = null
      let measureDirty = true
      let lastScrollTs = 0
      let elapsed = 0

      /** The parked heading, advanced by the idle spin and by drag. */
      let spin = restSpin
      /** Its value the frame the flight began — the pose the launch blends off. */
      let launchSpin = 0
      let launched = false

      let floatGain = 0
      /** Latched at touchdown; seconds since. Re-armed below RE_ARM_P. */
      let landed = false
      let settleT = 0

      /**
       * The departure clock. `-1` while berthed, then seconds since GO, and back
       * to `-1` when BON VOYAGE puts its dock back.
       *
       * The one accumulator in the flight besides the touchdown spring, and a
       * deliberate one for the same reason. Legs 1 and 2 stay pure functions of
       * scroll, so scrubbing still retraces them exactly — including after a
       * departure has been reset, since the reset restores those legs rather
       * than resuming anything.
       */
      let departT = -1
      /**
       * Where the berth was when GO was pressed.
       *
       * Snapshotted rather than read live, because pressing GO also swaps the
       * pad for a dialog of a different size. Flying from the live anchors would
       * let that relayout move the exit curve's origin out from under a
       * departure already in flight.
       */
      let departFrom: DepartFrom | null = null
      const departed = () => document.documentElement.hasAttribute(DEPART_ATTR)

      /**
       * The transform last written, and it memoises the STRING rather than the
       * progress it came from. With one leg the two were interchangeable; with
       * three they are not — two legs can report the same progress for different
       * points, and the departure's first frame reports exactly the value leg 2
       * finished on, so a progress-keyed guard would skip that write.
       */
      let lastTransform = ''
      /** Whether the sub is still sitting in the hero, where it is grabbable. */
      let parked = true
      let lastZ = ''
      let sleepRequested = false
      let lastPointerEvents = ''

      let dragging = false
      let dragPointerId = -1
      let lastX = 0

      const applyMeasure = () => {
        const next = measureFlight()
        if (!next) return
        anchors = next
        const px = `${next.hostSize}px`
        if (layer.style.width !== px) {
          layer.style.width = px
          layer.style.height = px
          resize()
        }
      }

      /**
       * One step of the flight. Split out of `tick` so a layout change can be
       * applied while the render loop is parked — otherwise the layer would keep
       * a stale document position and could never re-enter the viewport.
       */
      const step = (delta: number) => {
        if (measureDirty) {
          measureDirty = false
          applyMeasure()
          lastTransform = ''
          needsRender = true
        }
        if (!anchors) return

        const scrollY = window.scrollY

        // ---- which leg --------------------------------------------------------
        // Leg 2 owns the pose from the moment its progress leaves 0. The handover
        // is a jump in position, and it is invisible because both sides of it are
        // off-screen at that scroll — the concept dock several viewports above,
        // the entry point off the left edge. See VOYAGE_ENTRY_CLEAR.
        const p = flightProgress(scrollY, anchors)
        const pv = voyageProgress(scrollY, anchors)
        const onVoyage = pv > 0

        // ---- the departure ----------------------------------------------------
        // Latched off the attribute, and RE-ARMED off it too: BON VOYAGE puts the
        // dock back once its section has been scrolled off screen, which drops
        // the attribute, and the sub has to be able to fly in again behind it.
        // Reduced motion snaps it straight to gone rather than playing the
        // climb-out, the same call the touchdown spring makes below.
        //
        // The reset is a plain return to the un-departed state and needs nothing
        // else: `from` narrows back to null a line below, so the pose falls
        // through to leg 2 (or leg 1) — both pure functions of scroll, so the
        // sub lands wherever the scroll says it should rather than wherever it
        // was when it left. `legP` returns to `pv` with it, which re-arms the
        // touchdown spring below RE_ARM_P on its own, and `lastTransform` is a
        // string guard rather than a progress one, so the first frame after the
        // reset writes even though the departure's last frame reported 1 too.
        const departDuration = DEPART_MS / 1000
        if (departT < 0 && departed()) {
          departT = reduced ? departDuration : 0
          const { cx, cy, voyageSize, hostSize, innerW, innerH } = anchors
          departFrom = { cx, cy, voyageSize, hostSize, innerW, innerH }
        } else if (departT >= 0 && !departed()) {
          departT = -1
          departFrom = null
          needsRender = true
        } else if (departT >= 0 && departT < departDuration) {
          departT += delta
          needsRender = true
        }
        // `from` rather than a boolean, so the snapshot narrows and the pose
        // below needs no non-null assertion to reach it.
        const from = departT >= 0 ? departFrom : null
        const leaving = from !== null
        const d = leaving ? clamp01(departT / departDuration) : 0

        const pose = from
          ? departurePose(d, from)
          : onVoyage
            ? voyagePose(pv, anchors)
            : flightPose(p, anchors)

        // What the rest of the loop treats as "how far along": the leg in charge.
        // Docked-ness, the loiter and the landing all key off this, so leg 2
        // lands and loiters exactly the way leg 1 does without a second copy —
        // and the departure un-lands the sub as it climbs away.
        const legP = leaving ? 1 - d : onVoyage ? pv : p

        // ---- parked heading -------------------------------------------------
        // Frozen the instant the flight starts, so the launch blends off a
        // fixed pose. Being a function of p rather than an accumulator is what
        // makes scrubbing back up the page land on exactly the same attitude.
        if (p <= 0) {
          launched = false
          // Pinned until the boot gate opens, so the first frame the page
          // reveals is always REST_YAW and not however far the spin drifted
          // while the model was still fetching behind an opacity-0 layer. Read
          // off the attribute for the same reason the observer below is:
          // subscribing to useLoadingStatus() would re-render this component
          // and take the WebGL context with it.
          if (document.documentElement.dataset.loading !== undefined) {
            spin = restSpin
          } else if (!dragging && !reduced) {
            spin += SPIN_RATE * delta
            needsRender = true
          }
          launchSpin = spin
        } else if (!launched) {
          launched = true
          launchSpin = spin
        }

        // ---- aim -------------------------------------------------------------
        // The nose follows the path tangent, eased off the parked heading at the
        // very start and onto the docked pose at the very end. Slerping the
        // *aim* rather than the composed quaternion keeps bank and loiter
        // composing identically on both sides of a blend boundary.
        dirTravel
          .set(0, 0, 0)
          .addScaledVector(camRight, pose.vx)
          .addScaledVector(camUp, -pose.vy)
        if (dirTravel.lengthSq() < 1e-9) dirTravel.copy(frontLevel)
        aimInto(qAim, dirTravel)

        if (pose.launchBlend < 1) {
          // What the aim eases OFF at the start of a leg, and the departure needs
          // a different answer from the other two.
          //
          // `dirRest` is the pose the sub was parked in back in the HERO, which
          // REST_YAW deliberately points screen-LEFT. Blending off that when the
          // craft is sitting on the BON VOYAGE berth facing right made it snap
          // left on the first frame of the departure and swing back over the next
          // tenth of the flight — read as the sub turning left before leaving.
          // It eases off the berth attitude instead, so it undocks from exactly
          // the pose it was in.
          if (leaving) {
            aimInto(qBlend, dirVoyageDock)
          } else {
            dirRest.set(Math.sin(launchSpin), 0, Math.cos(launchSpin))
            aimInto(qBlend, dirRest)
          }
          qAim.slerp(qBlend, 1 - pose.launchBlend)
        }
        if (pose.dockBlend > 0) {
          // CONCEPT faces left, BON VOYAGE faces right. Chosen on the leg rather
          // than on a flag, so scrubbing between them picks the right attitude
          // on the way back up as well as on the way down.
          aimInto(qBlend, onVoyage || leaving ? dirVoyageDock : dirDock)
          qAim.slerp(qBlend, pose.dockBlend)
        }

        const bank =
          clamp(BANK_GAIN * pose.turn, -BANK_MAX, BANK_MAX) *
          pose.launchBlend *
          (1 - pose.dockBlend)
        qBank.setFromAxisAngle(AXIS_Z, bank)

        // ---- loiter -----------------------------------------------------------
        // Only once underway: parked in the hero the idle spin is the rest
        // state. In flight it fades in whenever the page goes still, and once
        // docked it stays on regardless of scrolling.
        const idle = performance.now() - lastScrollTs > IDLE_MS
        // `leaving` switches the loiter OFF, and that is not tidiness. The bob is
        // a vertical oscillation, so a craft still loitering while it climbs away
        // rises non-monotonically — measured on a phone, the departure dipped 11px
        // mid-lift and read as a wobble rather than a launch. A sub under power
        // leaving a berth is not idling.
        const floatTarget =
          reduced || leaving || legP <= 0 ? 0 : idle || legP >= 1 ? 1 : 0
        if (floatGain !== floatTarget || floatGain > 1e-4) {
          floatGain += (floatTarget - floatGain) * (1 - Math.exp(-delta / FLOAT_TAU))
          if (Math.abs(floatTarget - floatGain) < 1e-4) floatGain = floatTarget
          elapsed += delta
          needsRender = true
        }
        // ---- the landing ------------------------------------------------------
        // Hysteresis between the two thresholds: scrolling back up past RE_ARM_P
        // re-arms it, so landing again replays the touchdown rather than firing
        // once for the lifetime of the page.
        if (!landed && legP >= TOUCHDOWN_P) {
          landed = true
          settleT = 0
        } else if (landed && legP < RE_ARM_P) {
          landed = false
        }
        if (landed) settleT += delta

        // `sin`, not `cos`: it starts at zero, so the gear compresses smoothly
        // out of the flight instead of jumping to full deflection on frame one.
        const springEnv = landed && !reduced ? Math.exp(-settleT / SETTLE_TAU) : 1
        const spring =
          landed && !reduced ? springEnv * Math.sin(TAU * SETTLE_HZ * settleT) : 0
        if (springEnv > 1e-3 && landed) needsRender = true

        floatGroup.position.y =
          BOB_AMP * floatGain * Math.sin(TAU * BOB_HZ * elapsed) - SETTLE_DIP * spring

        // A positive rotation about +X sends the nose +Z to (0, -sin, cos) — nose
        // DOWN. Nose-up is negative, hence the sign on the flare. (The loiter's
        // own pitch oscillates, so its sign never mattered; this one does.)
        //
        // Before touchdown `springEnv` is 1 and the nose simply rises with the
        // scroll; after it, the flare decays back to level on the same envelope
        // that rings the compression out.
        qLoiter
          .setFromAxisAngle(
            AXIS_X,
            PITCH_AMP * floatGain * Math.sin(TAU * PITCH_HZ * elapsed + 1.7) -
              FLARE_PITCH * pose.flare * springEnv,
          )
          .multiply(
            qSpin.setFromAxisAngle(AXIS_Z, ROLL_AMP * floatGain * Math.sin(TAU * ROLL_HZ * elapsed + 0.6)),
          )

        // Rightmost applies first: align the model, rock it, bank it, aim it.
        qOut.copy(qAim).multiply(qBank).multiply(qLoiter).multiply(qFix)
        if (attitude.quaternion.angleTo(qOut) > 1e-4) {
          // `.copy` — `quaternion` is a non-writable own property on Object3D,
          // so assigning to it throws under module strict mode.
          attitude.quaternion.copy(qOut)
          needsRender = true
        }

        // ---- the transform ----------------------------------------------------
        // Read right to left: centre the box on its own origin, scale about that
        // origin, then move the centre to the document point. One composited
        // property, and a constant once docked.
        const transform =
          `translate3d(${pose.x}px, ${pose.y}px, 0) scale(${pose.scale}) translate(-50%, -50%)`
        if (transform !== lastTransform) {
          lastTransform = transform
          layer.style.transform = transform
          needsRender = true
        }
        const z = p < Z_SWITCH_P ? HERO_Z : TRAVERSE_Z
        if (z !== lastZ) {
          lastZ = z
          layer.style.zIndex = z
        }
        // Grabbable only while parked, so the layer never eats a click further
        // down the page. The `loaded:` CSS variant cannot see progress.
        parked = p <= 0
        const pointerEvents = parked ? 'auto' : 'none'
        if (pointerEvents !== lastPointerEvents) {
          lastPointerEvents = pointerEvents
          layer.style.pointerEvents = pointerEvents
        }

        // Cheap and exact, since the pose is already in hand: no point rendering
        // a frame that lands off the viewport. Both axes — the flight swings far
        // enough left to leave the viewport sideways, which a vertical-only test
        // would miss entirely.
        const half = (anchors.hostSize * pose.scale) / 2
        const viewX = pose.x - window.scrollX
        const viewY = pose.y - scrollY
        const onScreen =
          viewX > -half - CULL_MARGIN &&
          viewX < window.innerWidth + half + CULL_MARGIN &&
          viewY > -half - CULL_MARGIN &&
          viewY < window.innerHeight + half + CULL_MARGIN

        if (!onScreen) needsRender = false
        // Park the loop only from here, where the pose is actually known, and
        // only once the page has been still for a while. `onScroll` restarts it
        // unconditionally, so the loop can never be stranded: an observer that
        // watched the layer instead would deadlock, because the layer can only
        // move back into view if the loop it just stopped is running.
        sleepRequested = !onScreen && performance.now() - lastScrollTs > SLEEP_MS
      }

      const clock = new THREE_NS.Clock()
      const tick = () => {
        frameId = requestAnimationFrame(tick)
        step(clock.getDelta())
        if (sleepRequested) {
          pause()
          return
        }
        if (!needsRender) return
        needsRender = false
        renderer.render(scene, camera)
      }

      // Nothing animates while the layer is off-screen, so the loop stops
      // outright rather than idling. getDelta() is reset on resume so the
      // submarine doesn't jump by however long it was parked.
      const play = () => {
        if (frameId !== 0) return
        clock.getDelta()
        frameId = requestAnimationFrame(tick)
      }
      const pause = () => {
        cancelAnimationFrame(frameId)
        frameId = 0
      }

      /**
       * Something moved on the page. Never measure from a listener — set the
       * flag, wake the loop, and let it pick the measurement up next frame.
       */
      const markDirty = () => {
        measureDirty = true
        play()
      }

      /*
       * The context can be taken away and given back, and the loop has to be
       * told both times.
       *
       * three's own WebGLRenderer already listens for this pair: it calls
       * `preventDefault()` on loss (which is the thing that makes a restore
       * possible at all) and re-initialises its GL state on restore. What it
       * knows nothing about is THIS loop. While the context is lost
       * `renderer.render()` is a no-op, so a loop left running would keep
       * consuming `needsRender` against a canvas that cannot draw — and then
       * nothing would set it again, so the restored context would render
       * nothing until the reader happened to scroll. The submarine simply stays
       * blank, which reads as a broken model rather than as a lost context.
       *
       * So: park the loop while there is nothing to draw to, and on the way back
       * ask for a frame explicitly rather than waiting for one to be asked for.
       * `requestRender` and not `markDirty`: a restore changes no layout, so
       * there is nothing to re-measure, but there is definitely something to
       * redraw.
       *
       * This matters most on exactly the device this whole change is about — a
       * browser reclaiming GPU memory is what causes a context loss in the first
       * place, so the page that survives the squeeze must not be left holding a
       * blank canvas as its reward.
       */
      const onContextLost = () => {
        pause()
      }
      const onContextRestored = () => {
        requestRender()
        play()
      }
      renderer.domElement.addEventListener('webglcontextlost', onContextLost)
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored)

      applyMeasure()
      resize()

      const resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(host)

      const onMotionChange = (event: MediaQueryListEvent) => {
        reduced = event.matches
        requestRender()
      }
      motionQuery.addEventListener('change', onMotionChange)

      // A timestamp and a wake-up, nothing else. Reading scrollY here can force
      // layout, and listeners run before style and layout have settled — the
      // tick reads it instead. `play()` is a no-op when already running, and it
      // is what guarantees the loop can always come back.
      const onScroll = () => {
        lastScrollTs = performance.now()
        play()
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', markDirty, { passive: true })

      // ---- drag, while parked ------------------------------------------------
      const onPointerDown = (event: PointerEvent) => {
        // Left button only for a mouse; touch and pen report button 0 anyway.
        if (event.pointerType === 'mouse' && event.button !== 0) return
        if (!parked) return
        dragging = true
        dragPointerId = event.pointerId
        lastX = event.clientX
        // Capture so the spin keeps tracking once the pointer leaves the canvas,
        // and so the release still lands here.
        layer.setPointerCapture(event.pointerId)
        requestRender()
      }

      const onPointerMove = (event: PointerEvent) => {
        if (!dragging || event.pointerId !== dragPointerId) return
        // clientY is deliberately ignored: drag turns the parked heading, and
        // the craft stays level.
        spin += (event.clientX - lastX) * DRAG_SENSITIVITY
        lastX = event.clientX
        requestRender()
      }

      // Three ways a drag ends. pointercancel is what arrives when a touch turns
      // into a page scroll, and lostpointercapture is the backstop for a release
      // the window never sees. Idempotent: dragPointerId is cleared first, so
      // our own releasePointerCapture below re-enters as a no-op.
      const onPointerEnd = (event: PointerEvent) => {
        if (event.pointerId !== dragPointerId) return
        dragging = false
        dragPointerId = -1
        if (layer.hasPointerCapture(event.pointerId)) layer.releasePointerCapture(event.pointerId)
      }

      layer.addEventListener('pointerdown', onPointerDown)
      layer.addEventListener('pointermove', onPointerMove)
      layer.addEventListener('pointerup', onPointerEnd)
      layer.addEventListener('pointercancel', onPointerEnd)
      layer.addEventListener('lostpointercapture', onPointerEnd)

      // A font swap moves the hero's clamp(64px,14vw,160px) title, and with it
      // everything below — including the dock, by hundreds of pixels.
      void document.fonts?.ready.then(markDirty)
      document.fonts?.addEventListener('loadingdone', markDirty)

      // The boot reveal, watched the way the CSS watches it. Subscribing to
      // useLoadingStatus() instead would re-render this component and take the
      // WebGL context down with it.
      const loadingObserver = new MutationObserver(markDirty)
      loadingObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-loading'],
      })

      // GO, and its undo. `play()` rather than `markDirty()`: nothing has moved
      // that needs re-measuring, but the loop is very likely parked — the sub is
      // berthed and the page has been still — and a departure that waits for the
      // next scroll to begin is not a departure.
      //
      // It fires on the attribute's REMOVAL as well, which is the whole of what
      // wakes the loop for the reset: BON VOYAGE drops the attribute once its
      // section is off screen, and by then the sub is well outside the viewport
      // and the loop has every reason to be asleep.
      const departObserver = new MutationObserver(play)
      departObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [DEPART_ATTR],
      })

      const bodyObserver = new ResizeObserver(markDirty)
      bodyObserver.observe(document.body)

      play()

      const loader = new GLTFLoader()
      loader.setMeshoptDecoder(MeshoptDecoder)
      loader.load(
        MODEL_URL,
        (gltf) => {
          if (cancelled || disposed) return
          const model = gltf.scene

          // Normalise: recentre on the origin, then scale to a known size so
          // the camera framing below is independent of the asset's own units.
          const box = new THREE_NS.Box3().setFromObject(model)
          const size = box.getSize(new THREE_NS.Vector3())
          const center = box.getCenter(new THREE_NS.Vector3())
          const maxDim = Math.max(size.x, size.y, size.z) || 1
          const scale = TARGET_SIZE / maxDim

          // A local matrix composes as T * R * S, so `position` is applied AFTER
          // `scale` and is therefore in the parent's space, not the model's. The
          // recentring offset has to be scaled to match — otherwise the model
          // lands off-origin and the attitude turns it about a point near its
          // end rather than its centre.
          model.scale.setScalar(scale)
          model.position.copy(center).multiplyScalar(-scale)
          attitude.add(model)

          // Pull the camera back far enough that the bounding sphere fits the
          // *narrower* of the two frustum angles at any aspect ratio.
          const radius = (size.length() / 2) * scale
          const vFov = (camera.fov * Math.PI) / 180
          const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(camera.aspect, 0.0001))
          const distance = (radius * FRAMING_MARGIN) / Math.sin(Math.min(vFov, hFov) / 2)

          camera.position.set(
            distance * Math.cos(CAMERA_ELEVATION) * Math.sin(CAMERA_AZIMUTH),
            distance * Math.sin(CAMERA_ELEVATION),
            distance * Math.cos(CAMERA_ELEVATION) * Math.cos(CAMERA_AZIMUTH),
          )
          camera.lookAt(0, 0, 0)
          camera.far = distance + radius * 4
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld(true)

          // The bow, in model space: the longest bounding-box axis, pointed by
          // NOSE_FLIP. Derived rather than eyeballed, so it survives a new asset.
          const localNose = new THREE_NS.Vector3(
            size.x >= size.y && size.x >= size.z ? NOSE_FLIP : 0,
            size.y > size.x && size.y >= size.z ? NOSE_FLIP : 0,
            size.z > size.x && size.z > size.y ? NOSE_FLIP : 0,
          )

          // The one-time alignment: rotate the model so its nose lands on +Z and
          // its up on +Y, which is the frame everything downstream assumes.
          // setFromUnitVectors is NOT usable here — it takes the minimal arc and
          // leaves the roll arbitrary, so the sub could fly on its side.
          const localUp =
            Math.abs(localNose.y) > 0.5 ? AXIS_Z.clone() : WORLD_UP.clone()
          const localRight = new THREE_NS.Vector3().crossVectors(localUp, localNose).normalize()
          const localUp2 = new THREE_NS.Vector3().crossVectors(localNose, localRight)
          qFix
            .setFromRotationMatrix(new THREE_NS.Matrix4().makeBasis(localRight, localUp2, localNose))
            .invert()
          if (NOSE_ROLL !== 0) {
            qFix.premultiply(new THREE_NS.Quaternion().setFromAxisAngle(AXIS_Z, NOSE_ROLL))
          }

          requestRender()
          reportRef.current.reportModelReady()
        },
        undefined,
        (error) => {
          // A missing model must not take the hero down with it — the section
          // simply renders without the submarine, and, since the loading gate
          // waits on this canvas, the site still opens.
          console.error('[SubmarineCanvas] failed to load model', error)
          reportRef.current.reportModelReady()
        },
      )

      teardown = () => {
        cancelAnimationFrame(frameId)
        resizeObserver.disconnect()
        loadingObserver.disconnect()
        departObserver.disconnect()
        bodyObserver.disconnect()
        motionQuery.removeEventListener('change', onMotionChange)
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', markDirty)
        document.fonts?.removeEventListener('loadingdone', markDirty)
        layer.removeEventListener('pointerdown', onPointerDown)
        layer.removeEventListener('pointermove', onPointerMove)
        layer.removeEventListener('pointerup', onPointerEnd)
        layer.removeEventListener('pointercancel', onPointerEnd)
        layer.removeEventListener('lostpointercapture', onPointerEnd)
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          onContextRestored,
        )
        lightsRef.current = null
        renderFrameRef.current = null

        scene.traverse((object) => {
          const mesh = object as THREE.Mesh
          mesh.geometry?.dispose()
          const material = mesh.material
          if (Array.isArray(material)) material.forEach((entry) => entry.dispose())
          else material?.dispose()
        })

        renderer.dispose()
        renderer.forceContextLoss()
        renderer.domElement.remove()
      }

      if (disposed) teardown()
    }

    void start()

    return () => {
      cancelled = true
      disposed = true
      teardown?.()
    }
  }, [])

  // A theme swap is the one thing that re-renders this component: the lights
  // have to be recoloured in JS because WebGL cannot read the CSS tokens.
  useEffect(() => {
    const lights = lightsRef.current
    if (!lights) return
    applySceneTokens(lights)
    renderFrameRef.current?.()
  }, [theme])

  return (
    // Sized, transformed, faded and re-stacked from JS, in document coordinates.
    // `touch-pan-y` is what keeps a one-finger vertical swipe scrolling the page
    // while the sub is grabbable — do not tighten it to `none`.
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-30 origin-top-left
        cursor-grab touch-pan-y will-change-transform active:cursor-grabbing"
    >
      {/* The boot reveal. On its own element so the CSS transform composes with
          the flight's rather than overwriting it. */}
      <div
        className="size-full origin-center scale-[0.92] opacity-0 transition-[opacity,transform]
          duration-600 loaded:scale-100 loaded:opacity-100"
      >
        <div ref={hostRef} className="size-full" />
      </div>
    </div>
  )
}
