import { useEffect, useRef } from 'react'
import type * as THREE from 'three'
import { useLoadingReport } from '@/loading/LoadingProvider'
import { useTheme } from '@/theme/ThemeProvider'

/**
 * `vite.config.ts` sets `base` from FIGMA_PUBLIC_URL, so the public-dir URL has
 * to be built from BASE_URL rather than hard-coded to a leading slash.
 */
const MODEL_URL = `${import.meta.env.BASE_URL}models/mechanical-submarine.glb`

/** Radians per second; negative spins the other way. Slow enough to read as a
 *  HUD readout, not a turntable. */
const SPIN_RATE = -0.15

/** World-space size the model is normalised to, so framing is asset-independent. */
const TARGET_SIZE = 2

const DEG = Math.PI / 180

/**
 * Where the camera sits, as a compass angle around the model, in degrees.
 *
 * ELEVATION is the one that sticks — how far above the model you look from.
 * AZIMUTH only sets the *starting* horizontal angle, because the model spins
 * continuously on Y (see SPIN_RATE); seconds later the view has rotated past
 * it. Raising ELEVATION also makes the silhouette taller on screen, since more
 * of the hull's length projects vertically.
 */
const CAMERA_AZIMUTH = 55 * DEG
const CAMERA_ELEVATION = 30 * DEG

/**
 * How much of the canvas the model's bounding sphere fills — a *relative* fit,
 * not a zoom. The camera distance is derived from it, so the model occupies
 * 1/FRAMING_MARGIN of the frame at any canvas size.
 *
 * Below 1.0 the model is drawn larger than the frame and gets CROPPED. To make
 * the submarine bigger on screen, grow the canvas box in AnimationSection
 * instead — do not drop this below 1.0.
 */
const FRAMING_MARGIN = 1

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
 * still live only in `index.css`, so the "no colour in a .tsx" rule holds.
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
 * The hero submarine, rendered with three.js.
 *
 * Decorative and inert: `pointer-events` never reach it, so there is nothing to
 * announce and nothing that can swallow a scroll. `three` and the 5.9 MB model
 * are both fetched lazily, keeping them out of the initial bundle.
 */
export function SubmarineCanvas({ className = '' }: { className?: string }) {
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
    const host = hostRef.current
    if (!host) return

    let cancelled = false
    let disposed = false
    let frameId = 0
    let teardown: (() => void) | null = null

    const start = async () => {
      const THREE_NS = await import('three')
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
      if (cancelled) return

      const renderer = new THREE_NS.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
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
      scene.add(lights.hemisphere, lights.key, lights.rim, lights.ambient)
      applySceneTokens(lights)
      lightsRef.current = lights

      // The model hangs off a pivot so spinning never fights the recentering
      // offset applied to the loaded scene graph.
      const pivot = new THREE_NS.Group()
      scene.add(pivot)

      let needsRender = true
      const requestRender = () => {
        needsRender = true
      }
      renderFrameRef.current = requestRender

      const resize = () => {
        const { clientWidth, clientHeight } = host
        if (clientWidth === 0 || clientHeight === 0) return
        renderer.setSize(clientWidth, clientHeight, false)
        camera.aspect = clientWidth / clientHeight
        camera.updateProjectionMatrix()
        requestRender()
      }
      resize()

      const resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(host)

      const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      let spins = !motionQuery.matches

      const clock = new THREE_NS.Clock()
      const tick = () => {
        frameId = requestAnimationFrame(tick)
        const delta = clock.getDelta()
        if (spins) {
          pivot.rotation.y += SPIN_RATE * delta
          needsRender = true
        }
        if (!needsRender) return
        needsRender = false
        renderer.render(scene, camera)
      }

      // Nothing animates while the section is off-screen, so the loop stops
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

      const intersectionObserver = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting ?? true) play()
          else pause()
        },
        { threshold: 0 },
      )
      intersectionObserver.observe(host)

      const onMotionChange = (event: MediaQueryListEvent) => {
        spins = !event.matches
        requestRender()
      }
      motionQuery.addEventListener('change', onMotionChange)

      play()

      const loader = new GLTFLoader()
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
          // lands off-origin and `pivot` spins it around a point near its end
          // rather than its centre.
          model.scale.setScalar(scale)
          model.position.copy(center).multiplyScalar(-scale)
          pivot.add(model)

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
        intersectionObserver.disconnect()
        motionQuery.removeEventListener('change', onMotionChange)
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

  return <div ref={hostRef} aria-hidden="true" className={`size-full ${className}`} />
}
