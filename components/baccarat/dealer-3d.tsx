'use client'

import { useEffect, useRef } from 'react'
import type { Phase } from './use-baccarat-tables'

type Winner = 'player' | 'banker' | 'tie' | null

/**
 * 3D animated dealer (CC0 "RobotExpressive" by Tomás Laulhé, via three.js examples).
 * betting → Idle (waves now and then), dealing → deals cards from the shoe, result → reacts.
 */
export function Dealer3D({ phase, winner }: { phase: Phase; winner: Winner }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef<{ phase: Phase; winner: Winner }>({ phase, winner })
  stateRef.current = { phase, winner }

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let disposed = false
    let cleanup = () => {}

    ;(async () => {
      const THREE = await import('three')
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
      if (disposed) return

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.shadowMap.enabled = true
      host.appendChild(renderer.domElement)
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      renderer.domElement.style.display = 'block'

      const scene = new THREE.Scene()
      scene.background = new THREE.Color('#1a0d12')
      scene.fog = new THREE.Fog('#1a0d12', 9, 20)

      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50)
      camera.position.set(0, 3.4, 7.2)
      camera.lookAt(0, 2.2, 0)

      scene.add(new THREE.HemisphereLight('#ffe9d6', '#2a1410', 1.4))
      const key = new THREE.SpotLight('#fff3e0', 60, 20, Math.PI / 5, 0.5)
      key.position.set(2.5, 7, 4)
      key.target.position.set(0, 1.5, 0)
      key.castShadow = true
      scene.add(key, key.target)
      const rim = new THREE.PointLight('#c2185b', 18, 12)
      rim.position.set(-3, 4, -3)
      scene.add(rim)

      // Studio curtain
      const curtain = new THREE.Mesh(
        new THREE.CylinderGeometry(9, 9, 10, 48, 1, true, Math.PI * 0.75, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: '#5a0f1f', roughness: 0.9, side: THREE.BackSide }),
      )
      curtain.position.set(0, 4, 2)
      scene.add(curtain)

      // Baccarat table (green felt, wood rail)
      const tableTop = new THREE.Mesh(
        new THREE.BoxGeometry(7, 0.12, 2.6),
        new THREE.MeshStandardMaterial({ color: '#0f6b3a', roughness: 0.95 }),
      )
      tableTop.position.set(0, 1.55, 1.6)
      tableTop.receiveShadow = true
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.22, 0.25),
        new THREE.MeshStandardMaterial({ color: '#4e2a14', roughness: 0.5 }),
      )
      rail.position.set(0, 1.6, 2.95)
      scene.add(tableTop, rail)

      // Felt labels
      const labelTex = (text: string, color: string) => {
        const c = document.createElement('canvas')
        c.width = 512
        c.height = 128
        const g = c.getContext('2d')!
        g.font = 'bold 72px sans-serif'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillStyle = color
        g.fillText(text, 256, 64)
        const t = new THREE.CanvasTexture(c)
        t.colorSpace = THREE.SRGBColorSpace
        return t
      }
      const addLabel = (text: string, color: string, x: number) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(1.6, 0.4),
          new THREE.MeshBasicMaterial({ map: labelTex(text, color), transparent: true }),
        )
        m.rotation.x = -Math.PI / 2
        m.position.set(x, 1.62, 2.3)
        scene.add(m)
      }
      addLabel('PLAYER', '#4fa3ff', -1.1)
      addLabel('BANKER', '#ff5a5a', 1.1)

      // Card shoe
      const shoe = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.3, 0.8),
        new THREE.MeshStandardMaterial({ color: '#cfd8dc', roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.85 }),
      )
      shoe.position.set(2.4, 1.76, 1.3)
      shoe.rotation.y = -0.4
      scene.add(shoe)

      // Cards
      const backMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.6 })
      const faceMat = new THREE.MeshStandardMaterial({ color: '#fafafa', roughness: 0.6 })
      const cardGeo = new THREE.BoxGeometry(0.32, 0.012, 0.46)
      const targets = [
        new THREE.Vector3(-1.35, 1.63, 1.75),
        new THREE.Vector3(1.0, 1.63, 1.75),
        new THREE.Vector3(-0.9, 1.63, 1.75),
        new THREE.Vector3(1.45, 1.63, 1.75),
        new THREE.Vector3(-1.8, 1.63, 1.75),
        new THREE.Vector3(1.9, 1.63, 1.75),
      ]
      const cards = targets.map(() => {
        const m = new THREE.Mesh(cardGeo, [faceMat, faceMat, backMat, faceMat, faceMat, faceMat])
        m.castShadow = true
        m.visible = false
        scene.add(m)
        return m
      })

      // Dealer
      let mixer: InstanceType<typeof THREE.AnimationMixer> | null = null
      const actions: Record<string, InstanceType<typeof THREE.AnimationAction>> = {}
      let current: InstanceType<typeof THREE.AnimationAction> | null = null
      let armR: InstanceType<typeof THREE.Object3D> | null = null
      let model: InstanceType<typeof THREE.Object3D> | null = null

      const play = (name: string, once = false) => {
        const next = actions[name]
        if (!next || next === current) return
        next.reset()
        next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity)
        next.clampWhenFinished = once
        next.fadeIn(0.35).play()
        current?.fadeOut(0.35)
        current = next
      }

      new GLTFLoader().load('/models/dealer.glb', (gltf) => {
        if (disposed) return
        model = gltf.scene
        model.scale.setScalar(0.62)
        model.position.set(0, 0, 0)
        model.traverse((o) => {
          if ((o as { isMesh?: boolean }).isMesh) o.castShadow = true
        })
        scene.add(model)
        armR = model.getObjectByName('UpperArm.R') ?? null
        mixer = new THREE.AnimationMixer(model)
        for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip)
        mixer.addEventListener('finished', () => play('Idle'))
        play('Idle')
      })

      const resize = () => {
        const w = host.clientWidth || 1
        const h = host.clientHeight || 1
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        // keep table framed on narrow (mobile) screens
        camera.position.z = w / h < 1 ? 7.2 + (1 - w / h) * 6 : 7.2
        camera.updateProjectionMatrix()
      }
      const ro = new ResizeObserver(resize)
      ro.observe(host)
      resize()

      const clock = new THREE.Clock()
      let lastPhase: Phase | null = null
      let phaseStart = 0
      let nextWave = 6
      let raf = 0

      const loop = () => {
        raf = requestAnimationFrame(loop)
        const dt = Math.min(clock.getDelta(), 0.05)
        const t = clock.elapsedTime
        const { phase: ph, winner: win } = stateRef.current

        if (ph !== lastPhase) {
          lastPhase = ph
          phaseStart = t
          if (ph === 'betting') {
            cards.forEach((c) => (c.visible = false))
            play('Wave', true)
            nextWave = t + 8
          } else if (ph === 'dealing') {
            play('Idle')
          } else if (ph === 'result') {
            play(win === 'tie' ? 'Yes' : 'ThumbsUp', true)
          }
        }

        if (ph === 'betting' && t > nextWave && current === actions.Idle) {
          play('Wave', true)
          nextWave = t + 9 + Math.random() * 4
        }

        // Dealing: one card every 0.55s, arm reaches to shoe then sweeps to spot
        const since = t - phaseStart
        const dealCount = ph === 'dealing' ? 4 : ph === 'result' ? 4 : 0
        cards.forEach((card, i) => {
          if (i >= dealCount) return
          const start = i * 0.55
          const p = ph === 'result' ? 1 : Math.min(1, Math.max(0, (since - start) / 0.45))
          if (p <= 0) return
          card.visible = true
          const from = shoe.position
          const to = targets[i]
          card.position.lerpVectors(from, to, p)
          card.position.y = THREE.MathUtils.lerp(from.y, to.y, p) + Math.sin(p * Math.PI) * 0.35
          card.rotation.set(0, (1 - p) * -0.4, ph === 'result' ? Math.PI : 0)
        })

        mixer?.update(dt)
        // additive dealing motion on top of the clip pose (applied after mixer)
        if (armR && ph === 'dealing') armR.rotation.z += Math.sin(since * ((2 * Math.PI) / 0.55)) * 0.45
        if (model) model.rotation.y = ph === 'dealing' ? Math.sin(since * 2) * 0.12 : 0
        renderer.render(scene, camera)
      }
      loop()

      cleanup = () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
        renderer.dispose()
        renderer.domElement.remove()
      }
    })()

    return () => {
      disposed = true
      cleanup()
    }
  }, [])

  return <div ref={hostRef} className="bc-stage3d" aria-hidden="true" />
}
