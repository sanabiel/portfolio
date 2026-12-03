import { useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber"
import { Environment, Lightformer } from "@react-three/drei"
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  useRopeJoint,
  useSphericalJoint,
  type RapierRigidBody,
} from "@react-three/rapier"

/** Swap for a real ID photo whenever you have one (portrait, 3:4 works best). */
const CARD_PHOTO = "/images/profile.jpg"

/* The ID card is a real CR80 card in portrait (54 × 85.6 mm); the leather sleeve wraps it. */
const WIN_W = 1.44
const WIN_H = WIN_W * (85.6 / 54) // ≈ 2.28
const HW = WIN_W + 0.36
const HH = WIN_H + 0.72
const DEPTH = 0.08
const WIN_Y = -0.12 // card centre, below the slot
const SLOT_Y = HH / 2 - 0.2
const JOINT_Y = HH / 2 + 0.56 // where the strap ring sits above the sleeve

const SEG = 0.8 // rope segment length
const ANCHOR_Y = 4.2
const DROP = 7 // how far above home the lanyard starts

const INK = "#131313"
const PAPER = "#f6f1ea"
const ACCENT = "#ff5a1f"
const LEATHER = "#94501f"
const LEATHER_EDGE = "#5e2e10"

const FONT = '"Archivo", system-ui, sans-serif'
const DISPLAY = '"Shrikhand", "Archivo", serif'

/* ---------- Canvas helpers ---------- */

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function tex(c: HTMLCanvasElement, color = true) {
  const t = new THREE.CanvasTexture(c)
  if (color) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function rng(seed: number) {
  let s = seed * 9301 + 17
  return () => (s = (s * 9301 + 49297) % 233280) / 233280
}

/** Two canvases drawn in step: colour, and a height map for the leather grain and stitching. */
function leatherPair(W: number, H: number, seed: number) {
  const c = document.createElement("canvas")
  const b = document.createElement("canvas")
  c.width = b.width = W
  c.height = b.height = H
  const ctx = c.getContext("2d")!
  const bx = b.getContext("2d")!

  ctx.fillStyle = LEATHER
  ctx.fillRect(0, 0, W, H)
  bx.fillStyle = "#808080"
  bx.fillRect(0, 0, W, H)

  // pebbled grain: many small soft cells, mirrored in colour and height
  const r = rng(seed)
  const cells = (W * H) / 26
  for (let i = 0; i < cells; i++) {
    const x = r() * W
    const y = r() * H
    const s = 1.5 + r() * 3.5
    const v = r()
    bx.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.1 + v * 0.12})` : `rgba(0,0,0,${0.08 + v * 0.16})`
    bx.beginPath()
    bx.ellipse(x, y, s, s * (0.6 + r() * 0.6), r() * Math.PI, 0, Math.PI * 2)
    bx.fill()
    if (i % 3 === 0) {
      ctx.fillStyle = v > 0.5 ? `rgba(255,214,170,${(v - 0.5) * 0.09})` : `rgba(45,16,0,${v * 0.1})`
      ctx.fillRect(x, y, s, s)
    }
  }
  // worn, darker edges
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72)
  g.addColorStop(0, "rgba(0,0,0,0)")
  g.addColorStop(1, "rgba(35,12,0,0.4)")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  return { c, b, ctx, bx }
}

/** Stitching: a pale thread on the colour map, raised dashes in a sunken groove on the height map. */
function stitchPath(
  ctx: CanvasRenderingContext2D,
  bx: CanvasRenderingContext2D,
  path: (k: CanvasRenderingContext2D) => void,
  px: number,
) {
  bx.save()
  bx.lineWidth = px * 2.4
  bx.strokeStyle = "rgba(0,0,0,0.35)"
  path(bx)
  bx.stroke()
  bx.setLineDash([px * 2.4, px * 1.6])
  bx.lineCap = "round"
  bx.lineWidth = px
  bx.strokeStyle = "#ffffff"
  path(bx)
  bx.stroke()
  bx.restore()

  for (const [dx, dy, col] of [
    [px * 0.5, px * 0.6, "rgba(30,10,0,0.5)"],
    [0, 0, "#f3dcc0"],
  ] as [number, number, string][]) {
    ctx.save()
    ctx.setLineDash([px * 2.4, px * 1.6])
    ctx.lineCap = "round"
    ctx.lineWidth = px
    ctx.strokeStyle = col
    ctx.translate(dx, dy)
    path(ctx)
    ctx.stroke()
    ctx.restore()
  }
}

/** Text pressed into the leather: dark in colour, sunken in height. */
function deboss(ctx: CanvasRenderingContext2D, bx: CanvasRenderingContext2D, text: string, font: string, x: number, y: number) {
  ctx.font = font
  bx.font = font
  ctx.fillStyle = "rgba(255,220,180,0.22)"
  ctx.fillText(text, x + 1.5, y + 2)
  ctx.fillStyle = "rgba(40,14,0,0.72)"
  ctx.fillText(text, x, y)
  bx.fillStyle = "rgba(0,0,0,0.55)"
  bx.fillText(text, x, y)
}

/* ---------- Textures ---------- */

const PX = 420 // texture pixels per world unit

function slot(ctx: CanvasRenderingContext2D, bx: CanvasRenderingContext2D, W: number) {
  const sy = (HH / 2 - SLOT_Y) * PX
  const sw = 0.5 * PX
  const sh = 0.085 * PX
  ctx.fillStyle = "#170a03"
  roundRect(ctx, W / 2 - sw / 2, sy - sh / 2, sw, sh, sh / 2)
  ctx.fill()
  bx.fillStyle = "#000"
  roundRect(bx, W / 2 - sw / 2, sy - sh / 2, sw, sh, sh / 2)
  bx.fill()
}

/** ExtrudeGeometry caps use the shape's x/y as UVs, so map world units back onto 0..1. */
function capMapped(map: THREE.Texture, bump: THREE.Texture) {
  for (const t of [map, bump]) {
    t.repeat.set(1 / HW, 1 / HH)
    t.offset.set(0.5, 0.5)
  }
  return { map, bump }
}

function drawSleeveFront() {
  const W = Math.round(HW * PX)
  const H = Math.round(HH * PX)
  const { c, b, ctx, bx } = leatherPair(W, H, 3)
  const m = 0.085 * PX
  stitchPath(ctx, bx, (k) => roundRect(k, m, m, W - m * 2, H - m * 2, 0.11 * PX), 4.5)
  slot(ctx, bx, W)
  return capMapped(tex(c), tex(b, false))
}

function drawSleeveBack() {
  const W = Math.round(HW * PX)
  const H = Math.round(HH * PX)
  const { c, b, ctx, bx } = leatherPair(W, H, 7)
  const m = 0.085 * PX
  stitchPath(ctx, bx, (k) => roundRect(k, m, m, W - m * 2, H - m * 2, 0.11 * PX), 4.5)
  slot(ctx, bx, W)
  ctx.textAlign = "left"
  bx.textAlign = "left"
  const x = 0.22 * PX
  deboss(ctx, bx, "Say hi.", `400 ${0.19 * PX}px ${DISPLAY}`, x, 0.78 * PX)
  const rows: [string, string][] = [
    ["EMAIL", "nabielflx@gmail.com"],
    ["GITHUB", "github.com/sanabiel"],
    ["LINKEDIN", "in/nabiel-ahmad-b30987247"],
  ]
  let y = 1.12 * PX
  for (const [k, v] of rows) {
    deboss(ctx, bx, k, `700 ${0.05 * PX}px ${FONT}`, x, y)
    deboss(ctx, bx, v, `600 ${0.074 * PX}px ${FONT}`, x, y + 0.11 * PX)
    y += 0.32 * PX
  }
  deboss(ctx, bx, "NABIEL.", `900 ${0.24 * PX}px ${FONT}`, x - 4, H - 0.3 * PX)
  // round the corners to match the sleeve (this face is a plane)
  ctx.globalCompositeOperation = "destination-in"
  ctx.fillStyle = "#000"
  roundRect(ctx, 0, 0, W, H, 0.17 * PX)
  ctx.fill()
  ctx.globalCompositeOperation = "source-over"
  return { map: tex(c), bump: tex(b, false) }
}

function drawSide() {
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const ctx = c.getContext("2d")!
  ctx.fillStyle = LEATHER_EDGE
  ctx.fillRect(0, 0, 64, 64)
  return tex(c)
}

function drawFrame() {
  const W = Math.round(HW * PX)
  const H = Math.round(HH * PX)
  const { c, b } = leatherPair(W, H, 5)
  return capMapped(tex(c), tex(b, false))
}

/** The ID card: header band, a 3:4 portrait photo, name and course. */
function drawCard(photo: HTMLImageElement | null) {
  const W = Math.round(WIN_W * PX)
  const H = Math.round(WIN_H * PX)
  const c = document.createElement("canvas")
  c.width = W
  c.height = H
  const ctx = c.getContext("2d")!
  roundRect(ctx, 0, 0, W, H, 0.07 * PX)
  ctx.save()
  ctx.clip()
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)

  const pad = 0.1 * PX
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, W, 0.24 * PX)
  ctx.textAlign = "left"
  ctx.font = `900 ${0.095 * PX}px ${FONT}`
  ctx.fillStyle = PAPER
  ctx.fillText("NABIEL", pad, 0.155 * PX)
  ctx.fillStyle = ACCENT
  ctx.fillText(".", pad + ctx.measureText("NABIEL").width, 0.155 * PX)
  ctx.textAlign = "right"
  ctx.font = `600 ${0.042 * PX}px ${FONT}`
  ctx.fillStyle = "rgba(246,241,234,0.6)"
  ctx.fillText("PORTFOLIO · 2026", W - pad, 0.15 * PX)

  // 3:4 portrait
  const pw = 1.02 * PX
  const ph = (pw * 4) / 3
  const px = (W - pw) / 2
  const py = 0.36 * PX
  ctx.save()
  roundRect(ctx, px, py, pw, ph, 0.04 * PX)
  ctx.clip()
  if (photo) {
    const s = Math.max(pw / photo.width, ph / photo.height)
    const dw = photo.width * s
    const dh = photo.height * s
    ctx.drawImage(photo, px + (pw - dw) / 2, py + (ph - dh) * 0.2, dw, dh)
  } else {
    ctx.fillStyle = "#c9b9a6"
    ctx.fillRect(px, py, pw, ph)
  }
  ctx.restore()

  // name on one line, shrunk to fit
  ctx.textAlign = "center"
  ctx.fillStyle = INK
  let size = 0.12 * PX
  ctx.font = `400 ${size}px ${DISPLAY}`
  while (ctx.measureText("Nabiel Ahmad Ardhityo").width > W - pad * 2 && size > 10) {
    size -= 2
    ctx.font = `400 ${size}px ${DISPLAY}`
  }
  ctx.fillText("Nabiel Ahmad Ardhityo", W / 2, py + ph + 0.2 * PX)
  ctx.font = `500 ${0.046 * PX}px ${FONT}`
  ctx.fillStyle = "#4a4440"
  ctx.fillText("Computer Science · Universitas Indonesia", W / 2, py + ph + 0.31 * PX)
  ctx.fillStyle = ACCENT
  ctx.fillRect(0, H - 0.05 * PX, W, 0.05 * PX)
  ctx.restore()
  return tex(c)
}

/** One strap strand: grain, stitched edges, the name pressed in. */
function drawStrap() {
  const W = 1024
  const H = 112
  const { c, b, ctx, bx } = leatherPair(W, H, 11)
  const line = (y: number) => (k: CanvasRenderingContext2D) => {
    k.beginPath()
    k.moveTo(0, y)
    k.lineTo(W, y)
  }
  stitchPath(ctx, bx, line(16), 3.5)
  stitchPath(ctx, bx, line(H - 16), 3.5)
  ctx.textBaseline = "middle"
  bx.textBaseline = "middle"
  ctx.textAlign = "left"
  bx.textAlign = "left"
  for (const x of [90, 602]) deboss(ctx, bx, "NABIEL.", `900 42px ${FONT}`, x, H / 2 + 2)
  const map = tex(c)
  const bump = tex(b, false)
  map.wrapS = THREE.RepeatWrapping
  bump.wrapS = THREE.RepeatWrapping
  return { map, bump }
}

function useTextures() {
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null)
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => {
    const img = new Image()
    img.onload = () => setPhoto(img)
    img.src = CARD_PHOTO
    Promise.all([
      document.fonts.load(`900 40px "Archivo"`),
      document.fonts.load(`600 40px "Archivo"`),
      document.fonts.load(`400 40px "Shrikhand"`),
    ])
      .catch(() => undefined)
      .finally(() => setFontsReady(true))
  }, [])
  const leather = useMemo(
    () => ({ front: drawSleeveFront(), back: drawSleeveBack(), side: drawSide(), frame: drawFrame(), strap: drawStrap() }),
    // redraw once the fonts arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fontsReady],
  )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const card = useMemo(() => drawCard(photo), [photo, fontsReady])
  return { ...leather, card }
}

/* ---------- Geometry ---------- */

function roundedShape(w: number, h: number, r: number, cx = 0, cy = 0) {
  const s = new THREE.Shape()
  const x = cx - w / 2
  const y = cy - h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

function useSleeveGeometry() {
  return useMemo(() => {
    const body = new THREE.ExtrudeGeometry(roundedShape(HW, HH, 0.17), {
      depth: DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 4,
      curveSegments: 12,
    })
    body.translate(0, 0, -DEPTH / 2)
    const ring = roundedShape(WIN_W + 0.16, WIN_H + 0.16, 0.12, 0, WIN_Y)
    ring.holes.push(roundedShape(WIN_W, WIN_H, 0.07, 0, WIN_Y) as unknown as THREE.Path)
    const frame = new THREE.ExtrudeGeometry(ring, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 12,
    })
    frame.translate(0, 0, DEPTH / 2 + 0.008)
    return { body, frame }
  }, [])
}

/* Two strands meet at the ring and ease apart toward the neck, with no corners. */
const STRAP_PTS = 72
const STRAND_HALF = 0.075
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}
// the strands sit on either side of the ring, widen smoothly, then run nearly parallel
const spread = (t: number) => 0.055 + 0.2 * smooth(t / 0.42) + 0.05 * t
function makeStraps() {
  const g = new THREE.BufferGeometry()
  const verts = STRAP_PTS * 2 * 2
  const normals = new Float32Array(verts * 3)
  for (let i = 2; i < normals.length; i += 3) normals[i] = 1
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(verts * 3), 3))
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(verts * 2), 2))
  g.setAttribute("normal", new THREE.BufferAttribute(normals, 3))
  const idx: number[] = []
  for (let s = 0; s < 2; s++) {
    const base = s * STRAP_PTS * 2
    for (let i = 0; i < STRAP_PTS - 1; i++) {
      const a = base + i * 2
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  g.setIndex(idx)
  return g
}

/* ---------- Scene ---------- */

type Props = { drop: boolean; onGrab: (v: boolean) => void }

function Band({ drop, onGrab }: Props) {
  const fixed = useRef<RapierRigidBody>(null!)
  const j1 = useRef<RapierRigidBody>(null!)
  const j2 = useRef<RapierRigidBody>(null!)
  const j3 = useRef<RapierRigidBody>(null!)
  const card = useRef<RapierRigidBody>(null!)
  const straps = useMemo(makeStraps, [])
  const t = useTextures()
  const geo = useSleeveGeometry()

  const curve = useMemo(
    () => new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]),
    [],
  )
  curve.curveType = "centripetal"
  const lerped = useRef<THREE.Vector3[] | null>(null)
  const dropT = useRef(drop ? 0 : 1)
  const off = drop ? DROP : 0
  const [dragged, setDragged] = useState<THREE.Vector3 | null>(null)
  const [hovered, setHovered] = useState(false)
  const tmp = useMemo(
    () => ({
      v: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      ang: new THREE.Vector3(),
      rot: new THREE.Vector3(),
      ring: new THREE.Vector3(),
      q: new THREE.Quaternion(),
    }),
    [],
  )

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], SEG])
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], SEG])
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], SEG])
  useSphericalJoint(j3, card, [[0, 0, 0], [0, JOINT_Y, 0]])

  useEffect(() => {
    document.body.style.cursor = dragged ? "grabbing" : hovered ? "grab" : ""
    onGrab(!!dragged)
    return () => {
      document.body.style.cursor = ""
    }
  }, [dragged, hovered, onGrab])

  useEffect(() => {
    if (!dragged) return
    const up = () => setDragged(null)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    return () => {
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
    }
  }, [dragged])

  useFrame((state, frameDelta) => {
    if (!fixed.current || !card.current) return
    // after a pause (scrolled away) the first frame's delta can be seconds long
    const delta = Math.min(frameDelta, 1 / 30)
    if (dropT.current < 1) {
      // ease-in slower than gravity so the card trails below the straps; the anchor stops
      // dead at home and the card's momentum bounces it on the straps
      dropT.current = Math.min(1, dropT.current + delta / 0.8)
      const k = dropT.current * dropT.current
      fixed.current.setNextKinematicTranslation({ x: 0, y: ANCHOR_Y + off * (1 - k), z: 0 })
    }
    if (dragged) {
      tmp.v.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera)
      tmp.dir.copy(tmp.v).sub(state.camera.position).normalize()
      tmp.v.add(tmp.dir.multiplyScalar(state.camera.position.length()))
      ;[card, j1, j2, j3, fixed].forEach((r) => r.current?.wakeUp())
      card.current.setNextKinematicTranslation({
        x: tmp.v.x - dragged.x,
        y: tmp.v.y - dragged.y,
        z: tmp.v.z - dragged.z,
      })
    }

    // smooth the joint positions so the straps never jitter
    const bodies = [j1.current, j2.current]
    if (!lerped.current) lerped.current = bodies.map((b) => new THREE.Vector3().copy(b.translation() as THREE.Vector3))
    bodies.forEach((b, i) => {
      const p = b.translation() as THREE.Vector3
      const l = lerped.current![i]
      const d = Math.max(0.1, Math.min(1, l.distanceTo(p)))
      l.lerp(p, delta * (10 + d * 40))
    })
    // the straps start at the top of the ring, which turns with the card
    const r = card.current.rotation()
    tmp.q.set(r.x, r.y, r.z, r.w)
    tmp.ring.set(0, JOINT_Y, 0).applyQuaternion(tmp.q).add(card.current.translation() as THREE.Vector3)
    curve.points[0].copy(tmp.ring)
    curve.points[1].copy(lerped.current[1])
    curve.points[2].copy(lerped.current[0])
    curve.points[3].copy(fixed.current.translation() as THREE.Vector3)

    const pts = curve.getSpacedPoints(STRAP_PTS - 1)
    const pos = straps.attributes.position.array as Float32Array
    const uv = straps.attributes.uv.array as Float32Array
    for (let s = 0; s < 2; s++) {
      const sign = s === 0 ? -1 : 1
      let len = 0
      for (let i = 0; i < STRAP_PTS; i++) {
        const p = pts[i]
        const n = pts[Math.min(i + 1, STRAP_PTS - 1)]
        const pr = pts[Math.max(i - 1, 0)]
        const dx = n.x - pr.x
        const dy = n.y - pr.y
        const m = Math.hypot(dx, dy) || 1
        const nx = -dy / m
        const ny = dx / m
        const tt = i / (STRAP_PTS - 1)
        const o = sign * spread(tt)
        const cx = p.x + nx * o
        const cy = p.y + ny * o
        const cz = p.z + sign * 0.01 * smooth(tt / 0.2)
        if (i > 0) len += p.distanceTo(pts[i - 1])
        const v = (s * STRAP_PTS + i) * 2
        pos.set([cx + nx * STRAND_HALF, cy + ny * STRAND_HALF, cz, cx - nx * STRAND_HALF, cy - ny * STRAND_HALF, cz], v * 3)
        // same orientation on both strands so the name reads the same way
        const u = -len / 1.6
        uv.set([u, 1, u, 0], v * 2)
      }
    }
    straps.attributes.position.needsUpdate = true
    straps.attributes.uv.needsUpdate = true
    straps.computeBoundingSphere()

    // keep the card turning back toward the viewer
    tmp.ang.copy(card.current.angvel() as THREE.Vector3)
    tmp.rot.copy(card.current.rotation() as unknown as THREE.Vector3)
    card.current.setAngvel({ x: tmp.ang.x, y: tmp.ang.y - tmp.rot.y * 0.25, z: tmp.ang.z }, true)
  })

  const start = {
    fixed: [0, off, 0],
    j1: [0.05, -SEG + off, 0],
    j2: [0.1, -SEG * 2 + off, 0],
    j3: [0.15, -SEG * 3 + off, 0],
    card: [0.15, -SEG * 3 - JOINT_Y + off, 0],
  } as Record<string, [number, number, number]>
  const seg = { type: "dynamic" as const, canSleep: true, colliders: false as const, angularDamping: 2.2, linearDamping: 1.1 }

  const metal = <meshStandardMaterial color="#cfcac3" metalness={1} roughness={0.2} />
  const leather = { roughness: 0.72, bumpScale: 2.2, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color("#e9b88a") }

  return (
    <>
      <group position={[0, ANCHOR_Y, 0]}>
        <RigidBody ref={fixed} {...seg} position={start.fixed} type="kinematicPosition" />
        <RigidBody position={start.j1} ref={j1} {...seg}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={start.j2} ref={j2} {...seg}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={start.j3} ref={j3} {...seg}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody
          position={start.card}
          ref={card}
          {...seg}
          linearDamping={0.8}
          type={dragged ? "kinematicPosition" : "dynamic"}
        >
          <CuboidCollider args={[HW / 2, HH / 2, DEPTH / 2 + 0.02]} />
          <group
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onPointerDown={(e: ThreeEvent<PointerEvent>) => {
              ;(e.target as Element | null)?.setPointerCapture?.(e.pointerId)
              setDragged(new THREE.Vector3().copy(e.point).sub(card.current.translation() as THREE.Vector3))
            }}
          >
            {/* leather sleeve: stitched caps, darker cut edge */}
            <mesh geometry={geo.body} castShadow>
              <meshPhysicalMaterial attach="material-0" map={t.front.map} bumpMap={t.front.bump} {...leather} />
              <meshPhysicalMaterial attach="material-1" map={t.side} {...leather} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0, -DEPTH / 2 - 0.021]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[HW, HH]} />
              <meshPhysicalMaterial map={t.back.map} bumpMap={t.back.bump} transparent alphaTest={0.5} {...leather} />
            </mesh>
            {/* raised frame around the window */}
            <mesh geometry={geo.frame} castShadow>
              <meshPhysicalMaterial attach="material-0" map={t.frame.map} bumpMap={t.frame.bump} {...leather} />
              <meshPhysicalMaterial attach="material-1" map={t.side} {...leather} roughness={0.8} />
            </mesh>
            {/* the ID card, then a clear sheet over it */}
            <mesh position={[0, WIN_Y, DEPTH / 2 + 0.022]}>
              <planeGeometry args={[WIN_W, WIN_H]} />
              <meshStandardMaterial map={t.card} transparent alphaTest={0.5} roughness={0.75} />
            </mesh>
            <mesh position={[0, WIN_Y, DEPTH / 2 + 0.03]}>
              <planeGeometry args={[WIN_W, WIN_H]} />
              <meshPhysicalMaterial color="#ffffff" transparent opacity={0.05} roughness={0.05} clearcoat={1} clearcoatRoughness={0.03} depthWrite={false} />
            </mesh>

            {/* hardware: split ring through the slot, snap hook, strap ring */}
            <mesh position={[0, SLOT_Y + 0.12, 0]} rotation={[0, Math.PI / 2 - 0.55, 0]} castShadow>
              <torusGeometry args={[0.15, 0.017, 12, 40]} />
              {metal}
            </mesh>
            <mesh position={[0, HH / 2 + 0.2, 0]} castShadow>
              <capsuleGeometry args={[0.038, 0.2, 6, 12]} />
              {metal}
            </mesh>
            <mesh position={[0.05, HH / 2 + 0.21, 0.02]} rotation={[0, 0, 0.12]}>
              <capsuleGeometry args={[0.013, 0.19, 4, 8]} />
              {metal}
            </mesh>
            <mesh position={[0, JOINT_Y - 0.1, 0]} castShadow>
              <torusGeometry args={[0.1, 0.022, 12, 40]} />
              {metal}
            </mesh>
          </group>
        </RigidBody>
      </group>
      <mesh geometry={straps} castShadow>
        <meshPhysicalMaterial map={t.strap.map} bumpMap={t.strap.bump} side={THREE.DoubleSide} {...leather} />
      </mesh>
      {/* a shadow catcher behind the lanyard, so it hangs in front of the page instead of floating */}
      <mesh position={[0, 0, -0.9]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial transparent opacity={0.3} />
      </mesh>
    </>
  )
}

export default function Lanyard({ drop, active }: { drop: boolean; active: boolean }) {
  const grabbing = useRef(false)

  // While the card is held on a touch screen, stop the page from scrolling.
  useEffect(() => {
    const block = (e: TouchEvent) => {
      if (grabbing.current) e.preventDefault()
    }
    document.addEventListener("touchmove", block, { passive: false })
    return () => document.removeEventListener("touchmove", block)
  }, [])

  return (
    <div className="nb-lanyard__canvas">
      <Canvas
        shadows="soft"
        camera={{ position: [0, 0, 13], fov: 25 }}
        dpr={[1, 1.5]}
        // draw once up front (compiles the shaders), then only run while the section is in view
        frameloop={active ? "always" : "demand"}
        gl={{ alpha: true, antialias: true }}
        style={{ touchAction: "pan-y" }}
      >
        <ambientLight intensity={0.55} />
        <directionalLight
          position={[-3.5, 5, 9]}
          intensity={2.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
          shadow-camera-near={1}
          shadow-camera-far={30}
        />
        <directionalLight position={[6, -2, 5]} intensity={0.35} color="#ffd9b8" />
        <Physics gravity={[0, -40, 0]} timeStep={1 / 60} interpolate paused={!active}>
          <Band drop={drop} onGrab={(v) => (grabbing.current = v)} />
        </Physics>
        <Environment resolution={256} frames={1}>
          <Lightformer intensity={1.5} color="white" position={[0, -1, 5]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
          <Lightformer intensity={2} color="white" position={[-1, -1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
          <Lightformer intensity={2} color="white" position={[1, 1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
          <Lightformer intensity={5} color="white" position={[-10, 0, 14]} rotation={[0, Math.PI / 2, Math.PI / 3]} scale={[100, 10, 1]} />
        </Environment>
      </Canvas>
    </div>
  )
}
